const { 
  generateVerificationCode, 
  sendRegistrationCode, 
  sendLoginCode,
  storeVerificationCode,
  verifyCode 
} = require('../utils/emailService');
const User = require('../models/User');

/**
 * 发送注册验证码
 */
async function sendRegisterCode(req, res) {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: '请提供邮箱地址'
      });
    }
    
    // 检查邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: '请输入有效的邮箱地址'
      });
    }
    
    // 检查邮箱是否已被注册
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: '该邮箱已被注册'
      });
    }
    
    // 生成验证码
    const code = generateVerificationCode();
    
    // 发送验证码邮件
    const result = await sendRegistrationCode(email, code);
    
    if (!result.success) {
      console.error('❌ 发送验证码失败:', result.message);
      return res.status(500).json({
        success: false,
        message: result.message || '发送验证码失败'
      });
    }
    
    // 存储验证码（5分钟有效期）
    storeVerificationCode(email, code, 5);
    
    console.log(`注册验证码已发送到 ${email}, 验证码: ${code}`);
    
    res.json({
      success: true,
      message: '验证码已发送到您的邮箱，请查收'
    });
    
  } catch (error) {
    console.error('发送注册验证码错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，发送验证码失败'
    });
  }
}

/**
 * 发送登录验证码
 */
async function sendLoginCodeEmail(req, res) {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: '请提供邮箱地址'
      });
    }
    
    // 检查邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: '请输入有效的邮箱地址'
      });
    }
    
    // 检查邮箱是否已注册
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: '该邮箱尚未注册'
      });
    }
    
    // 生成验证码
    const code = generateVerificationCode();
    
    // 发送验证码邮件
    const result = await sendLoginCode(email, code);
    
    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: result.message || '发送验证码失败'
      });
    }
    
    // 存储验证码（5分钟有效期）
    storeVerificationCode(email, code, 5);
    
    console.log(`登录验证码已发送到 ${email}, 验证码: ${code}`);
    
    res.json({
      success: true,
      message: '验证码已发送到您的邮箱，请查收',
      // 返回部分隐藏的邮箱，用于前端显示
      emailHint: email.replace(/(.{3}).*(@.*)/, '$1***$2')
    });
    
  } catch (error) {
    console.error('发送登录验证码错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，发送验证码失败'
    });
  }
}

/**
 * 验证邮箱验证码（通用）
 */
function verifyEmailCode(req, res) {
  try {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: '请提供邮箱和验证码'
      });
    }
    
    // 验证验证码
    const result = verifyCode(email, code);
    
    res.json(result);
    
  } catch (error) {
    console.error('验证验证码错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，验证失败'
    });
  }
}

module.exports = {
  sendRegisterCode,
  sendLoginCodeEmail,
  verifyEmailCode
};

