# 剩余的国际化任务

## 问题总结

根据用户截图，发现以下硬编码文本尚未国际化：

### 1. 模型描述（model-preference-panel.tsx）
```typescript
// 当前硬编码的中文描述：
{ id: 'zaiwen-nano-banana', name: 'Nano Banana Pro 4K', description: '最高质量图像生成，支持4K精细画质 - 在问 AI', speed: '30s', category: 'image' },
{ id: 'zaiwen-seedream', name: 'Seedream 4.0 Pro', description: 'Seedream 4.0 最新版 - 电影级视觉效果 - 在问 AI', speed: '20s', category: 'image' },
// ... 等等
```

### 2. 消息气泡（message-bubble.tsx）
```typescript
// 硬编码的中文：
<span>重试</span>
<span>已复制</span>
<span>复制</span>
title="重新发送"
title="复制内容"
title="下载图片"
<span>下载视频</span>
<span>下载模型</span>
<span className="text-[10px] text-gray-400">对话 ID:</span>
<button title="复制对话 ID">复制</button>
```

### 3. 生成状态文本（message-bubble.tsx）
```typescript
// 硬编码的中文：
const title = isVideo ? '视频生成中' : is3D ? '3D模型生成中' : '设计图生成中'
const subtitle = isVideo ? `使用 ${step.modelName || '视频模型'} 生成视频...` : ...
```

### 4. 后端 API 提示文本（app/api/chat/stream/route.ts）
```typescript
// 硬编码的中文：
'正在分析您的请求...'
'意图识别...'
'回复'
// ... 等等
```

## 需要添加的翻译键

### translations.ts 需要添加：

```typescript
// Model Descriptions
'model.nanoBananaDesc': string
'model.seedreamDesc': string
'model.fluxDesc': string
'model.qwenImageMaxDesc': string
'model.doubaoSeedreamDesc': string
// ... 所有模型描述

// Message Bubble Actions
'message.resend': string
'message.copied': string
'message.copy': string
'message.download': string
'message.downloadVideo': string
'message.downloadModel': string
'message.conversationId': string
'message.copyId': string

// Generation Status
'generation.imageGenerating': string
'generation.videoGenerating': string
'generation.3dGenerating': string
'generation.usingModel': string
'generation.generatingVideo': string
'generation.generating3d': string

// API Messages (需要在后端使用)
'api.analyzingRequest': string
'api.intentRecognition': string
'api.reply': string
```

## 修复步骤

由于文件太大（2013+ 行），建议分步骤进行：

### 步骤 1：添加缺失的翻译键到 translations.ts
- 添加约 50+ 个新的翻译键
- 为所有 10 种语言提供翻译

### 步骤 2：更新 model-preference-panel.tsx
- 使用 useI18n hook
- 将所有硬编码的模型描述替换为 t('model.xxx')

### 步骤 3：更新 message-bubble.tsx
- 使用 useI18n hook
- 替换所有硬编码的按钮文本和提示

### 步骤 4：更新后端 API
- 虽然后端已经添加了 languageInstruction
- 但某些固定的提示文本（如"正在分析您的请求"）仍需要根据语言动态生成

## 预计工作量

- 添加翻译键：50+ 键 × 10 语言 = 500+ 翻译
- 修改组件：3 个主要组件
- 修改 API：1 个文件
- 预计时间：2-3 小时

## 优先级

1. **高优先级**：模型描述（用户直接看到）
2. **高优先级**：消息气泡按钮（用户频繁使用）
3. **中优先级**：生成状态文本
4. **低优先级**：后端固定提示（AI 会用正确语言回复，这些只是过渡文本）

## 建议

考虑到工作量较大，建议：
1. 先完成高优先级项（模型描述和消息气泡）
2. 测试验证
3. 再完成中低优先级项

或者，如果时间紧迫，可以：
1. 只修复用户截图中标注的部分
2. 其他部分逐步完善
