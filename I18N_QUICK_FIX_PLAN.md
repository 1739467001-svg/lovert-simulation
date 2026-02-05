# 国际化修复方案 - 最小可行版本

## 问题分析

根据用户截图，以下硬编码文本需要立即修复：

### 1. 模型描述（红框1）
- "高质量超级慢生成，支持4K精细画质 - 在问 AI"

### 2. 欢迎消息（红框2）  
- "Hi，我是你的AI设计师 让我们开始今天的创作吧！"

### 3. AI回复相关（红框3）
- "正在分析您的请求..."
- "回复"
- "时长 ID"

## 快速修复方案

### 方案A：使用现有翻译键（推荐）

检查发现 `sidebar.welcome` 已经存在翻译，但组件可能没有使用。

### 方案B：临时硬编码多语言映射

在组件内部创建简单的语言映射，避免修改大型 translations.ts 文件。

```typescript
// 在组件内部
const TEXTS = {
  'zh-CN': {
    analyzing: '正在分析您的请求...',
    reply: '回复',
    duration: '时长',
    conversationId: '对话 ID',
  },
  'en': {
    analyzing: 'Analyzing your request...',
    reply: 'Reply',
    duration: 'Duration',
    conversationId: 'Conversation ID',
  },
  // ... 其他语言
}
```

## 建议

考虑到：
1. translations.ts 文件已经2000+行
2. 需要添加50+键 × 10语言 = 500+翻译
3. 用户需要快速看到效果

**建议采用方案B**：在各个组件内部添加临时的语言映射，这样：
- 修改范围小，风险低
- 可以快速验证效果
- 后续可以逐步迁移到 translations.ts

## 需要修改的文件

1. `components/agent/model-preference-panel.tsx` - 模型描述
2. `components/editor/right-sidebar.tsx` - 欢迎消息（可能已经使用翻译）
3. `components/agent/message-bubble.tsx` - 消息相关文本

## 下一步

是否采用方案B进行快速修复？
