# 火山引擎签名鉴权实现完成 ✅

## 📋 实现概述

所有火山引擎视觉服务 API 现在都已实现**签名鉴权**（HMAC-SHA256），并保留 Bearer Token 作为降级方案。

## ✅ 已实现签名鉴权的功能

### 1. 智能分割 (entity_seg)
- **方法**: `entitySegmentation()` → `entitySegmentationWithSignature()`
- **用途**: 移除背景、分解图层
- **状态**: ✅ 已实现

### 2. 图像修复/擦除 (i2i_inpainting)
- **方法**: `inpaint()` → `inpaintWithSignature()`
- **用途**: 智能擦除物体、水印
- **状态**: ✅ 已实现

### 3. 多语种 OCR (MultiLanguageOCR)
- **方法**: `extractTextOCR()` → `extractTextOCRWithSignature()`
- **用途**: 50+ 语言文字识别
- **状态**: ✅ 已实现

### 4. 画质增强/放大 (lens_lqir)
- **方法**: `upscaleImage()` → `upscaleImageWithSignature()`
- **用途**: 2x/4x 超分辨率、去模糊
- **状态**: ✅ 已实现

## 🔄 鉴权策略

所有视觉服务 API 都采用以下策略：

```typescript
// 1. 优先使用签名鉴权
if (this.accessKeyId && this.secretAccessKey) {
    return this.xxxWithSignature(...)
}

// 2. 降级到 Bearer Token
if (this.visualApiKey) {
    console.log('Calling API with Bearer Token (fallback)')
    // ... Bearer Token 实现
}

// 3. 抛出错误
throw new Error('Volcengine Visual API Key or Access Key not configured')
```

## 🔐 签名鉴权实现细节

### 核心方法

#### 1. `generateSignature()` - 生成签名
```typescript
private generateSignature(
    method: string,      // HTTP 方法 (POST)
    path: string,        // 请求路径 (/)
    query: string,       // 查询参数
    headers: Record<string, string>,  // 请求头
    body: string,        // 请求体
    timestamp: string    // 时间戳
): string
```

**签名算法**：
1. 构建 Canonical Request（规范化请求）
2. 计算 Canonical Request 的 SHA256 哈希
3. 构建 String to Sign
4. 使用 HMAC-SHA256 计算签名

#### 2. `buildAuthorizationHeader()` - 构建授权头
```typescript
private buildAuthorizationHeader(
    method: string,
    path: string,
    query: string,
    headers: Record<string, string>,
    body: string,
    timestamp: string
): string
```

**返回格式**：
```
HMAC-SHA256 Credential=AccessKeyId/Date/Region/Service/request,
SignedHeaders=content-type;host;x-date,
Signature=...
```

### 请求头格式

所有签名鉴权请求都包含以下头：

```typescript
{
    'Content-Type': 'application/json' | 'application/x-www-form-urlencoded',
    'Host': 'visual.volcengineapi.com',
    'X-Date': '20260129T120000Z',  // ISO 8601 格式
    'Authorization': 'HMAC-SHA256 Credential=...'
}
```

## 📝 代码结构

### 每个 API 的实现模式

```typescript
// 公共方法 - 带降级策略
async apiMethod(params): Promise<Result> {
    // 优先使用签名鉴权
    if (this.accessKeyId && this.secretAccessKey) {
        return this.apiMethodWithSignature(params)
    }
    
    // 降级到 Bearer Token
    if (this.visualApiKey) {
        console.log('Using Bearer Token (fallback)')
        // ... Bearer Token 实现
    }
    
    throw new Error('Not configured')
}

// 私有方法 - 签名鉴权实现
private async apiMethodWithSignature(params): Promise<Result> {
    console.log('Calling API with Signature Auth')
    
    // 1. 准备请求数据
    const body = prepareBody(params)
    
    // 2. 生成时间戳
    const timestamp = new Date().toISOString()...
    
    // 3. 构建请求头
    const headers = {
        'Content-Type': '...',
        'Host': 'visual.volcengineapi.com',
        'X-Date': timestamp
    }
    
    // 4. 生成签名并添加到 Authorization 头
    const authorization = this.buildAuthorizationHeader(...)
    headers['Authorization'] = authorization
    
    // 5. 发送请求
    const response = await fetch(url, { method: 'POST', headers, body })
    
    // 6. 处理响应
    return parseResponse(response)
}
```

