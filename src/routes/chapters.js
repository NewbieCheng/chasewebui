const express = require('express');
const router = express.Router();
const chapterController = require('../controllers/chapterController');
const { authenticate } = require('../middleware/auth');

// 所有路由都需要认证
router.use(authenticate);

/**
 * @route   GET /api/chapters
 * @desc    获取所有章节列表（用于地图显示）
 * @access  Private
 */
router.get('/', chapterController.getAllChapters);

/**
 * @route   GET /api/chapters/:id
 * @desc    获取章节详情（包含思维导图、单词、Boss挑战）
 * @access  Private
 * @param   {string} id - 章节ID，格式：chapter-1 或 1
 */
router.get('/:id', chapterController.getChapterDetail);

/**
 * @route   PUT /api/chapters/:chapterId/words/:wordId
 * @desc    更新单词学习进度
 * @access  Private
 * @body    {status, reviewCount, correctCount}
 */
router.put('/:chapterId/words/:wordId', chapterController.updateWordProgress);

/**
 * @route   POST /api/chapters/:chapterId/boss
 * @desc    提交Boss挑战结果
 * @access  Private
 * @body    {score, totalQuestions, timeUsed, isPassed, isPerfect}
 */
router.post('/:chapterId/boss', chapterController.submitBossChallenge);

/**
 * @route   GET /api/chapters/:chapterId/boss/history
 * @desc    获取Boss挑战历史记录
 * @access  Private
 * @query   {number} limit - 返回记录数量，默认10
 */
router.get('/:chapterId/boss/history', chapterController.getBossHistory);

module.exports = router;

