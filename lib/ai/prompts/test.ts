/**
 * AI 提示词国际化系统测试
 * 
 * 运行方式：
 * node --loader ts-node/esm lib/ai/prompts/test.ts
 * 或
 * npx tsx lib/ai/prompts/test.ts
 */

import { 
  getLanguageInstruction,
  getAgentSystemPrompt,
  buildSystemPrompt,
  getCommonPrompt,
  hasFullPromptSupport,
  getSupportedLanguages
} from './index'
import { 
  buildLanguageInstruction,
  buildIntentAnalysisPrompt,
  buildImageAnalysisPrompt,
  buildDesignPlanPrompt,
  buildMarkerAnalysisPrompt,
  getUserLanguageName
} from './helpers'
import { AgentType } from '@/lib/agent/personas-v3'
import { Locale } from '@/lib/i18n/config'

console.log('🧪 AI 提示词国际化系统测试\n')

// 测试 1: 语言支持检查
console.log('📋 测试 1: 检查支持的语言')
console.log('=' .repeat(50))
const supportedLanguages = getSupportedLanguages()
console.log('支持的语言:', supportedLanguages.join(', '))

supportedLanguages.forEach(locale => {
  const hasSupport = hasFullPromptSupport(locale)
  const status = hasSupport ? '✅' : '⚠️'
  console.log(`${status} ${locale}: ${hasSupport ? '完整支持' : '部分支持'}`)
})
console.log()

// 测试 2: 语言指令
console.log('📋 测试 2: 语言指令')
console.log('=' .repeat(50))
const testLocales: Locale[] = ['zh-CN', 'en', 'ja']
testLocales.forEach(locale => {
  console.log(`\n语言: ${locale}`)
  console.log(`显示名称: ${getUserLanguageName(locale)}`)
  
  const instruction = getLanguageInstruction(locale, false)
  console.log(`普通模式: ${instruction.substring(0, 100)}...`)
  
  const strictInstruction = getLanguageInstruction(locale, true)
  console.log(`严格模式: ${strictInstruction.substring(0, 100)}...`)
})
console.log()

// 测试 3: Agent 提示词
console.log('📋 测试 3: Agent 提示词')
console.log('=' .repeat(50))
const testAgents = [AgentType.COCO, AgentType.LUMEN, AgentType.POSTER]
testAgents.forEach(agent => {
  console.log(`\nAgent: ${agent}`)
  testLocales.forEach(locale => {
    const prompt = getAgentSystemPrompt(agent, locale)
    const preview = prompt.substring(0, 80).replace(/\n/g, ' ')
    console.log(`  ${locale}: ${preview}...`)
  })
})
console.log()

// 测试 4: 辅助函数
console.log('📋 测试 4: 辅助函数')
console.log('=' .repeat(50))

console.log('\n4.1 意图分析提示词')
testLocales.forEach(locale => {
  const prompt = buildIntentAnalysisPrompt(locale)
  console.log(`${locale}: ${prompt.substring(0, 100).replace(/\n/g, ' ')}...`)
})

console.log('\n4.2 图片分析提示词')
testLocales.forEach(locale => {
  const prompt = buildImageAnalysisPrompt(locale, 3, '设计一个海报')
  console.log(`${locale}: ${prompt.substring(0, 100).replace(/\n/g, ' ')}...`)
})

console.log('\n4.3 设计计划提示词')
testLocales.forEach(locale => {
  const prompt = buildDesignPlanPrompt(locale, '设计一个Logo', false)
  console.log(`${locale}: ${prompt.substring(0, 100).replace(/\n/g, ' ')}...`)
})

console.log('\n4.4 标记分析提示词')
testLocales.forEach(locale => {
  const prompt = buildMarkerAnalysisPrompt(locale, 0.5, 0.5)
  console.log(`${locale}: ${prompt.substring(0, 100).replace(/\n/g, ' ')}...`)
})
console.log()

// 测试 5: 完整系统提示词构建
console.log('📋 测试 5: 完整系统提示词构建')
console.log('=' .repeat(50))
testLocales.forEach(locale => {
  console.log(`\n语言: ${locale}`)
  const systemPrompt = buildSystemPrompt(AgentType.COCO, locale, true)
  const lines = systemPrompt.split('\n')
  console.log(`总行数: ${lines.length}`)
  console.log(`前3行:`)
  lines.slice(0, 3).forEach(line => console.log(`  ${line}`))
  console.log(`  ...`)
  console.log(`后3行:`)
  lines.slice(-3).forEach(line => console.log(`  ${line}`))
})
console.log()

// 测试 6: 通用提示词
console.log('📋 测试 6: 通用提示词')
console.log('=' .repeat(50))
const commonPromptKeys = ['intentAnalysis', 'visionAnalysis', 'designPlan'] as const
commonPromptKeys.forEach(key => {
  console.log(`\n${key}:`)
  testLocales.forEach(locale => {
    const prompt = getCommonPrompt(key, locale)
    console.log(`  ${locale}: ${prompt.substring(0, 80).replace(/\n/g, ' ')}...`)
  })
})
console.log()

// 测试 7: 边界情况
console.log('📋 测试 7: 边界情况')
console.log('=' .repeat(50))

console.log('\n7.1 不存在的语言')
try {
  const instruction = getLanguageInstruction('xx' as Locale, true)
  console.log('✅ 返回了默认值:', instruction.substring(0, 50))
} catch (e) {
  console.log('❌ 抛出了错误:', e)
}

console.log('\n7.2 不存在的 Agent')
try {
  const prompt = getAgentSystemPrompt('nonexistent' as AgentType, 'zh-CN')
  console.log('✅ 返回了空字符串或默认值:', prompt.length === 0 ? '空' : '有内容')
} catch (e) {
  console.log('❌ 抛出了错误:', e)
}

console.log('\n7.3 undefined locale')
try {
  const name = getUserLanguageName(undefined)
  console.log('✅ 返回了默认值:', name)
} catch (e) {
  console.log('❌ 抛出了错误:', e)
}

console.log()
console.log('=' .repeat(50))
console.log('✅ 所有测试完成！')
console.log()

// 输出统计信息
console.log('📊 统计信息')
console.log('=' .repeat(50))
console.log(`支持的语言数量: ${supportedLanguages.length}`)
console.log(`完整支持的语言: ${supportedLanguages.filter(l => hasFullPromptSupport(l)).length}`)
console.log(`Agent 类型数量: ${Object.keys(AgentType).length}`)
console.log(`通用提示词数量: ${commonPromptKeys.length}`)
console.log()

// 输出建议
console.log('💡 建议')
console.log('=' .repeat(50))
const partialSupport = supportedLanguages.filter(l => !hasFullPromptSupport(l))
if (partialSupport.length > 0) {
  console.log('⚠️  以下语言需要完善配置:')
  partialSupport.forEach(locale => {
    console.log(`   - ${locale}`)
  })
} else {
  console.log('✅ 所有语言都已完整配置')
}
console.log()
