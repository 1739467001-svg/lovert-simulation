import { Locale } from '@/lib/i18n/config'
import { getLanguageInstruction, getAgentSystemPrompt, buildSystemPrompt } from '@/lib/ai/prompts'
import { AgentType } from '@/lib/agent/personas-v3'

/**
 * 流式聊天 API 的提示词辅助函数
 */

/**
 * 获取语言映射（用于向 AI 说明语言名称）
 */
export function getLanguageMap(): Record<string, string> {
  return {
    'zh-CN': 'Simplified Chinese (简体中文)',
    'zh-TW': 'Traditional Chinese (繁體中文)',
    'en': 'English',
    'de': 'German (Deutsch)',
    'ru': 'Russian (Русский)',
    'fr': 'French (Français)',
    'ko': 'Korean (한국어)',
    'pt': 'Portuguese (Português)',
    'ja': 'Japanese (日本語)',
    'it': 'Italian (Italiano)',
  }
}

/**
 * 获取用户语言的显示名称
 */
export function getUserLanguageName(locale: Locale | undefined): string {
  const languageMap = getLanguageMap()
  return locale && languageMap[locale] ? languageMap[locale] : 'Simplified Chinese (简体中文)'
}

/**
 * 构建语言指令（用于 API 调用）
 */
export function buildLanguageInstruction(locale: Locale | undefined, strictMode: boolean = true): string {
  const userLocale = (locale || 'zh-CN') as Locale
  return getLanguageInstruction(userLocale, strictMode)
}

/**
 * 构建意图分析提示词
 */
export function buildIntentAnalysisPrompt(locale: Locale | undefined): string {
  const userLocale = (locale || 'zh-CN') as Locale
  const languageInstruction = getLanguageInstruction(userLocale, true)
  const userLanguage = getUserLanguageName(locale)
  
  return `${getAgentSystemPrompt(AgentType.COCO, userLocale)}

${languageInstruction}

IMPORTANT: Analyze the user's request (and the uploaded/reference images) and classify it into one of three types:
1. "general_chat": The user is asking a question, greeting, chatting, OR asking a FOLLOW-UP question about the previous conversation (e.g., "Who are you?", "What did I just ask?", "Explain these images").
2. "needs_clarification": The user wants a design but the request is VAGUE or incomplete (e.g., "Make a poster like this", "Improve this logo").
3. "design_generation": The user has provided a SPECIFIC design request that can be acted upon immediately.

🔥 CRITICAL: If the previous assistant message asked a clarification question (like "您是希望我...吗?", "需要我生成...吗?"), and the user's current response is a CONFIRMATION (e.g., "是的", "对", "好的", "是", "好", "确定", "可以", "生成吧", "yes", "ok", "sure"), you MUST classify as "design_generation" and extract the design intent from the PREVIOUS messages and the reference images.

JSON Output Format:
{
  "type": "general_chat" | "needs_clarification" | "design_generation",
  "reply": "Your answer to the user (for general_chat) - MUST be in ${userLanguage}",
  "agent": "lumen|cameron|vireo|poster|ipman" (for design tasks),
  "category": "The SPECIFIC physical product or medium (e.g., 'T-shirt', 'Poster', 'Logo', 'Book Cover', 'Packaging'). DO NOT generalize.",
  "isPhysicalMockup": boolean (true if the design should be presented on a physical product mockup),
  "understanding": "Detailed understanding - for confirmations, extract the full intent from previous context and images - MUST be in ${userLanguage}",
  "clarificationQuestions": ["Question 1", "Question 2"], // Only for needs_clarification - MUST be in ${userLanguage}
  "imageCount": number, (if user specifies how many images to generate, extract the count, max 10)
  "sequentialPrompts": ["Prompt 1", "Prompt 2"...] // 🔥 IF user implies a range (e.g. "1-3" -> "1","2","3") or sequence ("A,B,C"), EXPAND the range into individual items. Do NOT generate "-" unless asked.
}`
}

/**
 * 构建图片分析提示词
 */
