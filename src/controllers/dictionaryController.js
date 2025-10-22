/**
 * 词典代理控制器 - 解决前端CORS跨域问题
 */

const axios = require('axios')

/**
 * 获取有道词典单词数据（整合suggest和jsonapi_s两个接口）
 */
exports.getYoudaoWord = async (req, res) => {
  try {
    const { word } = req.query
    
    if (!word) {
      return res.status(400).json({
        success: false,
        message: '请提供单词参数'
      })
    }

    const commonHeaders = {
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'zh-CN,zh;q=0.9',
      'Origin': 'https://www.youdao.com',
      'Referer': 'https://www.youdao.com/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
    }

    // 并发调用两个API接口
    const [suggestRes, jsonApiRes] = await Promise.allSettled([
      axios.get('https://dict.youdao.com/suggest', {
        params: {
          num: 5,
          ver: '3.0',
          doctype: 'json',
          cache: false,
          le: 'en',
          q: word
        },
        headers: commonHeaders,
        timeout: 5000
      }),
      axios.get('https://dict.youdao.com/jsonapi_s', {
        params: {
          doctype: 'json',
          jsonversion: 4,
          q: word
        },
        headers: commonHeaders,
        timeout: 5000
      })
    ])

    // 初始化返回数据
    const wordData = {
      word: word,
      pronunciation: {
        uk: '',
        us: ''
      },
      audioUrl: {
        uk: `https://dict.youdao.com/dictvoice?type=1&audio=${encodeURIComponent(word)}`,
        us: `https://dict.youdao.com/dictvoice?type=2&audio=${encodeURIComponent(word)}`
      },
      meanings: [],
      examples: [],
      synonyms: [],
      images: [],           // 单词相关图片
      collinsExamples: [],  // 柯林斯词典例句
      webTranslations: [],  // 网络释义
      examTypes: [],        // 适用考试类型
      phrases: [],          // 常用短语
      etymology: null,      // 词根词源
      synonymGroups: []     // 同义词分组（按词性）
    }

    // 处理suggest接口返回数据（这里不提取同义词，因为suggest返回的是相关短语）
    // 真正的同义词从jsonapi_s的syno字段提取

    // 处理jsonapi_s接口返回数据（提取音标、释义、例句、同义词、图片等）
    if (jsonApiRes.status === 'fulfilled' && jsonApiRes.value?.data) {
      const apiData = jsonApiRes.value.data

      // 提取音标
      if (apiData.simple?.word?.[0]) {
        const wordInfo = apiData.simple.word[0]
        wordData.pronunciation.uk = wordInfo.ukphone || ''
        wordData.pronunciation.us = wordInfo.usphone || ''
      }

      // 提取释义（多个词性）
      if (apiData.ec?.word?.trs && Array.isArray(apiData.ec.word.trs)) {
        apiData.ec.word.trs.forEach(tr => {
          if (tr.pos && tr.tran) {
            wordData.meanings.push({
              pos: tr.pos,
              definition: tr.tran
            })
          }
        })
      }

      // 提取双语例句（包含中英文翻译）
      if (apiData.blng_sents_part?.['sentence-pair'] && Array.isArray(apiData.blng_sents_part['sentence-pair'])) {
        wordData.examples = apiData.blng_sents_part['sentence-pair']
          .slice(0, 5)
          .map(s => ({
            english: (s.sentence || '').replace(/<\/?b>/g, ''),  // 移除HTML标签
            chinese: s['sentence-translation'] || '',
            source: s.source || ''
          }))
          .filter(ex => ex.english && ex.chinese)
      }

      // 提取柯林斯词典例句
      if (apiData.collins?.collins_entries && Array.isArray(apiData.collins.collins_entries)) {
        apiData.collins.collins_entries.forEach(entry => {
          if (entry.entries?.entry && Array.isArray(entry.entries.entry)) {
            entry.entries.entry.forEach(e => {
              if (e.tran_entry && Array.isArray(e.tran_entry)) {
                e.tran_entry.forEach(te => {
                  if (te.exam_sents?.sent && Array.isArray(te.exam_sents.sent)) {
                    te.exam_sents.sent.slice(0, 3).forEach(sent => {
                      wordData.collinsExamples.push({
                        english: sent.eng_sent || '',
                        chinese: sent.chn_sent || ''
                      })
                    })
                  }
                })
              }
            })
          }
        })
      }

      // 提取单词图片
      if (apiData.pic_dict?.pic && Array.isArray(apiData.pic_dict.pic)) {
        wordData.images = apiData.pic_dict.pic
          .slice(0, 3)
          .map(pic => pic.url || pic.image)
          .filter(url => url)
      }

      // 提取网络释义
      if (apiData.ec?.web_trans && Array.isArray(apiData.ec.web_trans)) {
        wordData.webTranslations = apiData.ec.web_trans.slice(0, 3)
      }

      // 提取考试类型
      if (apiData.ec?.exam_type && Array.isArray(apiData.ec.exam_type)) {
        wordData.examTypes = apiData.ec.exam_type
      }

      // 提取同义词分组（按词性）
      if (apiData.syno?.synos && Array.isArray(apiData.syno.synos)) {
        apiData.syno.synos.forEach(syno => {
          if (syno.ws && Array.isArray(syno.ws)) {
            // 过滤掉包含空格的短语，只保留单个单词的同义词
            const realSynonyms = syno.ws.filter(w => !w.includes(' '))
            
            if (realSynonyms.length > 0) {
              // 保存分组信息
              wordData.synonymGroups.push({
                pos: syno.pos || '',
                translation: syno.tran || '',
                words: realSynonyms
              })
              
              // 同时添加到简单列表（兼容旧代码）
              realSynonyms.forEach(w => {
                if (!wordData.synonyms.includes(w)) {
                  wordData.synonyms.push(w)
                }
              })
            }
          }
        })
      }

      // 提取常用短语
      if (apiData.phrs?.phrs && Array.isArray(apiData.phrs.phrs)) {
        wordData.phrases = apiData.phrs.phrs
          .slice(0, 10)
          .map(p => ({
            phrase: p.headword || '',
            translation: p.translation || ''
          }))
          .filter(p => p.phrase && p.translation)
      }

      // 提取词根词源
      if (apiData.etym?.etyms?.zh && Array.isArray(apiData.etym.etyms.zh)) {
        const etymItem = apiData.etym.etyms.zh[0]
        if (etymItem) {
          wordData.etymology = {
            description: etymItem.value || '',
            source: etymItem.source || '',
            word: etymItem.word || ''
          }
        }
      }
    }

    res.json({
      success: true,
      data: wordData
    })

  } catch (error) {
    console.error('获取有道词典数据失败:', error.message)
    res.status(500).json({
      success: false,
      message: '服务器错误',
      error: error.message
    })
  }
}

