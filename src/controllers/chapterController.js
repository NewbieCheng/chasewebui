const ChapterOptimized = require('../models/ChapterOptimized');

// 获取所有章节列表（用于地图显示）
async function getAllChapters(req, res) {
  try {
    const userId = req.userId; // 从认证中间件获取
    const { mapNumber } = req.query; // 获取地图编号参数
    
    // 使用优化后的方法，支持按地图筛选
    const chapters = await ChapterOptimized.getAllChaptersWithProgress(userId, mapNumber ? parseInt(mapNumber) : null);
    
    // 转换为前端需要的格式
    const formattedChapters = chapters.map(chapter => {
      // 解析 root_info（格式: "词根 - 含义"）
      const rootParts = chapter.root_info ? chapter.root_info.split(' - ') : ['', ''];
      
      return {
        id: `chapter-${chapter.id}`,
        mapNumber: chapter.map_number,
        chapterInMap: chapter.chapter_in_map,
        isHiddenMap: Boolean(chapter.is_hidden_map),
        name: chapter.name,
        description: chapter.description,
        position: {
          x: parseFloat(chapter.position_x),
          y: parseFloat(chapter.position_y)
        },
        status: chapter.user_status,
        rootWord: rootParts[0] || '',
        rootMeaning: rootParts[1] || '',
        rootInfo: chapter.root_info,
        wordCount: chapter.total_words_count,
        learnedCount: chapter.learned_count,  // 优化后的字段名
        bossStatus: chapter.boss_status,
        rewards: {
          coins: chapter.reward_coins,
          exp: chapter.reward_exp,
          diamonds: chapter.reward_diamonds || 0
        },
        unlockRequirement: chapter.unlock_requirement
      };
    });
    
    res.json({
      success: true,
      message: '获取章节列表成功',
      data: formattedChapters
    });
  } catch (error) {
    console.error('获取章节列表错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取章节列表失败'
    });
  }
}

// 获取章节详情（包含思维导图数据）
async function getChapterDetail(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params; // chapter-1 或 1
    
    // 提取数字ID
    const chapterId = id.replace('chapter-', '');
    
    // 获取章节基本信息
    const chapter = await ChapterOptimized.getChapterById(chapterId, userId);
    
    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: '章节不存在'
      });
    }
    
    // 获取单词列表（使用优化后的方法）
    const words = await ChapterOptimized.getWordsWithProgress(chapterId, userId);
    
    // 获取Boss挑战数据
    const bossChallenge = await ChapterOptimized.getBossChallengeData(chapterId);
    
    // 计算已学习数量
    const learnedCount = words.filter(w => w.user_status === 'mastered').length;
    
    // 解析 root_info（格式: "词根 - 含义"）
    const rootParts = chapter.root_info ? chapter.root_info.split(' - ') : ['', ''];
    const rootWord = rootParts[0] || '';
    const rootMeaning = rootParts[1] || '';
    
    // 构造前端需要的数据格式
    const chapterData = {
      chapterNode: {
        id: `chapter-${chapter.id}`,
        mapNumber: chapter.map_number,
        chapterInMap: chapter.chapter_in_map,
        isHiddenMap: Boolean(chapter.is_hidden_map),
        name: chapter.name,
        description: chapter.description,
        status: chapter.user_status,
        rootWord: rootWord,
        rootMeaning: rootMeaning,
        rootInfo: chapter.root_info,
        wordCount: words.length,
        learnedCount: learnedCount,  // 从单词列表动态计算
        bossStatus: chapter.boss_status,
        rewards: {
          coins: chapter.reward_coins,
          exp: chapter.reward_exp,
          diamonds: chapter.reward_diamonds || 0
        }
      },
      rootNode: {
        root: rootWord,
        meaning: rootMeaning,
        origin: chapter.root_origin || '',
        examples: [] // 可以从数据库额外表获取
      },
      wordNodes: words.map(word => ({
        id: `word-${word.id}`,
        word: word.word,
        pronunciation: word.pronunciation || '',
        meaning: word.meaning,
        rootBreakdown: word.root_breakdown || '',
        example: word.example_sentence || '',
        exampleTranslation: word.example_translation || '',
        position: word.position,
        level: word.level,
        status: word.user_status,
        prerequisites: word.prerequisites.map(p => `word-${p}`),
        rewards: {
          coins: word.reward_coins,
          exp: word.reward_exp
        }
      })),
      bossChallenge: bossChallenge ? {
        id: `boss-${chapter.id}`,
        chapterId: `chapter-${chapter.id}`,
        name: bossChallenge.name,
        description: bossChallenge.description,
        questions: bossChallenge.questions.map(q => ({
          id: `question-${q.id}`,
          type: q.question_type,
          question: q.question,
          options: q.options,
          correctAnswer: q.question_type === 'choice' ? parseInt(q.correct_answer) : q.correct_answer,
          explanation: q.explanation,
          relatedWord: q.related_word || ''
        })),
        passingScore: bossChallenge.passing_score,
        perfectScore: bossChallenge.perfect_score,
        timeLimit: bossChallenge.time_limit,
        rewards: {
          base: {
            coins: bossChallenge.reward_coins_base,
            exp: bossChallenge.reward_exp_base
          },
          perfect: {
            coins: bossChallenge.reward_coins_perfect,
            exp: bossChallenge.reward_exp_perfect,
            diamonds: bossChallenge.reward_diamonds_perfect
          }
        }
      } : null
    };
    
    res.json({
      success: true,
      message: '获取章节详情成功',
      data: chapterData
    });
  } catch (error) {
    console.error('获取章节详情错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取章节详情失败'
    });
  }
}

