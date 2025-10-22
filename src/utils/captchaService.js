const svgCaptcha = require('svg-captcha');
const crypto = require('crypto');

// 验证码存储（开发环境使用内存，生产环境建议使用Redis）
const captchaCodes = new Map();

// 英雄图片数据（增加稀有度和数值属性）
const heroImages = [
  { id: 'custom-hero', name: 'Custom Hero', image: '/images/heroes/custom-hero_2.png', order: 1, rarity: 2, power: 5 },
  { id: 'expression-envoy', name: 'Expression Envoy', image: '/images/heroes/expression-envoy_1.png', order: 2, rarity: 1, power: 3 },
  { id: 'grammar-scholar', name: 'Grammar Scholar', image: '/images/heroes/grammar-scholar_1.png', order: 3, rarity: 3, power: 7 },
  { id: 'listening-walker', name: 'Listening Walker', image: '/images/heroes/listening-walker_3.png', order: 4, rarity: 3, power: 6 },
  { id: 'memory-master', name: 'Memory Master', image: '/images/heroes/memory-master_4.png', order: 5, rarity: 4, power: 8 },
  { id: 'rap-master', name: 'Rap Master', image: '/images/heroes/rap-master_1.png', order: 6, rarity: 2, power: 4 },
  { id: 'word-hunter', name: 'Word Hunter', image: '/images/heroes/word-hunter_1.png', order: 7, rarity: 1, power: 2 }
];

// 验证规则类型
const RULE_TYPES = {
  ALPHA_ASC: 'alpha_asc',        // 字母升序
  ALPHA_DESC: 'alpha_desc',      // 字母降序
  RARITY_ASC: 'rarity_asc',      // 稀有度升序（低到高）
  RARITY_DESC: 'rarity_desc',    // 稀有度降序（高到低）
  POSITION: 'position',          // 指定位置
  RELATIVE: 'relative'           // 相对位置
};

/**
 * 生成唯一ID
 */
function generateCaptchaId() {
  return crypto.randomUUID();
}

/**
 * 生成图形验证码
 * @returns {Object} { captchaId, captchaSvg, expiresIn }
 */
function generateCaptcha() {
  // 生成验证码
  const captcha = svgCaptcha.create({
    size: 4,              // 验证码长度
    noise: 2,             // 干扰线数量
    color: true,          // 彩色验证码
    background: '#f0f0f0', // 背景色
    width: 120,           // 宽度
    height: 40,           // 高度
    fontSize: 50,         // 字体大小
    charPreset: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 去除易混淆字符(0,O,I,1)
  });

  const captchaId = generateCaptchaId();
  const code = captcha.text.toLowerCase(); // 转小写存储，验证时不区分大小写
  const expiresIn = 300; // 5分钟有效期（秒）
  const expireAt = Date.now() + expiresIn * 1000;

  // 存储验证码
  captchaCodes.set(captchaId, {
    code,
    expireAt,
    used: false
  });

  // 定时清理过期验证码
  setTimeout(() => {
    captchaCodes.delete(captchaId);
  }, expiresIn * 1000);

  console.log(`📝 生成图形验证码: ID=${captchaId}, Code=${code}, 有效期=${expiresIn}秒`);

  return {
    captchaId,
    captchaSvg: captcha.data,
    expiresIn
  };
}

/**
 * 验证图形验证码
 * @param {string} captchaId 验证码ID
 * @param {string} code 用户输入的验证码
 * @returns {Object} { success, message }
 */
function verifyCaptcha(captchaId, code) {
  // 检查验证码ID是否存在
  if (!captchaCodes.has(captchaId)) {
    return {
      success: false,
      message: '验证码已过期或不存在，请刷新后重试'
    };
  }

  const captchaData = captchaCodes.get(captchaId);

  // 检查是否已使用
  if (captchaData.used) {
    captchaCodes.delete(captchaId);
    return {
      success: false,
      message: '验证码已使用，请刷新后重试'
    };
  }

  // 检查是否过期
  if (Date.now() > captchaData.expireAt) {
    captchaCodes.delete(captchaId);
    return {
      success: false,
      message: '验证码已过期，请刷新后重试'
    };
  }

  // 验证码比对（不区分大小写）
  if (code.toLowerCase() !== captchaData.code) {
    return {
      success: false,
      message: '验证码错误，请重新输入'
    };
  }

  // 标记为已使用并删除（一次性使用）
  captchaCodes.delete(captchaId);

  console.log(`✅ 验证码验证成功: ID=${captchaId}`);

  return {
    success: true,
    message: '验证码验证成功'
  };
}

/**
 * 清理过期验证码（定时任务，可选）
 */
