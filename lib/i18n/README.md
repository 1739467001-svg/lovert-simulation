# 多语言国际化系统 (i18n)

## 概述

Lovart 现在支持 10 种语言的完整国际化功能：

- 🇨🇳 简体中文 (zh-CN) - 默认
- 🇹🇼 繁體中文 (zh-TW)
- 🇬🇧 English (en)
- 🇩🇪 Deutsch (de)
- 🇷🇺 Русский (ru)
- 🇫🇷 Français (fr)
- 🇰🇷 한국어 (ko)
- 🇵🇹 Português (pt)
- 🇯🇵 日本語 (ja)
- 🇮🇹 Italiano (it)

## 功能特性

✅ 语言选择器下拉菜单（设计图样式）
✅ 本地存储保存用户语言偏好
✅ 全局状态管理
✅ 类型安全的翻译键
✅ 首页完整多语言支持
✅ 动态日期格式化

## 文件结构

```
lib/i18n/
├── config.ts          # 语言配置和语言名称
├── translations.ts    # 所有语言的翻译内容
├── context.tsx        # React Context 和 Provider
└── index.ts          # 导出文件
```

## 使用方法

### 1. 在组件中使用翻译

```tsx
import { useI18n } from '@/lib/i18n'

function MyComponent() {
  const { t, locale, setLocale } = useI18n()
  
  return (
    <div>
      <h1>{t('home.title')}</h1>
      <p>{t('home.subtitle')}</p>
    </div>
  )
}
```

### 2. 添加新的翻译键

在 `lib/i18n/translations.ts` 中：

1. 在 `Translations` 类型中添加新键：
```typescript
export type Translations = {
  // ... 现有键
  'myNewKey': string
}
```

2. 为所有语言添加翻译：
```typescript
export const translations: Record<Locale, Translations> = {
  'zh-CN': {
    // ... 现有翻译
    'myNewKey': '我的新键',
  },
  'en': {
    // ... 现有翻译
    'myNewKey': 'My New Key',
  },
  // ... 其他语言
}
```

### 3. 语言选择器组件

已经创建了 `LanguageSelector` 组件，可以直接使用：

```tsx
import { LanguageSelector } from '@/components/ui/language-selector'

function Header() {
  return (
    <header>
      <LanguageSelector />
    </header>
  )
}
```

## 已翻译的内容

### 首页 (Home Page)
- ✅ 页面标题和副标题
- ✅ 输入框占位符
- ✅ 工具提示（添加图片、灵感、极速模式、联网搜索、模型选择）
- ✅ 分类标签（设计、品牌、插画、电商、视频）
- ✅ 侧边栏图标标签（首页、项目、个人、信息）
- ✅ 最近项目区域
- ✅ 灵感发现区域
- ✅ 模型选择面板

### 头部 (Header)
- ✅ 语言选择器
- ✅ 通知按钮
- ✅ 升级按钮

### 通用 (Common)
- ✅ 更新时间
- ✅ 创建时间
- ✅ 加载中
- ✅ 取消/确认/保存/删除

## 扩展到其他页面

要在其他页面添加多语言支持：

1. 导入 `useI18n` hook
2. 使用 `t()` 函数替换硬编码文本
3. 在 `translations.ts` 中添加相应的翻译键

示例：
```tsx
// 在 canvas 页面
import { useI18n } from '@/lib/i18n'

function CanvasPage() {
  const { t } = useI18n()
  
  return (
    <div>
      <button>{t('canvas.save')}</button>
      <button>{t('canvas.export')}</button>
    </div>
  )
}
```

## 技术细节

- **状态管理**: React Context API
- **持久化**: localStorage
- **类型安全**: TypeScript 完整类型支持
- **性能**: 轻量级，无额外依赖
- **默认语言**: 简体中文 (zh-CN)

## 注意事项

1. 所有翻译键必须在所有语言中都存在
2. 使用 TypeScript 会在编译时检查缺失的翻译
3. 语言偏好保存在浏览器的 localStorage 中
4. 切换语言会立即更新整个应用

## 未来改进

- [ ] 添加更多页面的翻译
- [ ] 支持 RTL（从右到左）语言
- [ ] 添加语言自动检测
- [ ] 支持复数形式
- [ ] 支持日期/时间格式化
- [ ] 支持数字格式化
