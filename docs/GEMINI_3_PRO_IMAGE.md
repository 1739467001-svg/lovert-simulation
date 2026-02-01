# Gemini 3 Pro Image (Nano Banana Pro) 使用指南

## 概述

Gemini 3 Pro Image（也称为 Nano Banana Pro）是 Google 最新、最强大的图像生成模型，具有以下特性：

- **最高质量**：支持 1K、2K、4K 分辨率
- **文本渲染**：生成清晰、可读的文本和图表
- **实时数据**：通过 Google Search grounding 基于实时信息生成图像
- **对话式编辑**：支持多轮对话修改图像
- **先进推理**：基于 Gemini 3 的推理能力理解复杂提示

## 模型信息

| 属性 | 值 |
|------|-----|
| 模型 ID | `gemini-3-pro-image-preview` |
| 上下文窗口 | 65k 输入 / 32k 输出 |
| 知识截点 | 2025 年 1 月 |
| 定价 | $2 (文本输入) / $0.134 (图像输出)* |

*图像价格因分辨率而异

## API 使用方式

### 基础图像生成

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H 'Content-Type: application/json' \
  -X POST \
  -d '{
    "contents": [{
      "parts": [{"text": "Generate a professional poster with text AI Conference 2025"}]
    }],
    "generationConfig": {
      "imageConfig": {
        "aspectRatio": "16:9",
        "imageSize": "4K"
      }
    }
  }'
```

### 使用 Google Search Grounding（实时数据）

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H 'Content-Type: application/json' \
  -X POST \
  -d '{
    "contents": [{
      "parts": [{"text": "Generate a visualization of the current weather in Tokyo."}]
    }],
    "tools": [{"googleSearch": {}}],
    "generationConfig": {
      "imageConfig": {
        "aspectRatio": "16:9",
        "imageSize": "4K"
      }
    }
  }'
```

## 配置参数

### imageConfig

| 参数 | 类型 | 可选值 | 说明 |
|------|------|--------|------|
| `aspectRatio` | string | `1:1`, `16:9`, `4:3`, `3:4`, `9:16` | 图像宽高比 |
| `imageSize` | string | `1K`, `2K`, `4K` | 图像分辨率 |

### tools

| 工具 | 说明 | 计费 |
|------|------|------|
| `googleSearch` | 使用 Google 搜索获取实时数据 | 2026年1月5日开始计费 |

## Thought Signatures（对话式编辑）

Gemini 3 Pro Image 支持对话式编辑，通过 Thought Signatures 保持上下文：

### 第一轮：生成图像

```json
{
  "contents": [{
    "parts": [{"text": "Generate a cyberpunk city at night"}]
  }]
}
```

**响应包含 thoughtSignature：**

```json
{
  "candidates": [{
    "content": {
      "parts": [
        {
          "text": "I will generate a cyberpunk city...",
          "thoughtSignature": "<Signature_A>"
        },
        {
          "inlineData": { "data": "..." },
          "thoughtSignature": "<Signature_B>"
        }
      ]
    }
  }]
}
```

### 第二轮：编辑图像

**必须返回所有 thoughtSignature：**

```json
{
  "contents": [
    {
      "role": "user",
      "parts": [{"text": "Generate a cyberpunk city at night"}]
    },
    {
      "role": "model",
      "parts": [
        {"text": "...", "thoughtSignature": "<Signature_A>"},
        {"inlineData": "...", "thoughtSignature": "<Signature_B>"}
      ]
    },
    {
      "role": "user",
      "parts": [{"text": "Make it daytime"}]
    }
  ]
}
```

## 在项目中的使用

### TypeScript/JavaScript

```typescript
import { GoogleGeminiProvider } from '@/lib/models/google-gemini'

const provider = new GoogleGeminiProvider()

// 基础生成
const result = await provider.generate(
  "Generate a professional poster with text 'AI Conference 2025'",
  {
    quality: 'ultra',  // 对应 4K
    aspectRatio: '16:9'
  }
)

console.log(result.imageBase64) // data:image/png;base64,...
console.log(result.metadata?.thoughtSignature) // 用于后续编辑
```

