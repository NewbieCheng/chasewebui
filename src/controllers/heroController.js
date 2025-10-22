const Hero = require('../models/Hero');

// 获取所有英雄
async function getAllHeroes(req, res) {
  try {
    const heroes = await Hero.getAll();
    
    res.json({
      success: true,
      message: '获取英雄列表成功',
      data: heroes
    });
  } catch (error) {
    console.error('获取英雄列表错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取英雄列表失败'
    });
  }
}

// 获取单个英雄详情
async function getHeroById(req, res) {
  try {
    const { id } = req.params;
    const hero = await Hero.getById(parseInt(id));

    if (!hero) {
      return res.status(404).json({
        success: false,
        message: '英雄不存在'
      });
    }

    res.json({
      success: true,
      data: hero
    });
  } catch (error) {
    console.error('获取英雄详情错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取英雄详情失败'
    });
  }
}

// 获取用户可用的英雄（根据用户等级）
async function getAvailableHeroes(req, res) {
  try {
    const userId = req.userId; // 从认证中间件获取
    const userLevel = req.user.level || 1;

    const heroes = await Hero.getAvailableForUser(userLevel);

    res.json({
      success: true,
      message: '获取可用英雄列表成功',
      data: heroes
    });
  } catch (error) {
    console.error('获取可用英雄列表错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取可用英雄列表失败'
    });
  }
}

// 更新自定义英雄属性
async function updateCustomHeroStats(req, res) {
  try {
    const userId = req.userId;
    const { stats } = req.body;

    // 验证属性值
    if (!stats || typeof stats !== 'object') {
      return res.status(400).json({
        success: false,
        message: '无效的属性数据'
      });
    }

    const { intelligence, memory, speed, persistence } = stats;

    // 验证属性范围
    if (
      intelligence < 0 || intelligence > 100 ||
      memory < 0 || memory > 100 ||
      speed < 0 || speed > 100 ||
      persistence < 0 || persistence > 100
    ) {
      return res.status(400).json({
        success: false,
        message: '属性值必须在 0-100 之间'
      });
    }

    // 验证总点数（可选，根据前端逻辑）
    const total = intelligence + memory + speed + persistence;
    const maxPoints = 350;
    if (total > maxPoints) {
      return res.status(400).json({
        success: false,
        message: `总属性点不能超过 ${maxPoints}`
      });
    }

    const updatedHero = await Hero.updateCustomHeroStats(userId, stats);

    res.json({
      success: true,
      message: '自定义英雄属性更新成功',
      data: updatedHero
    });
  } catch (error) {
    console.error('更新自定义英雄属性错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，更新失败'
    });
  }
}

// 创建新英雄（管理员功能）
async function createHero(req, res) {
  try {
    const heroData = req.body;

    // 基本验证
    if (!heroData.name || !heroData.title) {
      return res.status(400).json({
        success: false,
        message: '英雄名称和标题为必填项'
      });
    }

    const newHero = await Hero.create(heroData);

    res.status(201).json({
      success: true,
      message: '英雄创建成功',
      data: newHero
    });
  } catch (error) {
    console.error('创建英雄错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，创建英雄失败'
    });
  }
}

module.exports = {
  getAllHeroes,
  getHeroById,
  getAvailableHeroes,
  updateCustomHeroStats,
  createHero
};