function cleanExpiredCaptchas() {
  const now = Date.now();
  for (const [id, data] of captchaCodes.entries()) {
    if (now > data.expireAt) {
      captchaCodes.delete(id);
    }
  }
}

// 每分钟清理一次过期验证码
setInterval(cleanExpiredCaptchas, 60000);

/**
 * 生成拖拽排序验证码（支持多种验证规则）
 * @returns {Object} { captchaId, heroes, expiresIn, hint, ruleType }
 */
function generateDragCaptcha() {
  // 随机选择4个英雄
  const shuffled = [...heroImages].sort(() => Math.random() - 0.5);
  const selectedHeroes = shuffled.slice(0, 4);
  
  // 随机选择一个验证规则
  const ruleKeys = Object.keys(RULE_TYPES);
  const randomRuleKey = ruleKeys[Math.floor(Math.random() * ruleKeys.length)];
  const ruleType = RULE_TYPES[randomRuleKey];
  
  let correctOrder;
  let hint;
  let targetHero;
  let targetPosition;
  let hero1, hero2;
  
  // 根据不同规则排序
  switch (ruleType) {
    case RULE_TYPES.ALPHA_ASC:
      // 字母升序 A→Z
      correctOrder = [...selectedHeroes].sort((a, b) => a.name.localeCompare(b.name));
      hint = '请按英雄名称的字母顺序排列（A→Z）';
      break;
    
    case RULE_TYPES.ALPHA_DESC:
      // 字母降序 Z→A
      correctOrder = [...selectedHeroes].sort((a, b) => b.name.localeCompare(a.name));
      hint = '请按英雄名称的字母倒序排列（Z→A）';
      break;
    
    case RULE_TYPES.RARITY_ASC:
      // 稀有度升序（低到高）
      correctOrder = [...selectedHeroes].sort((a, b) => a.rarity - b.rarity);
      hint = '请按稀有度从低到高排列（⭐→⭐⭐⭐⭐）';
      break;
    
    case RULE_TYPES.RARITY_DESC:
      // 稀有度降序（高到低）
      correctOrder = [...selectedHeroes].sort((a, b) => b.rarity - a.rarity);
      hint = '请按稀有度从高到低排列（⭐⭐⭐⭐→⭐）';
      break;
    
    case RULE_TYPES.POSITION:
      // 指定位置：随机选一个英雄，指定其位置
      targetHero = selectedHeroes[Math.floor(Math.random() * selectedHeroes.length)];
      targetPosition = Math.floor(Math.random() * 4) + 1; // 1-4
      
      // 只需要记录目标英雄和位置，其他位置任意
      correctOrder = selectedHeroes; // 任意顺序都可以
      
      hint = `请把 ${targetHero.name} 放到第 ${targetPosition} 位`;
      break;
    
    case RULE_TYPES.RELATIVE:
      // 相对位置：随机选两个英雄，指定相对顺序
      hero1 = selectedHeroes[Math.floor(Math.random() * selectedHeroes.length)];
      const remainingHeroes = selectedHeroes.filter(h => h.id !== hero1.id);
      hero2 = remainingHeroes[Math.floor(Math.random() * remainingHeroes.length)];
      
      // 只需要记录相对顺序，其他位置任意
      correctOrder = selectedHeroes; // 任意顺序都可以
      
      hint = `请把 ${hero1.name} 放在 ${hero2.name} 前面`;
      break;
    
    default:
      correctOrder = [...selectedHeroes].sort((a, b) => a.name.localeCompare(b.name));
      hint = '请按英雄名称的字母顺序排列（A→Z）';
  }
  
  const correctIds = correctOrder.map(h => h.id);
  
  // 打乱顺序给用户
  const shuffledHeroes = [...selectedHeroes].sort(() => Math.random() - 0.5);
  
  const captchaId = generateCaptchaId();
  const expiresIn = 300; // 5分钟有效期
  const expireAt = Date.now() + expiresIn * 1000;
  
  // 存储正确答案和规则类型
  const captchaInfo = {
    code: correctIds.join(','), // 存储正确的ID顺序
    expireAt,
    used: false,
    type: 'drag', // 标记为拖拽验证码
    ruleType // 存储规则类型用于调试
  };
  
  // 为特殊规则存储额外参数
  if (ruleType === RULE_TYPES.POSITION && targetHero) {
    captchaInfo.targetHeroId = targetHero.id;
    captchaInfo.targetPosition = targetPosition;
  } else if (ruleType === RULE_TYPES.RELATIVE && hero1 && hero2) {
    captchaInfo.hero1Id = hero1.id;
    captchaInfo.hero2Id = hero2.id;
  }
  
  captchaCodes.set(captchaId, captchaInfo);
  
  // 定时清理
  setTimeout(() => {
    captchaCodes.delete(captchaId);
  }, expiresIn * 1000);
  
  // 构建日志信息
  let logInfo = `🎯 生成拖拽验证码: ID=${captchaId}, 规则=${ruleType}`;
  if (ruleType === RULE_TYPES.POSITION && targetHero) {
    logInfo += `, 要求=${targetHero.name}在第${targetPosition}位`;
  } else if (ruleType === RULE_TYPES.RELATIVE && hero1 && hero2) {
    logInfo += `, 要求=${hero1.name}在${hero2.name}前面`;
  } else {
    logInfo += `, 正确顺序=${correctIds.join(',')}`;
  }
  console.log(logInfo);
  
  return {
    captchaId,
    heroes: shuffledHeroes.map(h => ({
      id: h.id,
      name: h.name,
      image: h.image,
      rarity: h.rarity,
      power: h.power
    })),
    expiresIn,
    hint,
    ruleType
  };
}

