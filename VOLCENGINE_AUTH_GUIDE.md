# 火山引擎视觉服务鉴权指南

## 🔐 重要说明

火山引擎的视觉服务（智能分割、OCR、画质增强、擦除等）**必须使用签名鉴权**，不支持简单的 API Key。

## 鉴权方式对比

| 服务类型 | 鉴权方式 | 环境变量 |
|---------|---------|---------|
| **ARK 平台**<br>（图像/视频/3D生成） | ✅ Bearer Token | `ARK_API_KEY` |
| **视觉服务**<br>（分割/OCR/增强/擦除） | ✅ HMAC-SHA256 签名 | `VOLCENGINE_ACCESS_KEY_ID`<br>`VOLCENGINE_SECRET_ACCESS_KEY` |

## 需要签名鉴权的功能

### 1. 移除背景 (entity_seg)
- API: `entity_seg`
- 鉴权: **签名鉴权**
- 用途: 智能分割主体，移除背景

### 2. 编辑元素 (entity_seg + OCR)
- API: `entity_seg` + `MultiLanguageOCR`
- 鉴权: **签名鉴权**
- 用途: 分解图层，识别文字

### 3. 擦除功能 (i2i_inpainting)
- API: `i2i_inpainting`
- 鉴权: **签名鉴权**
- 用途: 智能擦除物体、水印

### 4. 文字识别 (MultiLanguageOCR)
- API: `MultiLanguageOCR`
- 鉴权: **签名鉴权**
- 用途: 50+ 语言文字识别

### 5. 画质增强/放大 (lens_lqir)
- API: `lens_lqir`
- 鉴权: **签名鉴权**
- 用途: 2x/4x 超分辨率，去模糊

### 6. Mockup 生成
- API: ARK 图生图
- 鉴权: **Bearer Token** (ARK_API_KEY)
- 用途: 生成产品展示效果

### 7. 编辑文字
- API: ARK 图生图
- 鉴权: **Bearer Token** (ARK_API_KEY)
- 用途: 替换图片中的文字

## 配置步骤

### 第一步：获取密钥

#### 1. ARK API Key（用于图像生成）
```
访问：https://console.volcengine.com/ark
创建 API Key
格式：ak-xxxxxxxxxxxxx
```

#### 2. Access Key（用于视觉服务）⚠️ **必需**
```
访问：https://console.volcengine.com/iam/keymanage/
点击"新建密钥"
获取：
  - Access Key ID: AKLT***************
  - Secret Access Key: **********************
```

### 第二步：配置环境变量

在 `.env.local` 中添加：

```bash
# ARK 平台（图像生成）
ARK_API_KEY=ak-your_ark_api_key_here

# 视觉服务（签名鉴权）⚠️ 必需
VOLCENGINE_ACCESS_KEY_ID=AKLT***************
VOLCENGINE_SECRET_ACCESS_KEY=your_secret_key_here
```

### 第三步：重启服务

```bash
npm run dev
```

## 签名鉴权原理

### 签名算法：HMAC-SHA256

```
1. 构建 Canonical Request（规范化请求）
   - HTTP 方法
   - 请求路径
   - 查询参数
   - 请求头
   - 请求体哈希

2. 构建 String to Sign
   - 算法标识：HMAC-SHA256
   - 时间戳
   - Credential Scope
   - Canonical Request 哈希

3. 计算签名
   kDate = HMAC(SecretKey, Date)
   kRegion = HMAC(kDate, Region)
   kService = HMAC(kRegion, Service)
   kSigning = HMAC(kService, "request")
   signature = HMAC(kSigning, StringToSign)

4. 构建 Authorization 头
   HMAC-SHA256 Credential=AccessKeyId/Date/Region/Service/request,
   SignedHeaders=...,
   Signature=...
```

### 代码实现

已在 `lib/models/volcengine.ts` 中实现：

```typescript
// 生成签名
private generateSignature(
    method: string,
    path: string,
    query: string,
    headers: Record<string, string>,
    body: string,
    timestamp: string
): string

// 构建授权头
private buildAuthorizationHeader(
    method: string,
    path: string,
    query: string,
    headers: Record<string, string>,
    body: string,
    timestamp: string
): string
```

## 验证配置

### 正确配置的日志

```
✅ 使用签名鉴权
[VolcengineProvider] Calling entity_seg API with Signature Auth
[VolcengineProvider] Request headers: {
  'Content-Type': 'application/json',
  'Host': 'visual.volcengineapi.com',
  'X-Date': '20260129T120000Z',
  'Authorization': 'HMAC-SHA256 Credential=AKLT.../20260129/cn-north-1/cv/request, SignedHeaders=content-type;host;x-date, Signature=...'
}
```

### 错误配置的日志

```
❌ 缺少签名鉴权配置
[VolcengineProvider] Calling entity_seg API with Bearer Token
Error: Volcengine Visual API Key or Access Key not configured
```

## 常见问题

### Q1: 为什么不能使用 API Key？

**A:** 火山引擎视觉服务采用更安全的签名鉴权机制，每个请求都需要计算唯一的签名，防止重放攻击。

### Q2: 签名鉴权和 Bearer Token 有什么区别？

**A:** 
- **Bearer Token**: 简单的 API Key，直接放在 Authorization 头中
- **签名鉴权**: 使用 HMAC-SHA256 算法计算请求签名，更安全

### Q3: 如何获取 Access Key？

**A:** 访问 https://console.volcengine.com/iam/keymanage/ 创建密钥

### Q4: 签名鉴权失败怎么办？

**A:** 检查：
1. Access Key ID 和 Secret Access Key 是否正确
2. 密钥是否过期
3. 时间戳是否正确（服务器时间）
4. 请求体是否被正确编码

### Q5: 可以同时使用两种鉴权方式吗？

**A:** 可以！配置示例：
```bash
# ARK 平台使用 Bearer Token
ARK_API_KEY=ak-xxxxx

# 视觉服务使用签名鉴权
VOLCENGINE_ACCESS_KEY_ID=AKLT***
VOLCENGINE_SECRET_ACCESS_KEY=***
```

## 降级策略

如果火山引擎签名鉴权失败，系统会自动降级：

```
火山引擎（签名鉴权）
    ↓ 失败
阿里云 DashScope
    ↓ 失败
Gemini（最终备选）
```

## 安全建议

1. ✅ **不要提交密钥到 Git**
   - 将 `.env.local` 添加到 `.gitignore`
   
2. ✅ **定期轮换密钥**
   - 建议每 90 天更换一次

3. ✅ **使用环境变量**
   - 不要在代码中硬编码密钥

4. ✅ **限制密钥权限**
   - 只授予必要的 API 权限

## 参考文档

- [火山引擎签名机制](https://www.volcengine.com/docs/6791/65935)
- [视觉智能 API 文档](https://www.volcengine.com/docs/6791/97889)
- [IAM 密钥管理](https://console.volcengine.com/iam/keymanage/)