/**
 * 获取有道suggest接口原始数据（调试用）
 */
exports.getYoudaoSuggest = async (req, res) => {
  const { q } = req.query
  if (!q) {
    return res.status(400).json({ message: 'Query parameter "q" is required.' })
  }
  try {
    const response = await axios.get('https://dict.youdao.com/suggest', {
      params: {
        num: 5,
        ver: '3.0',
        doctype: 'json',
        cache: false,
        le: 'en',
        q: q
      },
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'Origin': 'https://www.youdao.com',
        'Referer': 'https://www.youdao.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
      }
    })
    res.json(response.data)
  } catch (error) {
    console.error('Error proxying Youdao suggest API:', error.message)
    res.status(500).json({ message: 'Failed to fetch Youdao suggest data.' })
  }
}

/**
 * 获取有道jsonapi_s接口原始数据（调试用）
 */
exports.getYoudaoJsonApi = async (req, res) => {
  const { q } = req.query
  if (!q) {
    return res.status(400).json({ message: 'Query parameter "q" is required.' })
  }
  try {
    const response = await axios.get('https://dict.youdao.com/jsonapi_s', {
      params: {
        doctype: 'json',
        jsonversion: 4,
        q: q
      },
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'Origin': 'https://www.youdao.com',
        'Referer': 'https://www.youdao.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
      }
    })
    res.json(response.data)
  } catch (error) {
    console.error('Error proxying Youdao jsonapi_s API:', error.message)
    res.status(500).json({ message: 'Failed to fetch Youdao jsonapi_s data.' })
  }
}

