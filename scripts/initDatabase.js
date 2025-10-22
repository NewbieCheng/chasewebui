const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
  let connection;
  
  try {
    // 先连接到 MySQL 服务器（不指定数据库）
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    });

    console.log('✅ 已连接到 MySQL 服务器');

    // 创建数据库（如果不存在）
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`✅ 数据库 ${process.env.DB_NAME} 已创建或已存在`);

    // 选择数据库
    await connection.query(`USE ${process.env.DB_NAME}`);

    // 创建用户表
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        level INT DEFAULT 1,
        exp INT DEFAULT 0,
        coins INT DEFAULT 100,
        selected_hero VARCHAR(50) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (username),
        INDEX idx_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await connection.query(createUsersTable);
    console.log('✅ users 表已创建');

    // 创建用户状态表（存储用户的游戏进度）
    const createUserStatsTable = `
      CREATE TABLE IF NOT EXISTS user_stats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        total_words_learned INT DEFAULT 0,
        total_battles INT DEFAULT 0,
        total_wins INT DEFAULT 0,
        total_losses INT DEFAULT 0,
        win_rate DECIMAL(5,2) DEFAULT 0.00,
        highest_combo INT DEFAULT 0,
        total_play_time INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_id (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await connection.query(createUserStatsTable);
    console.log('✅ user_stats 表已创建');

    // 创建词根关卡进度表
    const createWordRootProgressTable = `
      CREATE TABLE IF NOT EXISTS word_root_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        root_name VARCHAR(50) NOT NULL,
        stage_level INT DEFAULT 1,
        is_completed BOOLEAN DEFAULT FALSE,
        stars INT DEFAULT 0,
        completed_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_root (user_id, root_name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await connection.query(createWordRootProgressTable);
    console.log('✅ word_root_progress 表已创建');

    // 创建用户成就表
    const createUserAchievementsTable = `
      CREATE TABLE IF NOT EXISTS user_achievements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        achievement_id VARCHAR(50) NOT NULL,
        achievement_name VARCHAR(100) NOT NULL,
        unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_achievement (user_id, achievement_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await connection.query(createUserAchievementsTable);
    console.log('✅ user_achievements 表已创建');

    // 创建用户卡牌表
    const createUserCardsTable = `
      CREATE TABLE IF NOT EXISTS user_cards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        card_id VARCHAR(50) NOT NULL,
        card_name VARCHAR(100) NOT NULL,
        card_level INT DEFAULT 1,
        obtained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_card (user_id, card_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await connection.query(createUserCardsTable);
    console.log('✅ user_cards 表已创建');

    // 插入一些测试用户（密码已加密，原密码都是 123456）
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('123456', 10);
    
    const insertTestUsers = `
      INSERT IGNORE INTO users (username, email, password, level, exp, coins, selected_hero) VALUES
      ('chase', 'chase@example.com', ?, 5, 1200, 500, 'warrior'),
      ('admin', 'admin@example.com', ?, 10, 3500, 1000, 'mage'),
      ('test', 'test@example.com', ?, 1, 0, 100, NULL)
    `;
    await connection.query(insertTestUsers, [hashedPassword, hashedPassword, hashedPassword]);
    console.log('✅ 测试用户已创建');

    console.log('\n🎉 数据库初始化完成！\n');
    console.log('测试账号：');
    console.log('  1. username: chase, password: 123456');
    console.log('  2. username: admin, password: 123456');
    console.log('  3. username: test, password: 123456');

  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 执行初始化
initDatabase()
  .then(() => {
    console.log('\n✅ 脚本执行完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 脚本执行失败:', error);
    process.exit(1);
  });

