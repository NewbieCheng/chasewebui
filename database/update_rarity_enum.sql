-- ================================================
-- 更新英雄稀有度枚举类型
-- 添加新的稀有度：珍品(premium)、限定(limited)
-- ================================================

-- 使用数据库
USE Chase_user;

-- 备份现有数据（可选，但强烈建议）
-- CREATE TABLE heroes_backup AS SELECT * FROM heroes;

-- 修改 rarity 字段的枚举值
-- 新增：premium（珍品）、limited（限定）
ALTER TABLE heroes 
MODIFY COLUMN rarity ENUM('common', 'rare', 'epic', 'premium', 'legendary', 'limited') 
DEFAULT 'common' 
COMMENT '稀有度：common=普通, rare=稀有, epic=史诗, premium=珍品, legendary=传说, limited=限定';

-- 查看修改结果
DESC heroes;

-- 验证现有数据
SELECT id, name, rarity FROM heroes;

-- 完成提示
SELECT '✓ 枚举类型更新成功！新增了 premium(珍品) 和 limited(限定) 稀有度' AS message;

