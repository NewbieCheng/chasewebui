-- ============================================
-- 优化后的用户进度表设计
-- ============================================

-- 1. 用户章节进度表（每用户每章节一条记录）
DROP TABLE IF EXISTS `user_chapter_progress`;
CREATE TABLE `user_chapter_progress` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL COMMENT '用户ID',
  `chapter_id` int(11) NOT NULL COMMENT '章节ID',
  
  -- 核心数据：只记录已掌握的单词ID
  `mastered_word_ids` JSON DEFAULT NULL COMMENT '已掌握的单词ID列表，例：[1,2,3,5,8]',
  
  -- 缓存字段（提高查询性能）
  `learned_count` int(11) DEFAULT 0 COMMENT '已掌握单词数量',
  `total_words` int(11) DEFAULT 0 COMMENT '章节总单词数（冗余字段）',
  
  -- 章节状态
  `status` enum('locked','available','completed','perfect') DEFAULT 'available' COMMENT '章节状态',
  `boss_status` enum('locked','available','passed','perfect') DEFAULT 'locked' COMMENT 'Boss状态',
  `boss_best_score` int(11) DEFAULT 0 COMMENT 'Boss最佳分数',
  `boss_attempts` int(11) DEFAULT 0 COMMENT 'Boss挑战次数',
  
  -- 时间戳
  `last_study_time` timestamp NULL DEFAULT NULL COMMENT '最后学习时间',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_chapter` (`user_id`,`chapter_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_chapter_id` (`chapter_id`),
  CONSTRAINT `ucp_opt_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ucp_opt_chapter_fk` FOREIGN KEY (`chapter_id`) REFERENCES `chapters` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户章节进度表（优化版）';

-- 示例数据
INSERT INTO `user_chapter_progress` 
  (`user_id`, `chapter_id`, `mastered_word_ids`, `learned_count`, `total_words`, `status`) 
VALUES 
  (1, 1, JSON_ARRAY(1, 2, 3), 3, 6, 'available'),
  (1, 2, JSON_ARRAY(), 0, 8, 'locked');

-- 2. Boss挑战记录表（可选，用于历史记录）
DROP TABLE IF EXISTS `user_boss_attempts_optimized`;
CREATE TABLE `user_boss_attempts_optimized` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `chapter_id` int(11) NOT NULL,
  `score` int(11) NOT NULL COMMENT '得分',
  `total_questions` int(11) NOT NULL COMMENT '总题数',
  `time_used` int(11) DEFAULT 0 COMMENT '用时（秒）',
  `is_passed` tinyint(1) DEFAULT 0 COMMENT '是否通过',
  `is_perfect` tinyint(1) DEFAULT 0 COMMENT '是否完美',
  `attempt_time` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_chapter` (`user_id`,`chapter_id`),
  CONSTRAINT `uba_opt_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `uba_opt_chapter_fk` FOREIGN KEY (`chapter_id`) REFERENCES `chapters` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Boss挑战记录表';

-- ============================================
-- 查询示例
-- ============================================

-- 1. 查询用户在某章节掌握了哪些单词
SELECT 
  mastered_word_ids,
  learned_count,
  status
FROM user_chapter_progress
WHERE user_id = 1 AND chapter_id = 1;

-- 结果示例：{"mastered_word_ids": [1, 2, 3], "learned_count": 3}

-- 2. 检查某个单词是否已掌握
SELECT 
  JSON_CONTAINS(mastered_word_ids, '2') as is_mastered
FROM user_chapter_progress
WHERE user_id = 1 AND chapter_id = 1;

-- 3. 添加已掌握的单词
UPDATE user_chapter_progress
SET 
  mastered_word_ids = JSON_ARRAY_APPEND(mastered_word_ids, '$', 5),
  learned_count = learned_count + 1,
  last_study_time = NOW()
WHERE user_id = 1 AND chapter_id = 1;

-- 4. 批量查询用户所有章节进度
SELECT 
  c.id as chapter_id,
  c.name,
  COALESCE(ucp.learned_count, 0) as learned_count,
  (SELECT COUNT(*) FROM words WHERE chapter_id = c.id) as total_words,
  COALESCE(ucp.status, 
    CASE WHEN c.chapter_number = 1 THEN 'available' ELSE 'locked' END
  ) as status,
  COALESCE(ucp.boss_status, 'locked') as boss_status
FROM chapters c
LEFT JOIN user_chapter_progress ucp 
  ON c.id = ucp.chapter_id AND ucp.user_id = 1
ORDER BY c.chapter_number;

-- ============================================
-- 性能对比
-- ============================================

/*
场景：10,000 用户 × 10,000 单词

旧设计：
- user_word_progress: 100,000,000 条记录（1亿条）
- 存储空间：约 10GB+
- 查询一个用户所有进度：需要扫描数千行

新设计：
- user_chapter_progress: 100,000 条记录（10万条）
  （假设平均10个章节）
- 存储空间：约 50MB
- 查询一个用户所有进度：只需扫描 10 行

性能提升：99.9%
*/