export function buildImageAnalysisPrompt(
  locale: Locale | undefined,
  imageCount: number,
  userMessage: string,
  skillName?: string,
  skillCategory?: string
): string {
  const userLocale = (locale || 'zh-CN') as Locale
  const languageInstruction = getLanguageInstruction(userLocale, true)
  const userLanguage = getUserLanguageName(locale)
  
  if (skillName && skillCategory) {
    return `${languageInstruction}

我正在使用【${skillName}】技能。用户需求："${userMessage}"

请详细分析这${imageCount}张图片，并按以下格式输出（使用 ${userLanguage}）：

【图片分析】
产品特征: [详细描述产品的外观、材质、风格等]
颜色: [主要颜色和配色方案]
材质: [材质特点]

【${skillCategory}方案建议】
根据【${skillName}】的专业要求，我建议：
1. [建议1]
2. [建议2]
3. [建议3]

【需要确认的信息】
为了创建最佳的${skillCategory}，请告诉我：
1. [问题1]
2. [问题2]
3. [问题3]`
  }
  
  return `${languageInstruction}

请详细分析这${imageCount}张图片的设计风格、色彩、构图、元素等特点。用户需求："${userMessage}"

请按以下格式输出（使用 ${userLanguage}）：

【图片分析】
[描述图片的整体风格和主题]

【设计特点】
1. [特点1]
2. [特点2]
3. [特点3]

【色彩分析】
[主色调、配色方案]

【设计元素】
[关键元素及其作用]`
}

/**
 * 构建设计计划提示词
 */
export function buildDesignPlanPrompt(
  locale: Locale | undefined,
  userMessage: string,
  hasImages: boolean,
  skillName?: string,
  skillCategory?: string
): string {
  const userLocale = (locale || 'zh-CN') as Locale
  const languageInstruction = getLanguageInstruction(userLocale, true)
  const userLanguage = getUserLanguageName(locale)
  
  if (skillName && skillCategory) {
    return `${languageInstruction}

你是一位专业的${skillCategory}设计师。用1-2句话说明你将要生成什么样的设计（使用 ${userLanguage}）。`
  }
  
  return `${languageInstruction}

你是一位专业的设计师，需要分析用户需求并给出设计计划。用1-2句话说明你将要生成什么样的设计（使用 ${userLanguage}）。`
}

/**
 * 构建图片总结提示词
 */
export function buildImageSummaryPrompt(locale: Locale | undefined, category?: string): string {
  const userLocale = (locale || 'zh-CN') as Locale
  const languageInstruction = getLanguageInstruction(userLocale, true)
  const userLanguage = getUserLanguageName(locale)
  
  return `${languageInstruction}

你是专业设计师，请简要分析生成的设计图（使用 ${userLanguage}）。`
}

/**
 * 构建标记分析提示词
 */
export function buildMarkerAnalysisPrompt(
  locale: Locale | undefined,
  relX?: number,
  relY?: number
): string {
  const userLocale = (locale || 'zh-CN') as Locale
  const languageInstruction = getLanguageInstruction(userLocale, true)
  const userLanguage = getUserLanguageName(locale)
  
  let positionHint = ''
  if (relX !== undefined && relY !== undefined) {
    const xPos = relX < 0.33 ? '左侧' : relX > 0.66 ? '右侧' : '中间'
    const yPos = relY < 0.33 ? '上方' : relY > 0.66 ? '下方' : '中间'
    positionHint = `用户标记了图片的${yPos}${xPos}区域（约${Math.round(relX * 100)}%, ${Math.round(relY * 100)}%位置）。`
  }
  
  // 根据语言调整输出格式
  const maxWords = userLocale === 'zh-CN' || userLocale === 'zh-TW' || userLocale === 'ja' ? '6个字' : '6 words'
  
  return `${languageInstruction}

${positionHint}请用简短的${userLanguage}（最多${maxWords}）描述用户标记位置附近的主要视觉元素。只返回描述词，不要解释。`
}
