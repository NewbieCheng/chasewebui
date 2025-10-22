-- ========================================
-- 修改 chapters 表结构
-- 1. 删除 chapter_number 字段，使用 map_number + chapter_in_map 替代
-- 2. 删除 root_word 和 root_meaning 字段，使用 root_info 替代
-- ========================================

-- 步骤1: 添加新字段（如果还没添加）
ALTER TABLE `chapters` 
ADD COLUMN IF NOT EXISTS `root_info` varchar(200) NOT NULL COMMENT '词根信息（词根+含义）' AFTER `description`,
ADD COLUMN IF NOT EXISTS `map_number` int(11) NOT NULL DEFAULT 1 COMMENT '地图编号（第几张图）' AFTER `root_origin`,
ADD COLUMN IF NOT EXISTS `chapter_in_map` int(11) NOT NULL DEFAULT 1 COMMENT '该地图中的第几章' AFTER `map_number`,
ADD COLUMN IF NOT EXISTS `is_hidden_map` tinyint(1) DEFAULT '0' COMMENT '是否是隐藏图（0:否 1:是）' AFTER `chapter_in_map`;

-- 步骤2: 迁移数据（如果旧字段还存在且有数据）
UPDATE `chapters` 
SET `root_info` = CONCAT(IFNULL(`root_word`, ''), ' - ', IFNULL(`root_meaning`, ''))
WHERE `root_info` = '' OR `root_info` IS NULL;

-- 步骤3: 删除旧的索引和唯一键
ALTER TABLE `chapters` 
DROP KEY IF EXISTS `chapter_number`,
DROP KEY IF EXISTS `idx_chapter_number`;

-- 步骤4: 删除旧字段
ALTER TABLE `chapters` 
DROP COLUMN IF EXISTS `chapter_number`,
DROP COLUMN IF EXISTS `root_word`,
DROP COLUMN IF EXISTS `root_meaning`;

-- 步骤5: 添加新索引
ALTER TABLE `chapters`
ADD UNIQUE KEY IF NOT EXISTS `unique_map_chapter` (`map_number`, `chapter_in_map`),
ADD KEY IF NOT EXISTS `idx_map_chapter` (`map_number`, `chapter_in_map`),
ADD KEY IF NOT EXISTS `idx_map_number` (`map_number`);

-- ========================================
-- 完整的新表结构（用于新建表或参考）
-- ========================================
/*
CREATE TABLE IF NOT EXISTS `chapters` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL COMMENT '章节名称',
  `description` text COMMENT '章节描述',
  `root_info` varchar(200) NOT NULL COMMENT '词根信息（词根+含义）',
  `root_origin` text COMMENT '词根起源/由来',
  `map_number` int(11) NOT NULL COMMENT '地图编号（第几张图）',
  `chapter_in_map` int(11) NOT NULL COMMENT '该地图中的第几章',
  `is_hidden_map` tinyint(1) DEFAULT '0' COMMENT '是否是隐藏图（0:否 1:是）',
  `position_x` decimal(5,2) NOT NULL COMMENT 'X坐标（百分比 0-100）',
  `position_y` decimal(5,2) NOT NULL COMMENT 'Y坐标（百分比 0-100）',
  `status` enum('locked','available','completed','perfect') DEFAULT 'locked' COMMENT '章节状态',
  `unlock_requirement` text COMMENT '解锁条件描述',
  `reward_coins` int(11) DEFAULT '0' COMMENT '奖励金币',
  `reward_exp` int(11) DEFAULT '0' COMMENT '奖励经验',
  `reward_diamonds` int(11) DEFAULT '0' COMMENT '奖励钻石',
  `sort_order` int(11) DEFAULT '0' COMMENT '排序顺序',
  `is_active` tinyint(1) DEFAULT '1' COMMENT '是否启用',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_map_chapter` (`map_number`, `chapter_in_map`),
  KEY `idx_map_chapter` (`map_number`, `chapter_in_map`),
  KEY `idx_map_number` (`map_number`),
  KEY `idx_sort_order` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='章节信息表';
*/

-- ========================================
-- 数据验证查询
-- ========================================
-- 查看表结构
-- DESC chapters;

-- 查看所有索引
-- SHOW INDEX FROM chapters;

-- 查看数据示例
-- SELECT id, name, root_info, map_number, chapter_in_map, is_hidden_map FROM chapters LIMIT 10;

