-- ====================================
-- 关卡系统数据库设计
-- ====================================

-- 1. 章节表（chapters）
CREATE TABLE IF NOT EXISTS chapters (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chapter_number INT NOT NULL UNIQUE COMMENT '章节编号',
  name VARCHAR(100) NOT NULL COMMENT '章节名称',
  description TEXT COMMENT '章节描述',
  root_word VARCHAR(50) NOT NULL COMMENT '词根',
  root_meaning VARCHAR(100) NOT NULL COMMENT '词根含义',
  root_origin TEXT COMMENT '词根起源/由来',
  position_x DECIMAL(5,2) NOT NULL COMMENT 'X坐标（百分比 0-100）',
  position_y DECIMAL(5,2) NOT NULL COMMENT 'Y坐标（百分比 0-100）',
  status ENUM('locked', 'available', 'completed', 'perfect') DEFAULT 'locked' COMMENT '章节状态',
  unlock_requirement TEXT COMMENT '解锁条件描述',
  reward_coins INT DEFAULT 0 COMMENT '奖励金币',
  reward_exp INT DEFAULT 0 COMMENT '奖励经验',
  reward_diamonds INT DEFAULT 0 COMMENT '奖励钻石',
  sort_order INT DEFAULT 0 COMMENT '排序顺序',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_chapter_number (chapter_number),
  INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='章节信息表';

-- 2. 单词表（words）
CREATE TABLE IF NOT EXISTS words (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chapter_id INT NOT NULL COMMENT '所属章节ID',
  word VARCHAR(100) NOT NULL COMMENT '单词',
  pronunciation VARCHAR(100) COMMENT '音标',
  meaning TEXT NOT NULL COMMENT '中文含义',
  root_breakdown VARCHAR(200) COMMENT '词根拆解',
  example_sentence TEXT COMMENT '例句',
  example_translation TEXT COMMENT '例句翻译',
  position ENUM('left', 'right') DEFAULT 'left' COMMENT '在思维导图中的位置',
  level INT DEFAULT 1 COMMENT '距离中心的层级',
  status ENUM('locked', 'available', 'learned', 'mastered') DEFAULT 'locked' COMMENT '单词状态',
  reward_coins INT DEFAULT 10 COMMENT '学习奖励金币',
  reward_exp INT DEFAULT 5 COMMENT '学习奖励经验',
  sort_order INT DEFAULT 0 COMMENT '排序顺序',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
  INDEX idx_chapter_id (chapter_id),
  INDEX idx_level (level),
  INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='单词信息表';

-- 3. 单词前置依赖表（word_prerequisites）
CREATE TABLE IF NOT EXISTS word_prerequisites (
  id INT PRIMARY KEY AUTO_INCREMENT,
  word_id INT NOT NULL COMMENT '单词ID',
  prerequisite_word_id INT NOT NULL COMMENT '前置单词ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE,
  FOREIGN KEY (prerequisite_word_id) REFERENCES words(id) ON DELETE CASCADE,
  UNIQUE KEY unique_prerequisite (word_id, prerequisite_word_id),
  INDEX idx_word_id (word_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='单词前置依赖关系表';

-- 4. Boss挑战题目表（boss_questions）
CREATE TABLE IF NOT EXISTS boss_questions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chapter_id INT NOT NULL COMMENT '所属章节ID',
  question_type ENUM('choice', 'spelling', 'matching') NOT NULL COMMENT '题目类型',
  question TEXT NOT NULL COMMENT '问题',
  options JSON COMMENT '选项（JSON数组，用于选择题）',
  correct_answer TEXT NOT NULL COMMENT '正确答案',
  explanation TEXT COMMENT '解析',
  related_word_id INT COMMENT '关联的单词ID',
  sort_order INT DEFAULT 0 COMMENT '排序顺序',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
  FOREIGN KEY (related_word_id) REFERENCES words(id) ON DELETE SET NULL,
  INDEX idx_chapter_id (chapter_id),
  INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Boss挑战题目表';

-- 5. Boss挑战配置表（boss_challenges）
CREATE TABLE IF NOT EXISTS boss_challenges (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chapter_id INT NOT NULL UNIQUE COMMENT '所属章节ID',
  name VARCHAR(100) NOT NULL COMMENT 'Boss名称',
  description TEXT COMMENT 'Boss描述',
  passing_score INT NOT NULL COMMENT '及格分数',
  perfect_score INT NOT NULL COMMENT '完美分数',
  time_limit INT DEFAULT 300 COMMENT '时间限制（秒）',
  reward_coins_base INT DEFAULT 500 COMMENT '基础奖励金币',
  reward_exp_base INT DEFAULT 100 COMMENT '基础奖励经验',
  reward_coins_perfect INT DEFAULT 1000 COMMENT '完美奖励金币',
  reward_exp_perfect INT DEFAULT 200 COMMENT '完美奖励经验',
  reward_diamonds_perfect INT DEFAULT 5 COMMENT '完美奖励钻石',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
  INDEX idx_chapter_id (chapter_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Boss挑战配置表';

-- 6. 用户章节进度表（user_chapter_progress）
CREATE TABLE IF NOT EXISTS user_chapter_progress (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  chapter_id INT NOT NULL COMMENT '章节ID',
  status ENUM('locked', 'available', 'completed', 'perfect') DEFAULT 'locked' COMMENT '章节状态',
  learned_words_count INT DEFAULT 0 COMMENT '已学习单词数',
  mastered_words_count INT DEFAULT 0 COMMENT '已掌握单词数',
  boss_status ENUM('locked', 'available', 'passed', 'perfect') DEFAULT 'locked' COMMENT 'Boss状态',
  boss_best_score INT DEFAULT 0 COMMENT 'Boss最高分',
  boss_attempts INT DEFAULT 0 COMMENT 'Boss挑战次数',
  last_attempt_time TIMESTAMP NULL COMMENT '最后挑战时间',
  completed_at TIMESTAMP NULL COMMENT '完成时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_chapter (user_id, chapter_id),
  INDEX idx_user_id (user_id),
  INDEX idx_chapter_id (chapter_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户章节进度表';

-- 7. 用户单词学习记录表（user_word_progress）
CREATE TABLE IF NOT EXISTS user_word_progress (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  word_id INT NOT NULL COMMENT '单词ID',
  chapter_id INT NOT NULL COMMENT '章节ID',
  status ENUM('locked', 'available', 'learned', 'mastered') DEFAULT 'locked' COMMENT '学习状态',
  review_count INT DEFAULT 0 COMMENT '复习次数',
  correct_count INT DEFAULT 0 COMMENT '正确次数',
  last_review_time TIMESTAMP NULL COMMENT '最后复习时间',
  mastered_at TIMESTAMP NULL COMMENT '掌握时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_word (user_id, word_id),
  INDEX idx_user_id (user_id),
  INDEX idx_word_id (word_id),
  INDEX idx_chapter_id (chapter_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户单词学习记录表';

-- 8. Boss挑战记录表（boss_challenge_records）
CREATE TABLE IF NOT EXISTS boss_challenge_records (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  chapter_id INT NOT NULL COMMENT '章节ID',
  score INT NOT NULL COMMENT '得分',
  total_questions INT NOT NULL COMMENT '总题数',
  time_used INT NOT NULL COMMENT '用时（秒）',
  is_passed BOOLEAN DEFAULT FALSE COMMENT '是否通过',
  is_perfect BOOLEAN DEFAULT FALSE COMMENT '是否完美',
  reward_coins INT DEFAULT 0 COMMENT '获得金币',
  reward_exp INT DEFAULT 0 COMMENT '获得经验',
  reward_diamonds INT DEFAULT 0 COMMENT '获得钻石',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_chapter_id (chapter_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Boss挑战记录表';

-- ====================================
-- 初始化数据
-- ====================================

-- 插入示例章节数据
INSERT INTO chapters (chapter_number, name, description, root_word, root_meaning, root_origin, position_x, position_y, status, reward_coins, reward_exp, sort_order) VALUES
(1, '词根之旅：开始', '学习最基础的词根，开启英语学习之旅', 'port', '拿，带，运', 'port来源于拉丁语portare，意为"携带、运输"。在英语中，许多与运输、携带相关的词都包含这个词根。', 11, 62, 'available', 500, 100, 1),
(2, '词根之旅：探索', '继续探索新的词根世界', 'duct', '引导', 'duct来源于拉丁语ducere，意为"引导、带领"。', 35, 45, 'locked', 800, 150, 2),
(3, '词根之旅：进阶', '掌握更多高级词根', 'spect', '看', 'spect来源于拉丁语spectare，意为"看、观察"。', 58, 58, 'locked', 1200, 200, 3),
(4, '词根之旅：精通', '精通词根的运用', 'struct', '建造', 'struct来源于拉丁语struere，意为"建造、构建"。', 68, 28, 'locked', 2000, 300, 4),
(5, '词根之旅：大师', '成为词根学习的大师', 'scrib', '写', 'scrib来源于拉丁语scribere，意为"书写"。', 82, 48, 'locked', 5000, 500, 5),
(6, '词根之旅：传奇', '成为真正的词根传奇', 'form', '形成，形状', 'form来源于拉丁语forma，意为"形状、形式"。', 90, 32, 'locked', 8000, 800, 6);

-- 插入示例单词数据（第1章 - port词根）
INSERT INTO words (chapter_id, word, pronunciation, meaning, root_breakdown, example_sentence, example_translation, position, level, status, sort_order) VALUES
(1, 'transport', '/trænsˈpɔːrt/', '运输；交通工具', 'trans(跨越) + port(运) = 跨越运输', 'Public transport is very convenient in this city.', '这个城市的公共交通非常便利。', 'left', 1, 'available', 1),
(1, 'export', '/ˈekspɔːrt/', '出口；输出', 'ex(向外) + port(运) = 向外运输', 'China exports many products to other countries.', '中国向其他国家出口很多产品。', 'right', 1, 'locked', 2),
(1, 'import', '/ˈɪmpɔːrt/', '进口；输入', 'im(向内) + port(运) = 向内运输', 'We import coffee from Brazil.', '我们从巴西进口咖啡。', 'left', 2, 'locked', 3),
(1, 'portable', '/ˈpɔːrtəbl/', '便携的；手提的', 'port(运) + able(能...的) = 能携带的', 'I bought a portable speaker for traveling.', '我买了一个便携式音箱用于旅行。', 'right', 2, 'locked', 4),
(1, 'report', '/rɪˈpɔːrt/', '报告；汇报', 're(回) + port(带) = 带回消息', 'Please submit your report by Friday.', '请在周五前提交你的报告。', 'left', 3, 'locked', 5),
(1, 'support', '/səˈpɔːrt/', '支持；支撑', 'sup(在下面) + port(运) = 在下面支撑', 'Thank you for your support!', '感谢你的支持！', 'right', 3, 'locked', 6);

-- 插入单词前置依赖关系
INSERT INTO word_prerequisites (word_id, prerequisite_word_id) VALUES
(2, 1), -- export 需要先学 transport
(3, 1), -- import 需要先学 transport
(4, 2), -- portable 需要先学 export
(5, 3), -- report 需要先学 import
(6, 4); -- support 需要先学 portable

-- 插入Boss挑战配置
INSERT INTO boss_challenges (chapter_id, name, description, passing_score, perfect_score, time_limit, reward_coins_base, reward_exp_base, reward_coins_perfect, reward_exp_perfect, reward_diamonds_perfect) VALUES
(1, '词根之旅：开始 - 终极考验', '测试你对port词根的掌握程度', 2, 3, 300, 500, 100, 1000, 200, 5);

-- 插入Boss挑战题目
INSERT INTO boss_questions (chapter_id, question_type, question, options, correct_answer, explanation, related_word_id, sort_order) VALUES
(1, 'choice', '单词"transport"的含义是？', 
 '["运输", "出口", "进口", "支持"]', 
 '0', 
 'transport = trans(跨越) + port(运) = 运输', 
 1, 1),

(1, 'choice', '单词"export"中的"ex"表示什么？', 
 '["向外", "向内", "在下面", "跨越"]', 
 '0', 
 'ex-前缀表示"向外"，export = ex(向外) + port(运) = 出口', 
 2, 2),

(1, 'spelling', '请拼写"便携的"这个单词', 
 NULL, 
 'portable', 
 'portable = port(运) + able(能...的) = 能携带的 = 便携的', 
 4, 3);