/**
 * 验证拖拽排序验证码
 * @param {string} captchaId 验证码ID
 * @param {string} userOrder 用户排序的ID顺序（逗号分隔）
 * @returns {Object} { success, message }
 */
function verifyDragCaptcha(captchaId, userOrder) {
  // 检查验证码ID是否存在
  if (!captchaCodes.has(captchaId)) {
    return {
      success: false,
      message: '验证码已过期或不存在，请刷新后重试'
    };
  }
  
  const captchaData = captchaCodes.get(captchaId);
  
  // 检查是否已使用
  if (captchaData.used) {
    captchaCodes.delete(captchaId);
    return {
      success: false,
      message: '验证码已使用，请刷新后重试'
    };
  }
  
  // 检查是否过期
  if (Date.now() > captchaData.expireAt) {
    captchaCodes.delete(captchaId);
    return {
      success: false,
      message: '验证码已过期，请刷新后重试'
    };
  }
  
  // 根据不同规则类型验证
  const ruleType = captchaData.ruleType;
  const userIds = userOrder.split(',');
  let isValid = false;
  let errorMessage = '排序错误，请重新排列';
  
  switch (ruleType) {
    case RULE_TYPES.POSITION:
      // 指定位置验证：只检查目标英雄是否在指定位置
      const targetHeroId = captchaData.targetHeroId;
      const targetPosition = captchaData.targetPosition;
      const actualPosition = userIds.indexOf(targetHeroId) + 1; // +1 因为位置从1开始
      
      isValid = actualPosition === targetPosition;
      if (!isValid) {
        const targetHeroName = heroImages.find(h => h.id === targetHeroId)?.name || '指定英雄';
        errorMessage = `请把 ${targetHeroName} 放到第 ${targetPosition} 位`;
      }
      break;
    
    case RULE_TYPES.RELATIVE:
      // 相对位置验证：只检查hero1是否在hero2前面
      const hero1Id = captchaData.hero1Id;
      const hero2Id = captchaData.hero2Id;
      const hero1Index = userIds.indexOf(hero1Id);
      const hero2Index = userIds.indexOf(hero2Id);
      
      isValid = hero1Index < hero2Index;
      if (!isValid) {
        const hero1Name = heroImages.find(h => h.id === hero1Id)?.name || '英雄1';
        const hero2Name = heroImages.find(h => h.id === hero2Id)?.name || '英雄2';
        errorMessage = `请把 ${hero1Name} 放在 ${hero2Name} 前面`;
      }
      break;
    
    default:
      // 其他规则：需要完全匹配顺序
      isValid = userOrder === captchaData.code;
      if (!isValid) {
        if (ruleType === RULE_TYPES.ALPHA_ASC) {
          errorMessage = '排序错误，请按字母顺序排列（A→Z）';
        } else if (ruleType === RULE_TYPES.ALPHA_DESC) {
          errorMessage = '排序错误，请按字母倒序排列（Z→A）';
        } else if (ruleType === RULE_TYPES.RARITY_ASC) {
          errorMessage = '排序错误，请按稀有度从低到高排列';
        } else if (ruleType === RULE_TYPES.RARITY_DESC) {
          errorMessage = '排序错误，请按稀有度从高到低排列';
        }
      }
  }
  
  // 验证失败
  if (!isValid) {
    return {
      success: false,
      message: errorMessage
    };
  }
  
  // 标记为已使用并删除
  captchaCodes.delete(captchaId);
  
  console.log(`✅ 拖拽验证码验证成功: ID=${captchaId}, 规则=${ruleType}`);
  
  return {
    success: true,
    message: '验证成功'
  };
}

module.exports = {
  generateCaptcha,
  verifyCaptcha,
  generateDragCaptcha,
  verifyDragCaptcha
};

