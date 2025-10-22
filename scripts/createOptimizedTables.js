const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/database');

async function createOptimizedTables() {
  try {
    console.log('开始创建优化后的用户进度表...\n');
    
    // 1. 创建 user_chapter_progress 表
    console.log('1️⃣ 创建 user_chapter_progress 表...');
    await pool.query(`
      DROP TABLE IF EXISTS user_chapter_progress
    `);
    
    await pool.query(`
      CREATE TABLE user_chapter_progress (
        id int(11) NOT NULL AUTO_INCREMENT,
        user_id int(11) NOT NULL COMMENT '用户ID',
        chapter_id int(11) NOT NULL COMMENT '章节ID',
        
        mastered_word_ids JSON DEFAULT NULL COMMENT '已掌握的单词ID列表，例：[1,2,3,5,8]',
        
        learned_count int(11) DEFAULT 0 COMMENT '已掌握单词数量',
        total_words int(11) DEFAULT 0 COMMENT '章节总单词数（冗余字段）',
        
        status enum('locked','available','completed','perfect') DEFAULT 'available' COMMENT '章节状态',
        boss_status enum('locked','available','passed','perfect') DEFAULT 'locked' COMMENT 'Boss状态',
        boss_best_score int(11) DEFAULT 0 COMMENT 'Boss最佳分数',
        boss_attempts int(11) DEFAULT 0 COMMENT 'Boss挑战次数',
        
        last_study_time timestamp NULL DEFAULT NULL COMMENT '最后学习时间',
        created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        PRIMARY KEY (id),
        UNIQUE KEY unique_user_chapter (user_id, chapter_id),
        KEY idx_user_id (user_id),
        KEY idx_chapter_id (chapter_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户章节进度表（优化版）'
    `);
    console.log('✅ user_chapter_progress 表创建成功');
    
    // 2. 创建 user_boss_attempts_optimized 表
    console.log('\n2️⃣ 创建 user_boss_attempts_optimized 表...');
    await pool.query(`
      DROP TABLE IF EXISTS user_boss_attempts_optimized
    `);
    
    await pool.query(`
      CREATE TABLE user_boss_attempts_optimized (
        id int(11) NOT NULL AUTO_INCREMENT,
        user_id int(11) NOT NULL,
        chapter_id int(11) NOT NULL,
        score int(11) NOT NULL COMMENT '得分',
        total_questions int(11) NOT NULL COMMENT '总题数',
        time_used int(11) DEFAULT 0 COMMENT '用时（秒）',
        is_passed tinyint(1) DEFAULT 0 COMMENT '是否通过',
        is_perfect tinyint(1) DEFAULT 0 COMMENT '是否完美',
        attempt_time timestamp DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_user_chapter (user_id, chapter_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Boss挑战记录表'
    `);
    console.log('✅ user_boss_attempts_optimized 表创建成功');
    
    // 3. 验证表是否创建成功
    console.log('\n3️⃣ 验证表结构...');
    const [tables] = await pool.query(`
      SHOW TABLES LIKE '%_optimized'
    `);
    console.log(`✅ 找到 ${tables.length} 个优化表：`);
    tables.forEach(table => {
      console.log(`   - ${Object.values(table)[0]}`);
    });
    
    console.log('\n✅ 所有表创建完成！');
    
  } catch (error) {
    console.error('\n❌ 创建表失败:', error.message);
    console.error(error);
  } finally {
    process.exit(0);
  }
}

createOptimizedTables();

