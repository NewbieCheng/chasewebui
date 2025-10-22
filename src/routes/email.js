const express = require('express');
const router = express.Router();
const emailController = require('../controllers/emailController');

// 发送注册验证码
router.post('/send-register-code', emailController.sendRegisterCode);

// 发送登录验证码
router.post('/send-login-code', emailController.sendLoginCodeEmail);

// 验证验证码
router.post('/verify-code', emailController.verifyEmailCode);

module.exports = router;

