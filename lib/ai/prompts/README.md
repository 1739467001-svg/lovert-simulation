# AI 提示词国际化系统

## 概述

这个系统将所有 AI 提示词从代码中分离出来，放入配置文件中，支持多语言国际化。

## 目录结构

```
lib/ai/prompts/
├── types.ts           # 类型定义
├── index.ts           # 主入口和工具函数
├── helpers.ts         # 辅助函数（用于 API 路由）
├── zh-CN.ts          # 简体中文提示词
├── en.ts             # 英文提示词
├── ja.ts             # 日语提示词
└── README.md         # 本文档
```

## 核心功能

### 1. 语言指令国际化

**问题**：之前所有语言指令都硬编码在代码中，难以维护。

**解决方案**：
```typescript
import { buildLanguageInstruction } from '@/lib/ai/prompts/helpers'

// 获取语言指令
const languageInstruction = buildLanguageInstruction('ja', true)
// 输出：严格要求：你的所有输出必须100%使用日语...
```

### 2. Agent 提示词国际化

**问题**：Agent 的 system prompt 都是中文，无法根据用户语言调整。

**解决方案**：
```typescript
import { getAgentSystemPrompt } from '@/lib/ai/prompts'

// 获取日语版本的 Coco Agent 提示词
const prompt = getAgentSystemPrompt(AgentType.COCO, 'ja')
```

### 3. 通用提示词模板

**问题**：意图分析、图片分析等提示词散落在代码各处。

**解决方案**：
```typescript
import { 
  buildIntentAnalysisPrompt,
  buildImageAnalysisPrompt,
  buildDesignPlanPrompt 
} from '@/lib/ai/prompts/helpers'

// 构建意图分析提示词
const intentPrompt = buildIntentAnalysisPrompt('ja')

// 构建图片分析提示词
const imagePrompt = buildImageAnalysisPrompt('ja', 3, '用户消息', '技能名称', '技能类别')
```

## 使用方法

### 在 API 路由中使用

```typescript
import { 
  buildLanguageInstruction,
  buildIntentAnalysisPrompt,
  getUserLanguageName
} from '@/lib/ai/prompts/helpers'
import { Locale } from '@/lib/i18n/config'

export async function POST(request: NextRequest) {
  const { locale } = await request.json()
  
  // 1. 获取语言指令
  const languageInstruction = buildLanguageInstruction(locale as Locale, true)
  
  // 2. 获取用户语言名称
  const userLanguage = getUserLanguageName(locale as Locale)
  
  // 3. 构建意图分析提示词
  const intentPrompt = buildIntentAnalysisPrompt(locale as Locale)
  
  // 4. 调用 AI API
  const response = await fetch('...', {
    body: JSON.stringify({
      messages: [
        { role: 'system', content: intentPrompt },
        { role: 'user', content: userMessage }
      ]
    })
  })
}
```

### 在组件中使用

```typescript
import { getAgentConfig } from '@/lib/ai/prompts'
import { useLocale } from '@/lib/i18n/context'

function AgentInfo() {
  const locale = useLocale()
  const agentConfig = getAgentConfig(AgentType.COCO, locale)
  
  return (
    <div>
      <h2>{agentConfig.name}</h2>
      <p>{agentConfig.description}</p>
    </div>
  )
}
```

## 添加新语言

### 步骤 1：创建语言配置文件

创建 `lib/ai/prompts/[locale].ts`：

```typescript
import { AgentType } from '@/lib/agent/personas-v3'
import { AIPromptsConfig } from './types'

export const dePrompts: AIPromptsConfig = {
  languageInstructions: {
    'de': {
      languageName: 'Deutsch (German)',
      instruction: 'WICHTIG: Sie müssen auf Deutsch antworten...',
      strictMode: 'STRENGE ANFORDERUNG: 100% Ihrer Ausgabe muss auf Deutsch sein...'
    },
    // ... 其他语言的指令
  },
  
  agents: {
    [AgentType.COCO]: {
      id: AgentType.COCO,
      name: 'Coco',
      role: 'Lumen Design Studio Empfangsdame',
      description: 'Verstehen Sie die Bedürfnisse der Benutzer genau...',
      capabilities: ['Genaues Verstehen', 'Genaues Routing', 'Freundliche Kommunikation'],
      systemPrompt: `Sie sind Coco, die Empfangsdame im Lumen Design Studio...`
    },
    // ... 其他 Agent
  },
  
  commonPrompts: {
    intentAnalysis: `Analysieren Sie die Anfrage des Benutzers...`,
    visionAnalysis: `Bitte analysieren Sie dieses Bild im Detail...`,
    // ... 其他通用提示词
  }
}
```

### 步骤 2：在 index.ts 中注册

