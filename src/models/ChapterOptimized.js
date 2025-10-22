const { pool } = require('../config/database');

/**
 * 优化版章节模型
 * 核心优化：只记录已掌握的单词ID，不为每个单词创建记录
 */
class ChapterOptimized {
  
  /**
   * 获取用户在某章节的进度
   * @param {number} userId 
   * @param {number} chapterId 
   * @returns {Object} {masteredWordIds: [], learnedCount: 0, status: 'available'}
   */
  static async getUserChapterProgress(userId, chapterId) {
    const [rows] = await pool.query(
      `SELECT 
        mastered_word_ids,
        learned_count,
        total_words,
        status,
        boss_status,
        boss_best_score,
        boss_attempts,
        last_study_time
      FROM user_chapter_progress
      WHERE user_id = ? AND chapter_id = ?`,
      [userId, chapterId]
    );
    
    if (rows.length === 0) {
      // 没有记录，检查是否是第一个章节（地图1的第1章）
      const [chapterInfo] = await pool.query(
        'SELECT map_number, chapter_in_map FROM chapters WHERE id = ?',
        [chapterId]
      );
      
      const isFirstChapter = chapterInfo.length > 0 && 
                             chapterInfo[0].map_number === 1 && 
                             chapterInfo[0].chapter_in_map === 1;
      
      return {
        masteredWordIds: [],
        learnedCount: 0,
        status: isFirstChapter ? 'available' : 'locked',
        bossStatus: 'locked'
      };
    }
    
    return {
      masteredWordIds: rows[0].mastered_word_ids || [],
      learnedCount: rows[0].learned_count || 0,
      totalWords: rows[0].total_words || 0,
      status: rows[0].status,
      bossStatus: rows[0].boss_status,
      bossBestScore: rows[0].boss_best_score || 0,
      bossAttempts: rows[0].boss_attempts || 0,
      lastStudyTime: rows[0].last_study_time
    };
  }
  
  /**
   * 获取章节的所有单词（带动态计算的状态）
   * @param {number} chapterId 
   * @param {number} userId 
   * @returns {Array} 单词列表
   */
  /**
   * 获取章节的所有单词（带动态计算的状态）
   * 线性解锁逻辑：学完一个单词，自动解锁下一个
   */
  static async getWordsWithProgress(chapterId, userId) {
    // 1. 获取章节所有单词（按顺序）
    const [words] = await pool.query(
      `SELECT 
        w.*
      FROM words w
      WHERE w.chapter_id = ?
      ORDER BY w.sort_order, w.level, w.id`,
      [chapterId]
    );
    
    // 2. 获取用户进度（已掌握的单词ID列表）
    const progress = await this.getUserChapterProgress(userId, chapterId);
    const masteredIds = progress.masteredWordIds || [];
    
    // 3. 线性解锁逻辑：根据已掌握数量判断状态
    const masteredCount = masteredIds.length;
    
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      
      // 设置空的前置依赖（前端兼容）
      word.prerequisites = [];
      
      // 判断状态
      if (masteredIds.includes(word.id)) {
        // 已经掌握
        word.user_status = 'mastered';
      } else if (i <= masteredCount) {
        // 可以学习：当前是下一个单词
        word.user_status = 'available';
      } else {
        // 锁定：后面的单词
        word.user_status = 'locked';
      }
    }
    
