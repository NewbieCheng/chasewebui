const { verifyToken, extractToken } = require('../utils/jwt');
const User = require('../models/User');

// 身份验证中间件
async function authenticate(req, res, next) {
  try {
    // 提取 token
    const token = extractToken(req);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      });
    }

    // 验证 token
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: '无效的认证令牌'
      });
    }

    // 获取用户信息
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 将用户信息添加到请求对象
    req.user = user;
    req.userId = user.id;

    next();
  } catch (error) {
    console.error('认证中间件错误:', error);
    return res.status(500).json({
      success: false,
      message: '认证失败'
    });
  }
}

// 可选的身份验证中间件（不强制要求登录）
async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    
    if (token) {
      const decoded = verifyToken(token);
      
      if (decoded) {
        const user = await User.findById(decoded.userId);
        if (user) {
          req.user = user;
          req.userId = user.id;
        }
      }
    }

    next();
  } catch (error) {
    // 即使出错也继续，因为这是可选的认证
    next();
  }
}

module.exports = {
  authenticate,
  optionalAuth
};

