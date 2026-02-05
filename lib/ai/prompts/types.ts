import { Locale } from '@/lib/i18n/config'
import { AgentType } from '@/lib/agent/personas-v3'

/**
 * AI 提示词配置类型定义
 */

export interface AgentPromptConfig {
  id: AgentType
  name: string
  role: string
  description: string
  systemPrompt: string
  capabilities: string[]
}

export interface LanguageInstructionConfig {
  languageName: string
  instruction: string
  strictMode: string
}

export interface AIPromptsConfig {
  agents: Record<AgentType, AgentPromptConfig>
  languageInstructions: Record<Locale, LanguageInstructionConfig>
  commonPrompts: {
    intentAnalysis: string
    visionAnalysis: string
    designPlan: string
    clarification: string
    markerAnalysis: string
  }
}
