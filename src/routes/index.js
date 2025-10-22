const express = require('express');
const router = express.Router();

// 导入路由模块
const authRoutes = require('./auth');
const heroRoutes = require('./heroes');
const emailRoutes = require('./email');
const chapterRoutes = require('./chapters');
const dictionaryRoutes = require('./dictionary');

// 注册路由
router.use('/auth', authRoutes);
router.use('/heroes', heroRoutes);
router.use('/email', emailRoutes);
router.use('/chapters', chapterRoutes);
router.use('/dictionary', dictionaryRoutes);

// 健康检查路由
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API 服务正常运行',
    timestamp: new Date().toISOString()
  });
});

// 根路径
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: '欢迎使用 Chase 英语学习平台 API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile (需要认证)',
        updateProfile: 'PUT /api/auth/profile (需要认证)',
        verify: 'GET /api/auth/verify (需要认证)'
      },
      heroes: {
        getAll: 'GET /api/heroes',
        getById: 'GET /api/heroes/:id',
        getAvailable: 'GET /api/heroes/available/list (需要认证)',
        updateCustom: 'PUT /api/heroes/custom/stats (需要认证)',
        create: 'POST /api/heroes (需要认证)'
      },
      email: {
        sendRegisterCode: 'POST /api/email/send-register-code',
        sendLoginCode: 'POST /api/email/send-login-code',
        verifyCode: 'POST /api/email/verify-code'
      },
      chapters: {
        getAll: 'GET /api/chapters (需要认证)',
        getDetail: 'GET /api/chapters/:id (需要认证)',
        updateWordProgress: 'PUT /api/chapters/:chapterId/words/:wordId (需要认证)',
        submitBoss: 'POST /api/chapters/:chapterId/boss (需要认证)',
        getBossHistory: 'GET /api/chapters/:chapterId/boss/history (需要认证)'
      }
    }
  });
});

module.exports = router;

