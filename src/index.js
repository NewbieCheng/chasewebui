const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/database');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 5000;

// 中间件配置
app.use(cors({
  origin: [
    'http://localhost:4173',
    'http://localhost:4174',
    'http://localhost:5173',
    'http://localhost:5174'
  ],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志中间件
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// 注册 API 路由
app.use('/api', routes);

// 404 错误处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '请求的资源不存在'
  });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 启动服务器
async function startServer() {
  try {
    // 测试数据库连接
    console.log('正在测试数据库连接...');
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
      console.error('❌ 数据库连接失败，请检查配置');
      console.log('\n💡 提示：');
      console.log('  1. 确保数据库服务器正在运行');
      console.log('  2. 检查 .env 文件中的数据库配置');
      console.log('  3. 运行 npm run init-db 初始化数据库');
      process.exit(1);
    }

    // 启动服务器
    app.listen(PORT, () => {
      console.log('\n🚀 ========================================');
      console.log(`✅ 服务器已启动！`);
      console.log(`📡 监听端口: ${PORT}`);
      console.log(`🌍 环境: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 本地访问: http://localhost:${PORT}`);
      console.log(`📚 API 文档: http://localhost:${PORT}/api`);
      console.log(`💚 健康检查: http://localhost:${PORT}/api/health`);
      console.log('========================================\n');
      
      console.log('📋 可用的 API 接口:');
      console.log('  POST   /api/auth/register  - 用户注册');
      console.log('  POST   /api/auth/login     - 用户登录');
      console.log('  GET    /api/auth/profile   - 获取用户信息 (需要认证)');
      console.log('  PUT    /api/auth/profile   - 更新用户信息 (需要认证)');
      console.log('  GET    /api/auth/verify    - 验证 Token (需要认证)');
      console.log('\n按 Ctrl+C 停止服务器\n');
    });
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n\n👋 正在关闭服务器...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n👋 正在关闭服务器...');
  process.exit(0);
});

// 启动应用
startServer();

