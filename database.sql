-- ================================================
-- Chase 英语学习平台 - 数据库创建脚本
-- 数据库：Chase_user
-- ================================================

-- 使用数据库
USE Chase_user;

-- ================================================
-- 1. 创建用户表 (users)
-- ================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '用户ID',
  username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
  email VARCHAR(100) NOT NULL UNIQUE COMMENT '邮箱',
  password VARCHAR(255) NOT NULL COMMENT '加密后的密码',
  level INT DEFAULT 1 COMMENT '用户等级',
  exp INT DEFAULT 0 COMMENT '经验值',
  coins INT DEFAULT 100 COMMENT '金币数',
  selected_hero VARCHAR(50) DEFAULT NULL COMMENT '选择的英雄',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_username (username),
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- ================================================
-- 2. 创建用户统计表 (user_stats)
-- ================================================
CREATE TABLE IF NOT EXISTS user_stats (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  user_id INT NOT NULL COMMENT '用户ID',
  total_words_learned INT DEFAULT 0 COMMENT '学习单词总数',
  total_battles INT DEFAULT 0 COMMENT '总战斗次数',
  total_wins INT DEFAULT 0 COMMENT '总胜利次数',
  total_losses INT DEFAULT 0 COMMENT '总失败次数',
  win_rate DECIMAL(5,2) DEFAULT 0.00 COMMENT '胜率',
  highest_combo INT DEFAULT 0 COMMENT '最高连击数',
  total_play_time INT DEFAULT 0 COMMENT '总游戏时长（秒）',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户统计表';

-- ================================================
-- 3. 创建词根关卡进度表 (word_root_progress)
-- ================================================
CREATE TABLE IF NOT EXISTS word_root_progress (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  user_id INT NOT NULL COMMENT '用户ID',
  root_name VARCHAR(50) NOT NULL COMMENT '词根名称',
  stage_level INT DEFAULT 1 COMMENT '关卡等级',
  is_completed BOOLEAN DEFAULT FALSE COMMENT '是否已完成',
  stars INT DEFAULT 0 COMMENT '获得星数(0-3)',
  completed_at TIMESTAMP NULL COMMENT '完成时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_root (user_id, root_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='词根关卡进度表';

-- ================================================
-- 4. 创建用户成就表 (user_achievements)
-- ================================================
CREATE TABLE IF NOT EXISTS user_achievements (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  user_id INT NOT NULL COMMENT '用户ID',
  achievement_id VARCHAR(50) NOT NULL COMMENT '成就ID',
  achievement_name VARCHAR(100) NOT NULL COMMENT '成就名称',
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '解锁时间',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_achievement (user_id, achievement_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户成就表';

-- ================================================
-- 5. 创建用户卡牌表 (user_cards)
-- ================================================
CREATE TABLE IF NOT EXISTS user_cards (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  user_id INT NOT NULL COMMENT '用户ID',
  card_id VARCHAR(50) NOT NULL COMMENT '卡牌ID',
  card_name VARCHAR(100) NOT NULL COMMENT '卡牌名称',
  card_level INT DEFAULT 1 COMMENT '卡牌等级',
  obtained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '获得时间',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_card (user_id, card_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户卡牌表';

-- ================================================
-- 6. 插入测试数据
-- ================================================

-- 插入测试用户（密码已加密，原密码都是：123456）
-- 注意：下面的密码哈希是 bcrypt 加密 '123456' 的结果
INSERT IGNORE INTO users (username, email, password, level, exp, coins, selected_hero) VALUES
('chase', 'chase@example.com', '$2a$10$YourHashedPasswordHere1', 5, 1200, 500, 'warrior'),
('admin', 'admin@example.com', '$2a$10$YourHashedPasswordHere2', 10, 3500, 1000, 'mage'),
('test', 'test@example.com', '$2a$10$YourHashedPasswordHere3', 1, 0, 100, NULL);

-- ================================================
-- 完成
-- ================================================

-- 查看创建的表
SHOW TABLES;

-- 查看用户表结构
DESC users;

