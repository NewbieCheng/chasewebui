const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function insertTestUsers() {
  let connection;
  
  try {
    // 连接到数据库
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log(`✅ 已连接到数据库 ${process.env.DB_NAME}`);

    // 加密密码
    console.log('\n🔐 正在加密密码...');
    const hashedPassword = await bcrypt.hash('123456', 10);
    console.log('✅ 密码加密完成');

    // 插入测试用户
    console.log('\n👥 正在插入测试用户...');
    const insertTestUsers = `
      INSERT IGNORE INTO users (username, email, password, level, exp, coins, selected_hero) VALUES
      ('chase', 'chase@example.com', ?, 5, 1200, 500, 'warrior'),
      ('admin', 'admin@example.com', ?, 10, 3500, 1000, 'mage'),
      ('test', 'test@example.com', ?, 1, 0, 100, NULL)
    `;
    
    const [result] = await connection.query(insertTestUsers, [hashedPassword, hashedPassword, hashedPassword]);
    
    if (result.affectedRows > 0) {
      console.log(`✅ 成功插入 ${result.affectedRows} 个测试用户`);
    } else {
      console.log('ℹ️  测试用户已存在，跳过插入');
    }

    // 为每个用户创建统计记录
    console.log('\n📊 正在创建用户统计记录...');
    const createStats = `
      INSERT IGNORE INTO user_stats (user_id)
      SELECT id FROM users WHERE username IN ('chase', 'admin', 'test')
    `;
    await connection.query(createStats);
    console.log('✅ 用户统计记录创建完成');

    console.log('\n🎉 测试用户创建完成！\n');
    console.log('═══════════════════════════════════════');
    console.log('📝 测试账号信息：');
    console.log('═══════════════════════════════════════');
    console.log('  1. chase  / 123456  (等级5, 500金币)');
    console.log('  2. admin  / 123456  (等级10, 1000金币)');
    console.log('  3. test   / 123456  (等级1, 100金币)');
    console.log('═══════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ 插入测试用户失败:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 执行
insertTestUsers()
  .then(() => {
    console.log('✅ 脚本执行完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 脚本执行失败:', error.message);
    process.exit(1);
  });

