# AI 提供商配置说明

## 概述

系统已升级为多 AI 提供商架构，优先级如下：

1. **Gemini (via Newcoin)** - 优先使用
2. **Volcengine (火山引擎)** - 备用
3. **Alibaba Cloud (阿里云)** - 最后备用

系统会自动按优先级尝试，如果某个提供商失败会自动切换到下一个。

## 环境变量配置

### 1. Gemini (推荐 - 优先使用)

```env
NEWCOIN_API_KEY=your_newcoin_api_key_here
NEWCOIN_API_URL=https://api.newcoin.tech
NEWCOIN_TEXT_MODEL=gemini-1.5-flash
NEWCOIN_VISION_MODEL=gemini-1.5-flash
```

### 2. Volcengine 火山引擎 (备用)

```env
ARK_API_KEY=your_volcengine_ark_api_key_here
VOLCENGINE_API_URL=https://ark.cn-beijing.volces.com/api/v3
VOLCENGINE_TEXT_MODEL=doubao-pro-32k
VOLCENGINE_VISION_MODEL=doubao-vision-pro-32k
VOLCENGINE_MODEL_IMAGE=doubao-seedream-4-5-251128
VOLCENGINE_MODEL_VIDEO=doubao-seedance-1-0-pro-250528
VOLCENGINE_MODEL_3D=doubao-seed3d-1-0-250928
```

### 3. Alibaba Cloud 阿里云 (最后备用)

```env
ALIBABA_CLOUD_ACCESS_KEY_ID=your_alibaba_access_key_id_here
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_alibaba_access_key_secret_here
DASHSCOPE_API_URL=https://dashscope.aliyuncs.com
ALIBABA_TEXT_MODEL=qwen-turbo
ALIBABA_MODEL_VISION=qwen-vl-max
ALIBABA_MODEL_IMAGE_WANX=wanx-v1
ALIBABA_MODEL_IMAGE_QWEN=qwen-image-max
```

## 使用的 AI 服务

### 文本生成 (Text AI)
- **用途**: 意图分析、对话理解
- **文件**: `lib/ai/text-provider.ts`
- **API**: `/api/analyze`

### 视觉分析 (Vision AI)
- **用途**: 图片分析、设计风格识别
- **文件**: `lib/ai/vision-provider.ts`
- **API**: `/api/chat/stream`

### 图像生成 (Image Generation)
- **用途**: AI 绘图、设计生成
- **文件**: `lib/models/router.ts`
- **API**: `/api/generate`

## 快速开始

1. 复制 `.env.local.example` 到 `.env.local`
2. 至少配置一个 AI 提供商的密钥
3. 推荐配置 Gemini 和 Volcengine 以获得最佳体验
4. 重启开发服务器

```bash
npm run dev
```

## 测试 AI 提供商

系统启动后，在控制台会看到类似日志：

```
[TextAIProvider] Trying Gemini...
[TextAIProvider] Using Gemini (Newcoin) - gemini-1.5-flash
```

或者如果 Gemini 不可用：

```
[TextAIProvider] Gemini failed: API key not configured
[TextAIProvider] Trying Volcengine Doubao...
[TextAIProvider] Using Volcengine Doubao - doubao-pro-32k
```

## 故障排除

### 问题：所有 AI 提供商都失败

**解决方案**：
1. 检查至少配置了一个提供商的 API 密钥
2. 检查 API 密钥是否有效
3. 检查网络连接

### 问题：Gemini 不可用

**解决方案**：
- 系统会自动切换到 Volcengine 或 Alibaba
- 检查 `NEWCOIN_API_KEY` 是否正确配置

### 问题：想强制使用某个提供商

**解决方案**：
- 只配置该提供商的 API 密钥
- 或者修改 `lib/ai/text-provider.ts` 中的优先级顺序

## 性能对比

| 提供商 | 响应速度 | 准确度 | 成本 | 推荐度 |
|--------|---------|--------|------|--------|
| Gemini | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | 💰💰 | ⭐⭐⭐⭐⭐ |
| Volcengine | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | 💰💰💰 | ⭐⭐⭐⭐ |
| Alibaba | ⭐⭐⭐ | ⭐⭐⭐ | 💰 | ⭐⭐⭐ |

## 更新日志

### 2025-01-29
- ✅ 实现多 AI 提供商架构
- ✅ 优先使用 Gemini
- ✅ 备用 Volcengine
- ✅ 保留 Alibaba 作为最后备用
- ✅ 自动故障转移
- ✅ 统一的 API 接口

