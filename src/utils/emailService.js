const nodemailer = require('nodemailer');

// 验证码存储(生产环境应使用Redis)
const verificationCodes = new Map();

/**
 * 生成验证码
 * @param {number} length 验证码长度，默认6位
 * @returns {string} 验证码
 */
function generateVerificationCode(length = 6) {
  const chars = '0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    code += chars[randomIndex];
  }
  return code;
}

/**
 * 创建邮件发送器
 * 使用QQ邮箱SMTP服务
 */
function createEmailTransporter() {
  // 直接使用您的邮箱配置
  return nodemailer.createTransport({
    host: 'smtp.qq.com',
    port: 465,
    secure: true,
    auth: {
      user: 'chasezheng@qq.com',
      pass: 'cyqqfdcprkrgdcjg'
    }
  });
}

/**
 * 发送注册验证码邮件
 * @param {string} email 收件人邮箱
 * @param {string} code 验证码
 * @returns {Promise<Object>} 发送结果
 */
async function sendRegistrationCode(email, code) {
  try {
    const transporter = createEmailTransporter();
    
    await transporter.sendMail({
      from: '"Chase英语学习平台" <chasezheng@qq.com>',
      to: email,
      subject: '【Chase学习网】注册验证码',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f7f7f7;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; text-align: center;">🎮 Chase英语学习平台</h1>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">欢迎注册！</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              您正在注册Chase英语学习平台账号，您的验证码是：
            </p>
            <div style="background: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px;">${code}</span>
            </div>
            <p style="color: #999; font-size: 14px;">
              ⏰ 验证码有效期为 <strong style="color: #e74c3c;">5分钟</strong>，请及时使用。
            </p>
            <p style="color: #999; font-size: 14px; margin-top: 20px;">
              如果这不是您本人的操作，请忽略此邮件。
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">
              © 2025 Chase英语学习平台 - 让英语学习更有趣 🚀
            </p>
          </div>
        </div>
      `
    });
    
    return { success: true };
  } catch (error) {
    console.error('❌ 发送注册验证码邮件失败:', error);
    console.error('错误详情:', error.message);
    return { 
      success: false, 
      message: `发送验证码失败: ${error.message}` 
    };
  }
}

/**
 * 发送登录验证码邮件
 * @param {string} email 收件人邮箱
 * @param {string} code 验证码
 * @returns {Promise<Object>} 发送结果
 */
async function sendLoginCode(email, code) {
  try {
    const transporter = createEmailTransporter();
    
    await transporter.sendMail({
      from: '"Chase英语学习平台" <chasezheng@qq.com>',
      to: email,
      subject: '【Chase学习网】登录验证码',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f7f7f7;">
          <div style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; text-align: center;">🔐 安全登录验证</h1>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">登录验证码</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              检测到您正在登录Chase英语学习平台，您的验证码是：
            </p>
            <div style="background: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: bold; color: #11998e; letter-spacing: 8px;">${code}</span>
            </div>
            <p style="color: #999; font-size: 14px;">
              ⏰ 验证码有效期为 <strong style="color: #e74c3c;">5分钟</strong>，请及时使用。
            </p>
            <p style="color: #ff6b6b; font-size: 14px; margin-top: 20px; padding: 10px; background: #fff5f5; border-radius: 5px;">
              ⚠️ 如果这不是您本人的操作，请立即修改密码并联系客服！
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">
              © 2024 Chase英语学习平台 - 安全第一 🛡️
            </p>
          </div>
        </div>
      `
    });
    
    return { success: true };
  } catch (error) {
    console.error('发送登录验证码邮件失败:', error);
    return { success: false, message: '发送验证码失败，请稍后重试' };
  }
}

/**
 * 存储验证码
 * @param {string} email 邮箱
 * @param {string} code 验证码
 * @param {number} expireMinutes 过期时间(分钟)，默认5分钟
 */
function storeVerificationCode(email, code, expireMinutes = 5) {
  verificationCodes.set(email, {
    code: code,
    expireAt: Date.now() + expireMinutes * 60 * 1000
  });
  
  // 设置定时清理
  setTimeout(() => {
    verificationCodes.delete(email);
  }, expireMinutes * 60 * 1000);
}

/**
 * 验证验证码
 * @param {string} email 邮箱
 * @param {string} code 验证码
 * @returns {Object} 验证结果
 */
function verifyCode(email, code) {
  const stored = verificationCodes.get(email);
  
  if (!stored) {
    return { 
      success: false, 
      message: '验证码不存在或已过期，请重新获取' 
    };
  }
  
  if (stored.expireAt < Date.now()) {
    verificationCodes.delete(email);
    return { 
      success: false, 
      message: '验证码已过期，请重新获取' 
    };
  }
  
  if (stored.code !== code) {
    return { 
      success: false, 
      message: '验证码错误，请检查后重试' 
    };
  }
  
  // 验证成功，删除验证码（一次性使用）
  verificationCodes.delete(email);
  
  return { 
    success: true, 
    message: '验证成功' 
  };
}

/**
 * 清除验证码
 * @param {string} email 邮箱
 */
function clearVerificationCode(email) {
  verificationCodes.delete(email);
}

module.exports = {
  generateVerificationCode,
  sendRegistrationCode,
  sendLoginCode,
  storeVerificationCode,
  verifyCode,
  clearVerificationCode
};

