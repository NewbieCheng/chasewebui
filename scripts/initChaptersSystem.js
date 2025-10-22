const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/database');

async function initChaptersSystem() {
  try {
    console.log('开始初始化关卡系统数据库...\n');
    
    // 读取SQL文件
    const sqlFile = path.join(__dirname, '../database/chapters_system.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // 分割SQL语句（按分号分割，但忽略注释中的分号）
    const statements = sql
      .split('\n')
      .filter(line => !line.trim().startsWith('--')) // 移除注释行
      .join('\n')
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);
    
    console.log(`共有 ${statements.length} 条SQL语句需要执行\n`);
    
    // 依次执行SQL语句
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      
      try {
        // 跳过空语句
        if (!stmt || stmt.trim() === '') continue;
        
        await pool.query(stmt);
        successCount++;
        
        // 显示进度
        if (stmt.toLowerCase().startsWith('create table')) {
          const tableName = stmt.match(/create table.*?`?(\w+)`?/i);
          console.log(`✓ 创建表: ${tableName ? tableName[1] : '未知'}`);
        } else if (stmt.toLowerCase().startsWith('insert into')) {
          const tableName = stmt.match(/insert into\s+`?(\w+)`?/i);
          if (tableName && i % 5 === 0) { // 每5条插入显示一次
            console.log(`  插入数据到: ${tableName[1]}...`);
          }
        }
      } catch (error) {
        errorCount++;
        console.error(`✗ 执行失败: ${error.message}`);
        console.error(`  SQL: ${stmt.substring(0, 100)}...`);
      }
    }
    
    console.log('\n================================');
    console.log('数据库初始化完成！');
    console.log(`成功: ${successCount} 条`);
    console.log(`失败: ${errorCount} 条`);
    console.log('================================\n');
    
    // 验证数据
    console.log('验证数据...\n');
    
    const [chapters] = await pool.query('SELECT COUNT(*) as count FROM chapters');
    console.log(`章节表: ${chapters[0].count} 条记录`);
    
    const [words] = await pool.query('SELECT COUNT(*) as count FROM words');
    console.log(`单词表: ${words[0].count} 条记录`);
    
    const [bosses] = await pool.query('SELECT COUNT(*) as count FROM boss_challenges');
    console.log(`Boss配置表: ${bosses[0].count} 条记录`);
    
    const [questions] = await pool.query('SELECT COUNT(*) as count FROM boss_questions');
    console.log(`Boss题目表: ${questions[0].count} 条记录`);
    
    console.log('\n✓ 关卡系统初始化成功！');
    
  } catch (error) {
    console.error('\n✗ 初始化失败:', error.message);
    process.exit(1);
  } finally {
    // 关闭数据库连接
    process.exit(0);
  }
}

// 运行初始化
initChaptersSystem();

