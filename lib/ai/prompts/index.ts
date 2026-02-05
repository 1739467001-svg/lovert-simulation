import { Locale } from '@/lib/i18n/config'
import { AgentType } from '@/lib/agent/personas-v3'
import { AIPromptsConfig, AgentPromptConfig, LanguageInstructionConfig } from './types'
import { zhCNPrompts } from './zh-CN'
import { enPrompts } from './en'
import { jaPrompts } from './ja'

/**
 * AI 提示词配置加载器
 * 
 * 这个模块负责：
 * 1. 根据用户语言加载对应的提示词配置
 * 2. 提供国际化的语言指令
 * 3. 提供 Agent 的系统提示词
 */

// 所有语言的提示词配置
const promptConfigs: Record<Locale, AIPromptsConfig> = {
  'zh-CN': zhCNPrompts,
  'zh-TW': zhCNPrompts, // 暂时使用简体中文配置
  'en': enPrompts,
  'de': enPrompts, // 暂时使用英文配置
  'ru': enPrompts, // 暂时使用英文配置
  'fr': enPrompts, // 暂时使用英文配置
  'ko': enPrompts, // 暂时使用英文配置
  'pt': enPrompts, // 暂时使用英文配置
  'ja': jaPrompts,
  'it': enPrompts, // 暂时使用英文配置
}

/**
 * 获取指定语言的提示词配置
 */
export function getPromptsConfig(locale: Locale): AIPromptsConfig {
  return promptConfigs[locale] || promptConfigs['zh-CN']
}

/**
 * 获取语言指令（用于强制 AI 使用指定语言回复）
 * @param userLocale 用户选择的界面语言
 * @param strictMode 是否使用严格模式（更强的语言约束）
 */
export function getLanguageInstruction(userLocale: Locale, strictMode: boolean = true): string {
  const config = getPromptsConfig(userLocale)
  const langConfig = config.languageInstructions[userLocale]
  
  if (!langConfig) {
    console.warn(`[AI Prompts] Language instruction not found for locale: ${userLocale}`)
    return `CRITICAL: You MUST respond in ${userLocale}. All your responses, explanations, and messages must be in ${userLocale}.`
  }
  
  return strictMode ? langConfig.strictMode : langConfig.instruction
}

/**
 * 获取 Agent 的系统提示词
 * @param agentType Agent 类型
 * @param userLocale 用户选择的界面语言
 */
export function getAgentSystemPrompt(agentType: AgentType, userLocale: Locale): string {
  const config = getPromptsConfig(userLocale)
  const agentConfig = config.agents[agentType]
  
  if (!agentConfig) {
    console.warn(`[AI Prompts] Agent config not found for: ${agentType}`)
    return ''
  }
  
  return agentConfig.systemPrompt
}

/**
 * 获取 Agent 的完整配置
 */
export function getAgentConfig(agentType: AgentType, userLocale: Locale): AgentPromptConfig | null {
  const config = getPromptsConfig(userLocale)
  return config.agents[agentType] || null
}

/**
 * 获取通用提示词
 */
export function getCommonPrompt(promptKey: keyof AIPromptsConfig['commonPrompts'], userLocale: Locale): string {
  const config = getPromptsConfig(userLocale)
  return config.commonPrompts[promptKey] || ''
}

/**
 * 构建完整的系统提示词（Agent 提示词 + 语言指令）
 * @param agentType Agent 类型
 * @param userLocale 用户选择的界面语言
 * @param strictMode 是否使用严格模式
 */
export function buildSystemPrompt(agentType: AgentType, userLocale: Locale, strictMode: boolean = true): string {
  const agentPrompt = getAgentSystemPrompt(agentType, userLocale)
  const languageInstruction = getLanguageInstruction(userLocale, strictMode)
  
  return `${agentPrompt}

${languageInstruction}`
}

/**
 * 获取所有支持的语言列表
 */
export function getSupportedLanguages(): Locale[] {
  return Object.keys(promptConfigs) as Locale[]
}

/**
 * 检查某个语言是否有完整的提示词配置
 */
export function hasFullPromptSupport(locale: Locale): boolean {
  const config = promptConfigs[locale]
  if (!config) return false
  
  // 检查是否有所有 Agent 的配置
  const requiredAgents = [
    AgentType.COCO,
    AgentType.LUMEN,
    AgentType.CAMERON,
    AgentType.VIREO,
    AgentType.POSTER,
    AgentType.IPMAN,
    AgentType.INTENT,
    AgentType.VISION
  ]
  
  return requiredAgents.every(agent => !!config.agents[agent])
}

/**
 * 获取语言的显示名称
 */
export function getLanguageDisplayName(locale: Locale, targetLocale: Locale): string {
  const config = getPromptsConfig(targetLocale)
  const langConfig = config.languageInstructions[locale]
  return langConfig?.languageName || locale
}

// 导出类型
export type { AIPromptsConfig, AgentPromptConfig, LanguageInstructionConfig }