    return words;
  }
  
  /**
   * 标记单词为已掌握
   * @param {number} userId 
   * @param {number} chapterId 
   * @param {number} wordId 
   */
  static async masterWord(userId, chapterId, wordId) {
    // 1. 获取当前进度
    const progress = await this.getUserChapterProgress(userId, chapterId);
    
    // 2. 如果已经掌握，跳过
    if (progress.masteredWordIds.includes(wordId)) {
      return { success: true, message: '该单词已掌握' };
    }
    
    // 3. 添加到已掌握列表
    const newMasteredIds = [...progress.masteredWordIds, wordId];
    
    // 4. 更新或插入记录
    const [result] = await pool.query(
      `INSERT INTO user_chapter_progress 
        (user_id, chapter_id, mastered_word_ids, learned_count, last_study_time)
      VALUES (?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        mastered_word_ids = VALUES(mastered_word_ids),
        learned_count = VALUES(learned_count),
        last_study_time = NOW()`,
      [userId, chapterId, JSON.stringify(newMasteredIds), newMasteredIds.length]
    );
    
    // 5. 检查是否完成所有单词
    const [totalWords] = await pool.query(
      'SELECT COUNT(*) as count FROM words WHERE chapter_id = ?',
      [chapterId]
    );
    
    const allCompleted = newMasteredIds.length === totalWords[0].count;
    
    if (allCompleted) {
      // 解锁Boss
      await pool.query(
        `UPDATE user_chapter_progress 
        SET boss_status = 'available', status = 'completed'
        WHERE user_id = ? AND chapter_id = ?`,
        [userId, chapterId]
      );
    }
    
    return { 
      success: true, 
      masteredCount: newMasteredIds.length,
      allCompleted,
      bossUnlocked: allCompleted
    };
  }
  
  /**
   * 获取单个章节信息（带用户进度）
   * @param {number} chapterId 
   * @param {number} userId 
   */
  static async getChapterById(chapterId, userId) {
    const query = `
      SELECT 
        c.*,
        COALESCE(ucp.status, 
          CASE 
            WHEN c.map_number = 1 AND c.chapter_in_map = 1 THEN 'available'
            ELSE 'locked'
          END
        ) as user_status,
        COALESCE(ucp.learned_count, 0) as learned_words_count,
        COALESCE(ucp.learned_count, 0) as mastered_words_count,
        COALESCE(ucp.boss_status, 'locked') as boss_status,
        COALESCE(ucp.boss_best_score, 0) as boss_best_score,
        COALESCE(ucp.boss_attempts, 0) as boss_attempts
      FROM chapters c
      LEFT JOIN user_chapter_progress ucp ON c.id = ucp.chapter_id AND ucp.user_id = ?
      WHERE c.id = ?
    `;
    
    const [rows] = await pool.query(query, [userId, chapterId]);
    return rows[0];
  }

  /**
   * 获取所有章节列表（带用户进度）
   * @param {number} userId 
   * @param {number|null} mapNumber - 地图编号，如果为null则查询所有地图
   */
  static async getAllChaptersWithProgress(userId, mapNumber = null) {
    let query = `SELECT 
        c.*,
        COALESCE(ucp.learned_count, 0) as learned_count,
        COALESCE(ucp.status, 
          CASE WHEN c.map_number = 1 AND c.chapter_in_map = 1 THEN 'available' ELSE 'locked' END
        ) as user_status,
        COALESCE(ucp.boss_status, 'locked') as boss_status,
        (SELECT COUNT(*) FROM words WHERE chapter_id = c.id) as total_words_count
      FROM chapters c
      LEFT JOIN user_chapter_progress ucp 
        ON c.id = ucp.chapter_id AND ucp.user_id = ?
      WHERE 1=1`;
    
    const params = [userId];
    
    // 如果指定了地图编号，添加筛选条件
    if (mapNumber !== null) {
      query += ` AND c.map_number = ?`;
      params.push(mapNumber);
    }
    
    query += ` ORDER BY c.map_number, c.chapter_in_map, c.sort_order`;
    
    const [chapters] = await pool.query(query, params);
    
    return chapters;
  }
  
  /**
   * 数据迁移：从旧表迁移到新表
   * @param {number} userId 
   */
  static async migrateUserProgress(userId) {
    // 查询旧表数据
    const [oldProgress] = await pool.query(
      `SELECT 
        chapter_id,
        GROUP_CONCAT(word_id) as word_ids,
        COUNT(*) as count
      FROM user_word_progress
      WHERE user_id = ? AND status = 'mastered'
      GROUP BY chapter_id`,
      [userId]
    );
    
    // 迁移到新表
    for (let chapter of oldProgress) {
      const wordIds = chapter.word_ids.split(',').map(id => parseInt(id));
      
      await pool.query(
        `INSERT INTO user_chapter_progress 
          (user_id, chapter_id, mastered_word_ids, learned_count)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          mastered_word_ids = VALUES(mastered_word_ids),
          learned_count = VALUES(learned_count)`,
        [userId, chapter.chapter_id, JSON.stringify(wordIds), wordIds.length]
      );
    }
    
    return { success: true, migratedChapters: oldProgress.length };
  }

  /**
   * 获取章节的Boss挑战配置和题目
   * @param {number} chapterId 
   */
  static async getBossChallengeData(chapterId) {
    // 获取配置
    const [configRows] = await pool.query(
      'SELECT * FROM boss_challenges WHERE chapter_id = ?',
      [chapterId]
    );
    
    if (configRows.length === 0) {
      return null;
    }
    
    const config = configRows[0];
    
    // 获取题目
    const [questions] = await pool.query(
      `SELECT 
        bq.id,
        bq.question_type,
        bq.question,
        bq.options,
        bq.correct_answer,
        bq.explanation,
        bq.related_word_id,
        w.word as related_word
      FROM boss_questions bq
      LEFT JOIN words w ON bq.related_word_id = w.id
      WHERE bq.chapter_id = ?
      ORDER BY bq.sort_order, bq.id`,
      [chapterId]
    );
    
    // 处理选项：如果是字符串则解析，如果已经是对象则直接使用
    questions.forEach(q => {
      if (q.options) {
        // 如果是字符串，尝试解析为JSON
        if (typeof q.options === 'string') {
          try {
            q.options = JSON.parse(q.options);
          } catch (e) {
            console.error(`解析选项失败 (question ${q.id}):`, e.message);
            q.options = [];
          }
        }
        // 如果已经是对象/数组，直接使用
      }
    });
    
    return {
      ...config,
      questions
    };
  }

  /**
   * 保存Boss挑战记录
   * @param {number} userId 
   * @param {number} chapterId 
   * @param {Object} recordData 
   */
  static async saveBossRecord(userId, chapterId, recordData) {
    const {
      score,
      total_questions,
      time_used,
      is_passed,
      is_perfect,
      reward_coins,
      reward_exp,
      reward_diamonds
    } = recordData;
    
    const query = `
      INSERT INTO boss_challenge_records
        (user_id, chapter_id, score, total_questions, time_used, is_passed, is_perfect, reward_coins, reward_exp, reward_diamonds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const [result] = await pool.query(query, [
      userId, chapterId, score, total_questions, time_used,
      is_passed, is_perfect, reward_coins, reward_exp, reward_diamonds
    ]);
    
    // 更新用户章节进度中的Boss状态
    const bossStatus = is_perfect ? 'perfect' : (is_passed ? 'passed' : 'locked');
    
    await pool.query(`
      UPDATE user_chapter_progress
      SET 
        boss_status = ?,
        boss_best_score = GREATEST(COALESCE(boss_best_score, 0), ?),
        boss_attempts = boss_attempts + 1,
        last_study_time = CURRENT_TIMESTAMP
      WHERE user_id = ? AND chapter_id = ?
    `, [bossStatus, score, userId, chapterId]);
    
    return result.insertId;
  }

  /**
   * 获取用户的Boss挑战历史
   * @param {number} userId 
   * @param {number} chapterId 
   * @param {number} limit 
   */
  static async getBossRecords(userId, chapterId, limit = 10) {
    const query = `
      SELECT * FROM boss_challenge_records
      WHERE user_id = ? AND chapter_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `;
    
    const [rows] = await pool.query(query, [userId, chapterId, limit]);
    return rows;
  }
}

module.exports = ChapterOptimized;