// 更新单词学习进度
async function updateWordProgress(req, res) {
  try {
    const userId = req.userId;
    const { wordId, chapterId } = req.params;
    const { status, reviewCount, correctCount } = req.body;
    
    // 验证状态
    const validStatuses = ['locked', 'available', 'learned', 'mastered'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的学习状态'
      });
    }
    
    // 提取数字ID
    const wordIdNum = parseInt(wordId.replace('word-', ''));
    const chapterIdNum = parseInt(chapterId.replace('chapter-', ''));
    
    // 只有mastered状态才记录（优化方案）
    if (status === 'mastered') {
      const result = await ChapterOptimized.masterWord(userId, chapterIdNum, wordIdNum);
      
      // ✅ 优化：直接使用 masterWord 返回的计数，不需要重新查询所有单词
      const masteredCount = result.masteredCount;
      
      res.json({
        success: true,
        message: '学习进度更新成功',
        data: {
          wordStatus: status,
          chapterProgress: {
            learnedCount: masteredCount,
            masteredCount: masteredCount,
            bossStatus: result.bossUnlocked ? 'available' : 'locked'
          }
        }
      });
    } else {
      // 其他状态（available, learned）不需要持久化，直接返回成功
      res.json({
        success: true,
        message: '学习进度更新成功',
        data: {
          wordStatus: status,
          chapterProgress: {
            learnedCount: 0,
            masteredCount: 0,
            bossStatus: 'locked'
          }
        }
      });
    }
  } catch (error) {
    console.error('更新学习进度错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，更新学习进度失败'
    });
  }
}

// 提交Boss挑战结果
async function submitBossChallenge(req, res) {
  try {
    const userId = req.userId;
    const { chapterId } = req.params;
    const { score, totalQuestions, timeUsed, isPassed, isPerfect } = req.body;
    
    // 提取数字ID
    const chapterIdNum = chapterId.replace('chapter-', '');
    
    // 获取Boss配置以计算奖励
    const bossChallenge = await ChapterOptimized.getBossChallengeData(chapterIdNum);
    
    if (!bossChallenge) {
      return res.status(404).json({
        success: false,
        message: 'Boss挑战不存在'
      });
    }
    
    // 计算奖励
    let rewards = { coins: 0, exp: 0, diamonds: 0 };
    if (isPerfect) {
      rewards = {
        coins: bossChallenge.reward_coins_perfect,
        exp: bossChallenge.reward_exp_perfect,
        diamonds: bossChallenge.reward_diamonds_perfect
      };
    } else if (isPassed) {
      rewards = {
        coins: bossChallenge.reward_coins_base,
        exp: bossChallenge.reward_exp_base,
        diamonds: 0
      };
    }
    
    // 保存挑战记录
    await ChapterOptimized.saveBossRecord(userId, chapterIdNum, {
      score,
      total_questions: totalQuestions,
      time_used: timeUsed,
      is_passed: isPassed,
      is_perfect: isPerfect,
      reward_coins: rewards.coins,
      reward_exp: rewards.exp,
      reward_diamonds: rewards.diamonds
    });
    
    // 更新用户金币和经验（需要User模型）
    // TODO: 调用User.updateCoinsAndExp(userId, rewards.coins, rewards.exp)
    
    res.json({
      success: true,
      message: 'Boss挑战结果提交成功',
      data: {
        isPassed,
        isPerfect,
        score,
        rewards
      }
    });
  } catch (error) {
    console.error('提交Boss挑战结果错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，提交Boss挑战结果失败'
    });
  }
}

// 获取Boss挑战历史记录
async function getBossHistory(req, res) {
  try {
    const userId = req.userId;
    const { chapterId } = req.params;
    const { limit = 10 } = req.query;
    
    const chapterIdNum = chapterId.replace('chapter-', '');
    
    const records = await ChapterOptimized.getBossRecords(userId, chapterIdNum, parseInt(limit));
    
    res.json({
      success: true,
      message: '获取Boss挑战历史成功',
      data: records
    });
  } catch (error) {
    console.error('获取Boss挑战历史错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取Boss挑战历史失败'
    });
  }
}

module.exports = {
  getAllChapters,
  getChapterDetail,
  updateWordProgress,
  submitBossChallenge,
  getBossHistory
};

