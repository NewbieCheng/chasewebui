const { generateCaptcha, generateDragCaptcha } = require('../utils/captchaService');

/**
 * 获取图形验证码（SVG）
 */
async function getCaptcha(req, res) {
  try {
    const result = generateCaptcha();
    
    res.json({
      success: true,
      message: '获取验证码成功',
      data: result
    });
  } catch (error) {
    console.error('生成验证码错误:', error);
    res.status(500).json({
      success: false,
      message: '生成验证码失败，请稍后重试'
    });
  }
}

/**
 * 获取拖拽排序验证码
 */
async function getDragCaptcha(req, res) {
  try {
    const result = generateDragCaptcha();
    
    res.json({
      success: true,
      message: '获取拖拽验证码成功',
      data: result
    });
  } catch (error) {
    console.error('生成拖拽验证码错误:', error);
    res.status(500).json({
      success: false,
      message: '生成拖拽验证码失败，请稍后重试'
    });
  }
}

module.exports = {
  getCaptcha,
  getDragCaptcha
};