### 启用 Google Search Grounding

```typescript
const result = await provider.generate(
  "Generate a visualization of the current weather in Tokyo",
  {
    quality: 'hd',  // 对应 2K
    aspectRatio: '16:9',
    style: 'grounded'  // 自动启用 Google Search
  }
)
```

## 最佳实践

### 1. 提示词设计

- ✅ **简洁明确**：Gemini 3 响应直接、清晰的指令
- ✅ **具体描述**：包含风格、颜色、元素等细节
- ❌ **避免冗长**：不要使用过于复杂的提示工程技术

**好的提示词：**
```
Generate a professional poster with text "AI Conference 2025", 
modern design, blue and white color scheme, tech elements
```

**不好的提示词：**
```
I want you to think step by step and carefully consider all aspects 
of design theory and color psychology to create a poster that...
```

### 2. 分辨率选择

| 用途 | 推荐分辨率 | 说明 |
|------|-----------|------|
| 社交媒体 | 1K | 快速生成，适合预览 |
| 网页展示 | 2K | 平衡质量和速度 |
| 打印/专业 | 4K | 最高质量，适合印刷 |

### 3. 宽高比选择

| 宽高比 | 适用场景 |
|--------|---------|
| `1:1` | 社交媒体头像、Instagram |
| `16:9` | 横向海报、网页 Banner |
| `9:16` | 手机竖屏、Stories |
| `4:3` | 传统显示器 |
| `3:4` | 竖向海报 |

### 4. 费用优化

- 使用 1K/2K 分辨率进行测试和预览
- 只在最终输出时使用 4K
- Google Search grounding 会增加费用（2026年1月5日起）
- 考虑使用上下文缓存减少重复请求费用

## 常见问题

### Q: 如何生成包含文字的图像？

A: 直接在提示词中说明文字内容：

```typescript
await provider.generate(
  'Generate a poster with large text "SALE 50% OFF" in bold red letters',
  { quality: 'ultra' }
)
```

### Q: 如何使用实时数据？

A: 在提示词中包含 "current"、"latest"、"weather" 等关键词，系统会自动启用 Google Search：

```typescript
await provider.generate(
  'Generate an infographic of the current stock market trends',
  { style: 'grounded' }
)
```

### Q: 如何进行对话式编辑？

A: 保存第一次生成的 `thoughtSignature`，在后续请求中返回：

```typescript
// 第一次生成
const result1 = await provider.generate('Generate a sunset landscape')
const signature = result1.metadata?.thoughtSignature

// 第二次编辑（需要实现支持历史记录的方法）
// 目前的实现不支持，需要扩展 API
```

### Q: 为什么生成失败？

常见原因：
1. API Key 未配置或无效
2. 模型在你的地区不可用
3. 配额已用完
4. 提示词违反内容政策

检查日志输出获取详细错误信息。

## 限制和注意事项

1. **预览版本**：模型目前为预览版，API 可能会变化
2. **地区限制**：某些地区可能无法使用
3. **内容政策**：遵守 Google 的内容政策
4. **费用**：注意监控 API 使用量和费用
5. **温度参数**：建议保持默认值 1.0，不要修改

## 参考资源

- [Gemini 3 官方文档](https://ai.google.dev/gemini-api/docs/gemini-3)
- [图像生成指南](https://ai.google.dev/gemini-api/docs/image-generation)
- [定价页面](https://ai.google.dev/gemini-api/docs/pricing)
- [Google AI Studio](https://aistudio.google.com?model=gemini-3-pro-image-preview)

## 更新日志

- **2025-02-01**: 更新为 Gemini 3 Pro Image (gemini-3-pro-image-preview)
- 支持 4K 分辨率
- 添加 Google Search grounding
- 添加 Thought Signatures 支持

