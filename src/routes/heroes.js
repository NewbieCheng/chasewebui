const express = require('express');
const router = express.Router();
const heroController = require('../controllers/heroController');
const { authenticate, optionalAuth } = require('../middleware/auth');

// 公开路由 - 获取所有英雄（不需要认证）
router.get('/', heroController.getAllHeroes);

// 公开路由 - 获取单个英雄详情
router.get('/:id', heroController.getHeroById);

// 需要认证的路由 - 获取用户可用的英雄
router.get('/available/list', authenticate, heroController.getAvailableHeroes);

// 需要认证的路由 - 更新自定义英雄属性
router.put('/custom/stats', authenticate, heroController.updateCustomHeroStats);

// 管理员路由 - 创建新英雄（暂时开放，后续可添加管理员权限检查）
router.post('/', authenticate, heroController.createHero);

module.exports = router;