## 🔧 配置要求

### 环境变量

```bash
# 签名鉴权（推荐）
VOLCENGINE_ACCESS_KEY_ID=AKLT***************
VOLCENGINE_SECRET_ACCESS_KEY=your_secret_key_here

# Bearer Token（降级备用）
VOLCENGINE_VISUAL_API_KEY=your_api_key_here
```

### 获取密钥

1. **Access Key**（用于签名鉴权）
   - 访问：https://console.volcengine.com/iam/keymanage/
   - 点击"新建密钥"
   - 获取 Access Key ID 和 Secret Access Key

2. **API Key**（降级备用）
   - 访问：https://console.volcengine.com/
   - 根据服务获取对应的 API Key

## 📊 API 对比

| API | 请求方式 | Content-Type | 签名鉴权 | Bearer Token |
|-----|---------|--------------|---------|--------------|
| entity_seg | POST JSON | application/json | ✅ | ✅ (降级) |
| i2i_inpainting | POST JSON | application/json | ✅ | ✅ (降级) |
| MultiLanguageOCR | POST Form | application/x-www-form-urlencoded | ✅ | ✅ (降级) |
| lens_lqir | POST JSON | application/json | ✅ | ✅ (降级) |

## 🔍 日志示例

### 使用签名鉴权（推荐）

```
[VolcengineProvider] Calling entity_seg API with Signature Auth
[VolcengineProvider] Request headers: {
  'Content-Type': 'application/json',
  'Host': 'visual.volcengineapi.com',
  'X-Date': '20260129T120000Z',
  'Authorization': 'HMAC-SHA256 Credential=AKLT.../20260129/cn-north-1/cv/request, SignedHeaders=content-type;host;x-date, Signature=abc123...'
}
[VolcengineProvider] entity_seg response: { code: 10000, data: {...} }
```

### 降级到 Bearer Token

```
[VolcengineProvider] Calling entity_seg API with Bearer Token (fallback)
[VolcengineProvider] Image URL: https://...
[VolcengineProvider] entity_seg response: { code: 10000, data: {...} }
```

### 配置错误

```
Error: Volcengine Visual API Key or Access Key not configured
```

## ✅ 测试清单

- [ ] 配置 `VOLCENGINE_ACCESS_KEY_ID` 和 `VOLCENGINE_SECRET_ACCESS_KEY`
- [ ] 测试移除背景功能（entity_seg）
- [ ] 测试擦除功能（i2i_inpainting）
- [ ] 测试文字识别（MultiLanguageOCR）
- [ ] 测试画质增强（lens_lqir）
- [ ] 验证日志显示 "with Signature Auth"
- [ ] 测试降级策略（移除 Access Key，只保留 API Key）
- [ ] 验证错误处理

## 🎯 优势

### 1. 安全性
- ✅ 每个请求都有唯一签名
- ✅ 防止重放攻击
- ✅ 密钥不在网络传输

### 2. 兼容性
- ✅ 保留 Bearer Token 降级方案
- ✅ 向后兼容旧配置
- ✅ 平滑迁移

### 3. 可维护性
- ✅ 统一的签名生成逻辑
- ✅ 清晰的代码结构
- ✅ 详细的日志输出

## 📚 参考文档

- [火山引擎签名机制](https://www.volcengine.com/docs/6791/65935)
- [视觉智能 API 文档](https://www.volcengine.com/docs/6791/97889)
- [IAM 密钥管理](https://console.volcengine.com/iam/keymanage/)

## 🚀 下一步

1. ✅ 所有视觉 API 已实现签名鉴权
2. ⏭️ 测试所有功能
3. ⏭️ 更新用户文档
4. ⏭️ 部署到生产环境

---

**实现完成时间**: 2026-01-29
**实现者**: AI Assistant
**状态**: ✅ 完成

