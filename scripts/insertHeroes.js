const mysql = require('mysql2/promise');
require('dotenv').config();

async function insertHeroes() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log(`✅ 已连接到数据库 ${process.env.DB_NAME}`);

    // 创建英雄表
    console.log('\n📊 创建英雄相关表...');
    
    const createHeroesTable = `
      CREATE TABLE IF NOT EXISTS heroes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL COMMENT '英雄名称',
        title VARCHAR(100) NOT NULL COMMENT '英文标题',
        description TEXT COMMENT '英雄描述',
        avatar VARCHAR(10) DEFAULT '🎯' COMMENT '头像emoji',
        icon VARCHAR(10) DEFAULT '📚' COMMENT '图标emoji',
        rarity ENUM('common', 'rare', 'epic', 'legendary') DEFAULT 'common' COMMENT '稀有度',
        bg_color VARCHAR(100) DEFAULT 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' COMMENT '背景颜色',
        unlock_level INT DEFAULT 1 COMMENT '解锁等级',
        character_image VARCHAR(255) DEFAULT NULL COMMENT '角色立绘路径',
        background_story TEXT COMMENT '背景故事',
        age VARCHAR(20) DEFAULT NULL COMMENT '年龄',
        personality VARCHAR(100) DEFAULT NULL COMMENT '性格特点',
        is_custom BOOLEAN DEFAULT FALSE COMMENT '是否为自定义角色',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='英雄表';
    `;
    await connection.query(createHeroesTable);
    console.log('✅ heroes 表已创建');

    const createHeroStatsTable = `
      CREATE TABLE IF NOT EXISTS hero_stats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        hero_id INT NOT NULL COMMENT '英雄ID',
        intelligence INT DEFAULT 60 COMMENT '智力',
        memory INT DEFAULT 60 COMMENT '记忆',
        speed INT DEFAULT 60 COMMENT '速度',
        persistence INT DEFAULT 60 COMMENT '毅力',
        FOREIGN KEY (hero_id) REFERENCES heroes(id) ON DELETE CASCADE,
        UNIQUE KEY unique_hero_stats (hero_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='英雄属性表';
    `;
    await connection.query(createHeroStatsTable);
    console.log('✅ hero_stats 表已创建');

    const createHeroSkillsTable = `
      CREATE TABLE IF NOT EXISTS hero_skills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        hero_id INT NOT NULL COMMENT '英雄ID',
        name VARCHAR(50) NOT NULL COMMENT '技能名称',
        description TEXT NOT NULL COMMENT '技能描述',
        icon VARCHAR(10) DEFAULT '⭐' COMMENT '技能图标',
        skill_order INT DEFAULT 0 COMMENT '技能排序',
        FOREIGN KEY (hero_id) REFERENCES heroes(id) ON DELETE CASCADE,
        INDEX idx_hero_id (hero_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='英雄技能表';
    `;
    await connection.query(createHeroSkillsTable);
    console.log('✅ hero_skills 表已创建');

    // 插入英雄数据
    console.log('\n🦸 插入英雄数据...');
    const insertHeroes = `
      INSERT IGNORE INTO heroes (id, name, title, description, avatar, icon, rarity, bg_color, unlock_level, character_image, background_story, age, personality, is_custom) VALUES
      (1, '词根猎人', 'Word Hunter', '精通词根词缀，能够快速拆解和理解单词结构。每次答对词根题目获得额外经验。', '🎯', '📚', 'epic', 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 1, '/images/heroes/word-hunter_1.png', '词根猎人原名艾莉娅，来自古老的语言学院。她从小就对语言的本质充满好奇，经过多年研究，掌握了将单词拆解成词根词缀的秘密技巧。在一次古籍探索中，她发现了词根魔法的奥秘，从此踏上了帮助学习者掌握英语词汇的冒险之旅。', '22岁', '好奇心强、逻辑缜密、善于分析', FALSE),
      (2, '自定义角色', 'Custom Hero', '完全由你定制的专属英雄！自由分配属性点，打造最适合自己的学习伙伴。', '⭐', '✨', 'legendary', 'linear-gradient(135deg, #ffd89b 0%, #19547b 100%)', 1, '/images/heroes/custom-hero_2.png', '这是你的专属英雄！通过自由分配属性点，你可以打造出最符合自己学习风格的伙伴。无论是注重智力的学术派，还是强调记忆的实战派，亦或是追求速度的效率派，都由你来决定。你的英雄，你做主！', '不详', '由你的选择决定', TRUE),
      (3, '速记大师', 'Memory Master', '超强记忆力，专精快速记忆和背诵。在速记天梯中拥有独特优势。', '⚡', '🧠', 'legendary', 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', 5, '/images/heroes/memory-master_4.png', '速记大师本名凯文，拥有过目不忘的天赋。幼年时期的一场意外让他开启了记忆宫殿的能力，可以在脑海中构建无限的记忆空间。他游历世界各地，学习各种记忆法，最终成为传说中的记忆大师，立志帮助每一个学习者突破记忆的极限。', '28岁', '专注沉稳、自律严谨、富有耐心', FALSE),
      (4, '语法学者', 'Grammar Scholar', '严谨的语法大师，深谙英语语法规则。在语法天梯中如鱼得水。', '📖', '✍️', 'rare', 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', 1, '/images/heroes/grammar-scholar_1.png', '语法学者索菲亚是牛津大学的荣誉毕业生，对英语语法规则有着近乎完美的理解。她编写过多本语法著作，帮助无数学习者攻克语法难关。在她看来，语法不是枯燥的规则，而是语言中美妙的逻辑艺术。', '26岁', '严谨认真、追求完美、温文尔雅', FALSE),
      (5, '听力行者', 'Listening Walker', '敏锐的听觉，能够捕捉细微的发音差异。听力天梯的王者。', '🎧', '👂', 'epic', 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', 3, '/images/heroes/listening-walker_3.png', '听力行者马克从小在多语言环境中长大，培养出了超凡的听力辨识能力。他环游世界，学习不同地区的英语口音和发音技巧。通过独特的训练方法，他可以在嘈杂环境中精准捕捉每一个音节，成为听力训练的传奇导师。', '30岁', '细心敏锐、包容开放、善于倾听', FALSE),
      (6, '表达使者', 'Expression Envoy', '擅长英语表达和写作，能够流畅地用英语表达思想。表达天梯的专家。', '💬', '🗣️', 'rare', 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', 1, '/images/heroes/expression-envoy_1.png', '表达使者莉莉是一位才华横溢的作家和演说家。她曾在联合国担任翻译，见证了语言的力量如何跨越国界、连接人心。她相信每个人都有独特的表达方式，致力于帮助学习者找到属于自己的英语表达风格，让思想自由流淌。', '25岁', '热情洋溢、富有创意、善于沟通', FALSE)
    `;
    await connection.query(insertHeroes);
    console.log('✅ 英雄数据已插入');

    // 插入属性数据
    console.log('\n💪 插入英雄属性...');
    const insertStats = `
      INSERT IGNORE INTO hero_stats (hero_id, intelligence, memory, speed, persistence) VALUES
      (1, 95, 85, 70, 80),
      (2, 60, 60, 60, 60),
      (3, 80, 100, 95, 75),
      (4, 90, 80, 65, 95),
      (5, 85, 90, 80, 85),
      (6, 88, 75, 85, 90)
    `;
    await connection.query(insertStats);
    console.log('✅ 英雄属性已插入');

    // 插入技能数据
    console.log('\n⚔️ 插入英雄技能...');
    const skills = [
      // 词根猎人
      [1, '词根洞察', '词根类题目答对时额外获得20%经验', '🔍', 1],
      [1, '结构分析', '使用提示卡时消耗减少30%', '🧩', 2],
      [1, '记忆强化', '每日首次通关词根关卡奖励翻倍', '⭐', 3],
      // 自定义角色
      [2, '自由成长', '可以自由分配属性点，最大化学习效率', '📈', 1],
      [2, '全能发展', '不受职业限制，全方位提升', '🌟', 2],
      [2, '个性定制', '自定义名称和外观，打造专属形象', '🎨', 3],
      // 速记大师
      [3, '闪电记忆', '速记天梯时间延长15秒', '⚡', 1],
      [3, '记忆宫殿', '速记天梯胜利时额外+30积分', '🏰', 2],
      [3, '超忆术', '连续答对5题触发，下一题时间+10秒', '🌟', 3],
      // 语法学者
      [4, '语法精通', '语法天梯题目难度-1级', '📝', 1],
      [4, '规则之眼', '语法题目显示额外提示', '👁️', 2],
      [4, '完美主义', '语法天梯全对时奖励+50%', '💯', 3],
      // 听力行者
      [5, '超级听觉', '听力题目可额外播放1次', '🎵', 1],
      [5, '音节分析', '听力天梯答对时额外+25积分', '🎼', 2],
      [5, '专注之耳', '听力关卡失败时保留50%进度', '🔊', 3],
      // 表达使者
      [6, '流利表达', '表达天梯接受更多同义答案', '💭', 1],
      [6, '创意加成', '表达题目得分+15%', '✨', 2],
      [6, '灵感迸发', '每日首次表达天梯获得双倍奖励', '💡', 3]
    ];

    for (const skill of skills) {
      await connection.query(
        'INSERT IGNORE INTO hero_skills (hero_id, name, description, icon, skill_order) VALUES (?, ?, ?, ?, ?)',
        skill
      );
    }
    console.log('✅ 英雄技能已插入');

    console.log('\n🎉 英雄数据初始化完成！');
    console.log('═══════════════════════════════════════');
    console.log('✅ 已创建 6 个英雄');
    console.log('✅ 已设置各英雄属性');
    console.log('✅ 已添加各英雄技能');
    console.log('═══════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ 插入英雄数据失败:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 执行
insertHeroes()
  .then(() => {
    console.log('✅ 脚本执行完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 脚本执行失败:', error.message);
    process.exit(1);
  });

