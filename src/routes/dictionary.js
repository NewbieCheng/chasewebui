/**
 * 词典代理路由
 */

const express = require('express')
const router = express.Router()
const dictionaryController = require('../controllers/dictionaryController')

// 获取有道词典单词数据（整合接口）
router.get('/youdao', dictionaryController.getYoudaoWord)

// 原始接口代理（调试用）
router.get('/suggest', dictionaryController.getYoudaoSuggest)
router.get('/jsonapi_s', dictionaryController.getYoudaoJsonApi)

module.exports = router