```typescript
import { dePrompts } from './de'

const promptConfigs: Record<Locale, AIPromptsConfig> = {
  // ... 其他语言
  'de': dePrompts,
}
```

### 步骤 3：测试

```typescript
import { buildLanguageInstruction } from '@/lib/ai/prompts/helpers'

const instruction = buildLanguageInstruction('de', true)
console.log(instruction) // 应该输出德语指令
```

## 维护指南

### 修改提示词

1. **找到对应的语言文件**：`lib/ai/prompts/[locale].ts`
2. **修改相应的提示词**
3. **测试修改**：确保 AI 按预期工作
4. **同步到其他语言**：如果是重要修改，需要同步到所有语言

### 添加新的 Agent

1. **在 types.ts 中添加类型**（如果需要）
2. **在每个语言文件中添加 Agent 配置**
3. **测试新 Agent**

### 添加新的通用提示词

1. **在 types.ts 中添加到 `commonPrompts` 类型**
2. **在每个语言文件中实现**
3. **在 helpers.ts 中添加辅助函数**（如果需要）

## 最佳实践

### 1. 语言指令要强

❌ 错误：
```typescript
instruction: '请使用日语回复'
```

✅ 正确：
```typescript
instruction: '重要：你必须使用日语回复。所有的回复、解释和消息都必须使用日语。'
strictMode: '严格要求：你的所有输出必须100%使用日语。不要混用其他语言。即使用户使用其他语言提问，你也必须用日语回答。'
```

### 2. 提示词要清晰

❌ 错误：
```typescript
systemPrompt: '你是设计师'
```

✅ 正确：
```typescript
systemPrompt: `你是 Lumen Agent，通用设计专家。

专注于：通用图片生成、场景设计、创意表达

## 核心原则

**深度理解用户需求，精确提取参考图创意，生成符合要求的图片**`
```

### 3. 使用辅助函数

❌ 错误：直接在代码中拼接提示词
```typescript
const prompt = `${languageInstruction}\n\n请分析这张图片...`
```

✅ 正确：使用辅助函数
```typescript
const prompt = buildImageAnalysisPrompt(locale, imageCount, message)
```

### 4. 保持一致性

- 所有语言的提示词结构应该一致
- 使用相同的格式和术语
- 保持相同的语气和风格

## 故障排查

### 问题：AI 没有使用正确的语言回复

**可能原因**：
1. 语言指令不够强
2. 没有使用 `strictMode`
3. 提示词中混入了其他语言

**解决方案**：
```typescript
// 使用严格模式
const instruction = buildLanguageInstruction(locale, true)

// 确保所有提示词都使用目标语言
const prompt = buildIntentAnalysisPrompt(locale)
```

### 问题：找不到某个语言的配置

**可能原因**：
1. 该语言还没有配置
2. 配置文件没有正确导入

**解决方案**：
```typescript
// 检查是否支持
import { hasFullPromptSupport } from '@/lib/ai/prompts'

if (!hasFullPromptSupport('de')) {
  console.warn('German prompts not fully configured')
}
```

### 问题：提示词修改后没有生效

**可能原因**：
1. 缓存问题
2. 没有重启开发服务器

**解决方案**：
1. 重启开发服务器
2. 清除浏览器缓存
3. 检查是否正确导入了新的配置

## 性能考虑

### 配置加载

所有配置在启动时加载，不会影响运行时性能。

### 内存使用

每个语言的配置大约占用 50-100KB 内存，10 个语言总共约 1MB，可以接受。

### 优化建议

如果需要支持更多语言（>20），可以考虑：
1. 按需加载语言配置
2. 使用数据库存储提示词
3. 实现提示词缓存机制

## 未来改进

### 短期（1-2 周）

- [ ] 添加所有语言的完整配置（目前只有中文、英文、日语）
- [ ] 添加提示词版本控制
- [ ] 实现提示词 A/B 测试

### 中期（1-2 月）

- [ ] 提示词可视化编辑器
- [ ] 提示词效果分析工具
- [ ] 自动翻译辅助工具

### 长期（3-6 月）

- [ ] 基于数据库的提示词管理系统
- [ ] 提示词性能监控
- [ ] AI 辅助的提示词优化

## 相关文档

- [国际化系统文档](../i18n/README.md)
- [Agent 系统文档](../agent/README.md)
- [API 路由文档](../../app/api/README.md)

## 贡献指南

如果你想为这个系统做贡献：

1. 阅读本文档
2. 了解现有的提示词结构
3. 遵循最佳实践
4. 提交 PR 前测试所有修改
5. 更新相关文档

## 联系方式

如有问题，请联系：
- 技术负责人：[你的名字]
- 邮箱：[你的邮箱]
- Slack：#ai-prompts
