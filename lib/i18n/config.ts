export const locales = [
  'zh-CN', // 简体中文
  'zh-TW', // 繁體中文
  'en',    // English
  'de',    // Deutsch
  'ru',    // Русский
  'fr',    // Français
  'ko',    // 한국어
  'pt',    // Português
  'ja',    // 日本語
  'it',    // Italiano
] as const

export type Locale = (typeof locales)[number]

export const localeNames: Record<Locale, string> = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  'en': 'English',
  'de': 'Deutsch',
  'ru': 'Русский',
  'fr': 'Français',
  'ko': '한국어',
  'pt': 'Português',
  'ja': '日本語',
  'it': 'Italiano',
}

export const defaultLocale: Locale = 'zh-CN'
