const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const captchaController = require('../controllers/captchaController');
const { authenticate } = require('../middleware/auth');

// 注册验证规则
const registerValidation = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('用户名不能为空')
    .isLength({ min: 2, max: 20 })
    .withMessage('用户名长度必须在 2-20 个字符之间')
    .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/)
    .withMessage('用户名只能包含字母、数字、下划线或中文'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('邮箱不能为空')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('密码不能为空')
    .isLength({ min: 6, max: 50 })
    .withMessage('密码长度必须在 6-50 个字符之间')
];

// 邮箱验证码登录验证规则
const emailLoginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('邮箱不能为空')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  body('emailCode')
    .trim()
    .notEmpty()
    .withMessage('验证码不能为空')
    .isLength({ min: 6, max: 6 })
    .withMessage('验证码必须是6位数字')
    .matches(/^\d{6}$/)
    .withMessage('验证码必须是6位数字')
];

// 账号密码登录验证规则（使用拖拽验证码）
const passwordLoginValidation = [
  body('account')
    .trim()
    .notEmpty()
    .withMessage('请输入用户名或邮箱'),
  body('password')
    .notEmpty()
    .withMessage('密码不能为空'),
  body('dragCaptchaId')
    .trim()
    .notEmpty()
    .withMessage('请先完成拖拽验证'),
  body('dragOrder')
    .trim()
    .notEmpty()
    .withMessage('请完成英雄排序')
];

// 公开路由（不需要认证）
// 获取SVG图形验证码（备用）
router.get('/captcha', captchaController.getCaptcha);

// 获取拖拽排序验证码（密码登录专用）
router.get('/drag-captcha', captchaController.getDragCaptcha);

// 注册
router.post('/register', registerValidation, authController.register);

// 登录方式1：邮箱验证码登录（无密码）
router.post('/login-email', emailLoginValidation, authController.loginWithEmail);

// 登录方式2：账号密码登录（需要拖拽验证码）
router.post('/login-password', passwordLoginValidation, authController.loginWithPassword);

// 受保护路由（需要认证）
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);
router.post('/select-hero', authenticate, authController.selectHero);
router.get('/verify', authenticate, authController.verifyTokenEndpoint);

module.exports = router;

