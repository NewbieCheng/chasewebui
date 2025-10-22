const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { validationResult } = require('express-validator');

// 用户注册
async function register(req, res) {
  try {
    // 验证请求数据
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const firstError = errors.array()[0];
      console.log('注册验证失败:', errors.array());
      return res.status(400).json({
        success: false,
        message: firstError.msg || '数据验证失败',
        errors: errors.array()
      });
    }

    const { username, email, password, emailCode } = req.body;
    
    // 如果提供了邮箱验证码，则验证（可选功能）
    if (emailCode) {
      const { verifyCode } = require('../utils/emailService');
      const verifyResult = verifyCode(email, emailCode);
      
      if (!verifyResult.success) {
        return res.status(400).json({
          success: false,
          message: verifyResult.message
        });
      }
    }

    // 检查用户名是否已存在
    const existingUserByUsername = await User.findByUsername(username);
    if (existingUserByUsername) {
      return res.status(400).json({
        success: false,
        message: '用户名已存在'
      });
    }

    // 检查邮箱是否已存在
    const existingUserByEmail = await User.findByEmail(email);
    if (existingUserByEmail) {
      return res.status(400).json({
        success: false,
        message: '邮箱已被注册'
      });
    }

    // 创建新用户
    const newUser = await User.create({ username, email, password });

    // 生成 JWT Token
    const token = generateToken({
      userId: newUser.id,
      username: newUser.username
    });

    // 返回成功响应
    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        token,
        user: {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          level: newUser.level,
          exp: newUser.exp,
          coins: newUser.coins,
          selected_hero: newUser.selected_hero
        }
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，注册失败'
    });
  }
}

// 用户登录 - 邮箱验证码登录（无密码）
async function loginWithEmail(req, res) {
  try {
    // 验证请求数据
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const firstError = errors.array()[0];
      console.log('邮箱登录验证失败:', errors.array());
      return res.status(400).json({
        success: false,
        message: firstError.msg || '数据验证失败',
        errors: errors.array()
      });
    }

    const { email, emailCode } = req.body;

    // 验证邮箱验证码
    const { verifyCode } = require('../utils/emailService');
    const verifyResult = verifyCode(email, emailCode);
    
    if (!verifyResult.success) {
      return res.status(400).json({
        success: false,
        message: verifyResult.message
      });
    }

    // 通过邮箱查找用户
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '该邮箱未注册'
      });
    }

    // 生成 JWT Token
    const token = generateToken({
      userId: user.id,
      username: user.username
    });

    console.log(`✅ 用户邮箱验证码登录成功: ${user.username} (${email})`);

    // 返回成功响应
    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          level: user.level,
          exp: user.exp,
          coins: user.coins,
          selected_hero: user.selected_hero
        }
      }
    });
  } catch (error) {
    console.error('邮箱验证码登录错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，登录失败'
    });
  }
}

// 用户登录 - 账号密码登录（需要拖拽验证码）
async function loginWithPassword(req, res) {
  try {
    // 验证请求数据
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const firstError = errors.array()[0];
      console.log('密码登录验证失败:', errors.array());
      return res.status(400).json({
        success: false,
        message: firstError.msg || '数据验证失败',
        errors: errors.array()
      });
    }

    const { account, password, dragCaptchaId, dragOrder } = req.body;

    // 验证拖拽排序验证码
    const { verifyDragCaptcha } = require('../utils/captchaService');
    const captchaResult = verifyDragCaptcha(dragCaptchaId, dragOrder);
    
    if (!captchaResult.success) {
      return res.status(400).json({
        success: false,
        message: captchaResult.message,
        needRefreshCaptcha: true  // 提示前端刷新验证码
      });
    }

    // 尝试通过用户名或邮箱查找用户
    let user = null;
    
    // 判断account是邮箱还是用户名
    if (account.includes('@')) {
      user = await User.findByEmail(account);
    } else {
      user = await User.findByUsername(account);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: '账号或密码错误',
        needRefreshCaptcha: true
      });
    }

    // 验证密码
    const isPasswordValid = await User.verifyPassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: '账号或密码错误',
        needRefreshCaptcha: true
      });
    }

    // 生成 JWT Token
    const token = generateToken({
      userId: user.id,
      username: user.username
    });

    console.log(`✅ 用户密码登录成功: ${user.username} (${account})`);

    // 返回成功响应
    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          level: user.level,
          exp: user.exp,
          coins: user.coins,
          selected_hero: user.selected_hero
        }
      }
    });
  } catch (error) {
    console.error('密码登录错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，登录失败',
      needRefreshCaptcha: true
    });
  }
}

// 获取当前用户信息
async function getProfile(req, res) {
  try {
    const userId = req.userId; // 从认证中间件获取

    // 获取用户完整信息（包括统计数据）
    const userProfile = await User.getFullProfile(userId);

    if (!userProfile) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: userProfile
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取用户信息失败'
    });
  }
}

// 更新用户信息
async function updateProfile(req, res) {
  try {
    const userId = req.userId; // 从认证中间件获取
    const updateData = req.body;

    // 更新用户信息
    const updatedUser = await User.update(userId, updateData);

    if (!updatedUser) {
      return res.status(400).json({
        success: false,
        message: '没有可更新的字段或更新失败'
      });
    }

    res.json({
      success: true,
      message: '更新成功',
      data: updatedUser
    });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，更新失败'
    });
  }
}

// 选择英雄
async function selectHero(req, res) {
  try {
    const userId = req.userId; // 从认证中间件获取
    const { heroId } = req.body;

    // 验证 heroId
    if (!heroId || typeof heroId !== 'number') {
      return res.status(400).json({
        success: false,
        message: '无效的英雄ID'
      });
    }

    // 更新用户的 selected_hero 字段
    const updatedUser = await User.update(userId, { selected_hero: heroId });

    if (!updatedUser) {
      return res.status(400).json({
        success: false,
        message: '选择英雄失败'
      });
    }

    console.log(`✅ 用户 ${updatedUser.username} 选择了英雄 ID: ${heroId}`);

    res.json({
      success: true,
      message: '英雄选择成功',
      data: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        level: updatedUser.level,
        exp: updatedUser.exp,
        coins: updatedUser.coins,
        selected_hero: updatedUser.selected_hero
      }
    });
  } catch (error) {
    console.error('选择英雄错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，选择英雄失败'
    });
  }
}

// 验证 Token
async function verifyTokenEndpoint(req, res) {
  try {
    // 如果请求到达这里，说明 token 已经通过认证中间件验证
    res.json({
      success: true,
      message: 'Token 有效',
      data: {
        userId: req.userId,
        username: req.user.username
      }
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Token 无效'
    });
  }
}

module.exports = {
  register,
  loginWithEmail,
  loginWithPassword,
  getProfile,
  updateProfile,
  selectHero,
  verifyTokenEndpoint
};

