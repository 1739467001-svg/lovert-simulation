# 火山引擎配置说明

## 已集成的功能

### ✅ 支持的功能（使用火山引擎）
1. **移除背景** - 使用火山引擎智能分割 API (entity_seg)
2. **编辑元素** - 使用火山引擎智能分割 API (entity_seg) + 多语种OCR (MultiLanguageOCR) ✨ 增强
3. **Mockup生成** - 使用火山引擎图生图功能
4. **编辑文字** - 使用火山引擎图生图功能
5. **擦除功能** - 使用火山引擎图像修复 API (i2i_inpainting) ✨ 新增
6. **文字识别** - 使用火山引擎多语种OCR API (MultiLanguageOCR) ✨ 新增
7. **画质增强/放大** - 使用火山引擎画质增强 API (lens_lqir) ✨ 新增

## 环境变量配置

在 `.env.local` 文件中添加以下配置：

```bash
# ============================================
# 火山引擎配置
# ============================================

# 火山引擎 ARK API Key（用于图像生成、视频生成、3D生成）
ARK_API_KEY=your_ark_api_key_here

# ⚠️ 火山引擎视觉服务 - 必须使用签名鉴权（AccessKey + SecretKey）
# 用于：智能分割、OCR、画质增强、擦除等视觉 API
VOLCENGINE_ACCESS_KEY_ID=your_access_key_id_here
VOLCENGINE_SECRET_ACCESS_KEY=your_secret_access_key_here

# 火山引擎 API 端点（可选，有默认值）
VOLCENGINE_API_URL=https://ark.cn-beijing.volces.com/api/v3
VOLCENGINE_VISUAL_API_URL=https://visual.volcengineapi.com

# 火山引擎模型配置（可选，有默认值）
VOLCENGINE_MODEL_IMAGE=doubao-seedream-4-5-251128
VOLCENGINE_MODEL_VIDEO=doubao-seedance-1-0-pro-250528
VOLCENGINE_MODEL_3D=doubao-seed3d-1-0-250928

# ============================================
# 阿里云配置（降级备用）
# ============================================

# 阿里云 DashScope API Key
DASHSCOPE_API_KEY=your_dashscope_api_key_here

# 阿里云 Access Key（用于 OSS 等服务）
ALIBABA_CLOUD_ACCESS_KEY_ID=your_access_key_id_here
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_access_key_secret_here

# 阿里云 API 端点（可选）
DASHSCOPE_API_URL=https://dashscope.aliyuncs.com

# 阿里云模型配置（可选）
ALIBABA_MODEL_IMAGE_QWEN=qwen-image-max
ALIBABA_MODEL_IMAGE_WANX=wanx-v1
ALIBABA_MODEL_EDIT_QWEN=qwen-image-edit-max
ALIBABA_MODEL_EDIT_WANX=wanx2.1-imageedit
ALIBABA_MODEL_BACKGROUND=wanx-background-generation-v2
ALIBABA_MODEL_OCR=qwen-vl-ocr

# ============================================
# 其他配置
# ============================================

# 应用基础 URL
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# OSS 配置（如果使用阿里云 OSS）
OSS_REGION=oss-cn-hangzhou
OSS_BUCKET=your-bucket-name
```

## 配置说明

### 必需配置

#### 火山引擎（优先使用）

**1. ARK 平台 API Key**（用于图像/视频/3D生成）
- `ARK_API_KEY`: 火山引擎 ARK 平台的 API Key
  - 用于：图像生成、视频生成、3D生成、图生图
  - 获取方式：[火山引擎 ARK 控制台](https://console.volcengine.com/ark)
  - 鉴权方式：Bearer Token

**2. 视觉服务签名鉴权**（用于智能分割、OCR、画质增强、擦除）⚠️ **必需**
- `VOLCENGINE_ACCESS_KEY_ID`: 火山引擎 Access Key ID
- `VOLCENGINE_SECRET_ACCESS_KEY`: 火山引擎 Secret Access Key
  - 用于：智能分割(entity_seg)、OCR(MultiLanguageOCR)、画质增强(lens_lqir)、图像修复(i2i_inpainting)
  - 获取方式：[火山引擎控制台 - 密钥管理](https://console.volcengine.com/iam/keymanage/)
  - 鉴权方式：**HMAC-SHA256 签名鉴权**（不支持简单 API Key）

#### 阿里云（降级备用）
- `DASHSCOPE_API_KEY`: 阿里云 DashScope 的 API Key
  - 用于：当火山引擎失败时的降级方案
  - 获取方式：[阿里云 DashScope 控制台](https://dashscope.console.aliyun.com/)

### 可选配置

- `VOLCENGINE_API_URL`: 火山引擎 ARK API 端点（默认：https://ark.cn-beijing.volces.com/api/v3）
- `VOLCENGINE_VISUAL_API_URL`: 火山引擎视觉 API 端点（默认：https://visual.volcengineapi.com）
- 各种模型名称：如果不配置，会使用默认值

## 配置检查

启动应用后，查看控制台日志：

```bash
# 成功使用火山引擎
[API /remove-bg] Using Volcengine entity_seg for background removal
[VolcengineProvider] Calling entity_seg API

# 降级到阿里云
[API /remove-bg] Volcengine failed, falling back to Alibaba: ...
[API /remove-bg] Using Alibaba qwen-image-edit-max for background removal
```

## 快速配置步骤

### 第一步：获取火山引擎密钥

#### 1. 获取 ARK API Key（用于图像生成）
1. 访问：https://console.volcengine.com/ark
2. 登录火山引擎账号
3. 创建 API Key
4. 复制 Key（格式：`ak-xxxxx`）

#### 2. 获取 Access Key（用于视觉服务）⚠️ **重要**
1. 访问：https://console.volcengine.com/iam/keymanage/
2. 点击"新建密钥"
3. 复制 **Access Key ID** 和 **Secret Access Key**
4. ⚠️ **注意**：视觉服务（智能分割、OCR、画质增强、擦除）**必须使用签名鉴权**，不能使用简单的 API Key

### 第二步：配置环境变量

1. **创建配置文件**
   ```bash
   # 如果没有 .env.local 文件，创建它
   touch .env.local
   ```

2. **填写密钥**
   打开 `.env.local`，添加以下配置：
   
   ```bash
   # 图像生成（ARK 平台）
   ARK_API_KEY=ak-your_ark_api_key_here
   
   # 视觉服务（签名鉴权）⚠️ 必需
   VOLCENGINE_ACCESS_KEY_ID=AKLT***************
   VOLCENGINE_SECRET_ACCESS_KEY=your_secret_key_here
   
   # 阿里云备用（可选）
   DASHSCOPE_API_KEY=sk-your_dashscope_key_here
   ```

### 第三步：重启服务器

```bash
npm run dev
# 或
yarn dev
```

### 第四步：验证配置

查看控制台日志，应该看到：

```
✅ 使用签名鉴权：
[VolcengineProvider] Calling entity_seg API with Signature Auth

❌ 降级到 Bearer Token（不推荐）：
[VolcengineProvider] Calling entity_seg API with Bearer Token
```

## API 调用流程

所有图像编辑功能现在都遵循以下优先级：

1. **优先使用火山引擎** - 如果配置了签名鉴权密钥且功能支持
2. **降级到阿里云** - 如果火山引擎失败或不支持
3. **最后降级到 Gemini** - 作为最终备选方案

### 鉴权方式说明

| 服务类型 | 鉴权方式 | 环境变量 |
|---------|---------|---------|
| ARK 平台（图像/视频/3D生成） | Bearer Token | `ARK_API_KEY` |
| 视觉服务（分割/OCR/增强/擦除） | **HMAC-SHA256 签名** | `VOLCENGINE_ACCESS_KEY_ID` + `VOLCENGINE_SECRET_ACCESS_KEY` |

## 智能分割 API 说明

### ⚠️ 重要：视觉服务鉴权方式

火山引擎视觉服务（包括智能分割、OCR、画质增强、擦除）**必须使用签名鉴权**，不支持简单的 API Key。

**签名鉴权流程：**
1. 构建 Canonical Request（规范化请求）
2. 计算请求签名（HMAC-SHA256）
3. 添加 Authorization 头

**代码已实现**：`lib/models/volcengine.ts` 中的 `generateSignature()` 和 `buildAuthorizationHeader()` 方法

### entity_seg（智能分割）

#### 鉴权要求
- ✅ **必须使用**：`VOLCENGINE_ACCESS_KEY_ID` + `VOLCENGINE_SECRET_ACCESS_KEY`
- ❌ **不支持**：简单的 API Key / Bearer Token

#### 请求参数
```json
{
    "image_urls": ["https://example.com/image.jpg"],
    "req_key": "entity_seg",
    "return_url": true,
    "max_entity": 20,
    "return_format": 1,
    "refine_mask": 1
}
```

#### 参数说明
- `max_entity`: 最大分割实体数量（1-20）
- `return_format`: 1 = 返回所有实体，0 = 仅返回最大实体
- `refine_mask`: 1 = 精细化 mask，0 = 标准 mask

#### 返回格式
```json
{
    "code": 10000,
    "data": {
        "entity_num": [3],
        "image_urls": [
            "https://entity1.jpg",
            "https://entity2.jpg",
            "https://entity3.jpg"
        ],
        "seg_score": [0.999, 0.998, 0.993]
    }
}
```

### i2i_inpainting（图像修复/擦除）✨ 新增

#### 鉴权要求
- ✅ **必须使用**：签名鉴权（Access Key + Secret Key）
- ❌ **不支持**：API Key

#### 请求参数
```json
{
    "req_key": "i2i_inpainting",
    "binary_data_base64": ["原图base64", "mask图base64"],
    "return_url": true,
    "steps": 30,
    "strength": 0.8,
    "seed": 0,
    "dilate_size": 15,
    "quality": "M"
}
```

#### 参数说明
- `binary_data_base64`: [原图, mask图]，mask 中白色区域（255）为待消除区域，黑色区域（0）为保留区域
- `steps`: 采样步数，默认 30，越大效果越好但耗时增加
- `strength`: 取值范围 (0.1, 1.0)，越小越接近原图，默认 0.8
- `dilate_size`: mask 膨胀半径，默认 15，确保完整覆盖要消除的物体
- `quality`: H=最高质量，M=中等质量（默认），L=最快速度

#### 返回格式
```json
{
    "code": 10000,
    "data": {
        "image_urls": ["消除后的图片url"],
        "binary_data_base64": ["消除后的图片base64"]
    }
}
```

#### 特殊错误码
- `201304`: AI生成异常（鬼脸问题），建议重试或更换图片
- `50411`: 输入图片前审核未通过
- `50511`: 输出图片后审核未通过

### MultiLanguageOCR（多语种文字识别）✨ 新增

#### 鉴权要求
- ✅ **必须使用**：签名鉴权（Access Key + Secret Key）
- ❌ **不支持**：API Key

#### 请求参数
```
POST https://visual.volcengineapi.com?Action=MultiLanguageOCR&Version=2022-08-31
Content-Type: application/x-www-form-urlencoded

image_base64=<base64编码>
mode=default
filter_thresh=80
```

#### 参数说明
- `image_base64`: 图片的 base64 编码（不含 data:image 前缀）
- `image_url`: 或使用图片 URL（二选一）
- `mode`: 识别模式
  - `default`: 默认模式（按行识别）
  - `text_block`: 文本块模式（按段落识别）
- `filter_thresh`: 置信度阈值（0-100），默认 80，低于此值的文本将被过滤
- `approximate_pixel`: 文本行高度差距阈值，默认 0

#### 返回格式
```json
{
    "code": 10000,
    "data": {
        "ocr_infos": [
            {
                "lang": "zh",
                "text": "识别的文字内容",
                "rect": [[x1,y1], [x2,y2], [x3,y3], [x4,y4]],
                "prob": 0.98
            }
        ]
    }
}
```

#### 支持的语言（50+）
| 语言 | 代码 | 语言 | 代码 | 语言 | 代码 |
|------|------|------|------|------|------|
| 中文 | zh | 英文 | en | 日文 | ja |
| 韩语 | ko | 越南语 | vi | 泰语 | th |
| 阿拉伯语 | ar | 德语 | de | 法语 | fr |
| 西班牙语 | es | 俄语 | ru | 意大利语 | it |
| 葡萄牙语 | pt | 印地语 | hi | 孟加拉语 | bn |

**完整语言列表**: 支持 50+ 种语言，包括各种欧洲语言、亚洲语言、中东语言等

#### 特殊错误码
- `50204`: 请求参数缺失或错误
- `50205`: 图片文件过大（超过 8MB）
- `50207`: 图片解码错误（格式不支持）
- `63001`: OCR 服务处理错误

### lens_lqir（画质增强/超分辨率）✨ 新增

#### 鉴权要求
- ✅ **必须使用**：签名鉴权（Access Key + Secret Key）
- ❌ **不支持**：API Key

#### 请求参数
```json
{
    "req_key": "lens_lqir",
    "binary_data_base64": ["图片base64"],
    "resolution_boundary": "720p",
    "enable_hdr": false,
    "enable_wb": false,
    "result_format": 1,
    "jpg_quality": 95,
    "return_url": true
}
```

#### 参数说明
- `req_key`: 固定值 `lens_lqir`
- `binary_data_base64` / `image_urls`: 输入图片（二选一）
- `resolution_boundary`: 分辨率边界，决定处理方式
  - 图片 < boundary: **超分辨率**（分辨率 x2）
  - 图片 >= boundary: **去模糊**（分辨率不变）
  - 可选值: `144p`, `240p`, `360p`, `480p`, `540p`, `720p`, `1080p`, `2k`
- `enable_hdr`: 是否开启 HDR 增强（默认 false）
- `enable_wb`: 是否开启白平衡（默认 false）
- `result_format`: 0=PNG, 1=JPEG（默认）
- `jpg_quality`: JPEG 质量（0-100，默认 95）
- `hdr_strength`: HDR 强度（0.0-1.0，默认 1.0）

#### 返回格式
```json
{
    "code": 10000,
    "data": {
        "image_urls": ["增强后的图片url"],
        "binary_data_base64": ["增强后的图片base64"]
    }
}
```

#### 使用策略
- **2x 放大**: 设置 `resolution_boundary: "720p"`
  - 小于 720p 的图片会超分 2x
  - 大于等于 720p 的图片会去模糊
- **4x 放大**: 调用两次 2x 放大
  - 第一次: `resolution_boundary: "360p"` → 2x
  - 第二次: 对结果再次 2x

#### 图片要求
- 格式: JPG、JPEG、PNG、BMP
- 大小: 最大 5MB
- 分辨率: width [50, 2128], height [50, 4046]

## 测试建议

1. **测试移除背景**：上传一张有明确主体的图片，点击"移除背景"
2. **测试编辑元素**：上传一张包含多个物体和文字的图片，点击"编辑元素"，查看是否识别出文字图层
3. **测试 Mockup**：选择一个设计图层，生成 Mockup 效果
4. **测试编辑文字**：上传包含文字的图片，尝试替换文字
5. **测试擦除功能** ✨：选择图层，使用画笔涂抹要消除的区域，点击擦除
6. **测试多语种识别** ✨：上传包含中文、英文、日文等多种语言的图片，查看 OCR 识别效果
7. **测试画质增强** ✨：上传低分辨率图片，点击"放大"，查看 2x/4x 增强效果

## 故障排查

### 如果火山引擎调用失败

#### 1. 检查鉴权配置
```bash
# 视觉服务必须配置签名鉴权
VOLCENGINE_ACCESS_KEY_ID=AKLT***************
VOLCENGINE_SECRET_ACCESS_KEY=your_secret_key_here
```

#### 2. 查看控制台日志
- 检查控制台日志，会显示 `[VolcengineProvider]` 开头的错误信息
- 系统会自动降级到阿里云，不会影响用户体验

**正确的日志（使用签名鉴权）：**
```
[VolcengineProvider] Calling entity_seg API with Signature Auth
[VolcengineProvider] Request headers: { Authorization: 'HMAC-SHA256 Credential=...' }
```

**错误的日志（缺少签名鉴权）：**
```
[VolcengineProvider] Calling entity_seg API with Bearer Token
Error: Volcengine Visual API Key or Access Key not configured
```

#### 3. 常见错误

**错误 1：鉴权失败**
```
Error: Volcengine entity_seg API error: {"code": 403, "message": "Invalid signature"}
```
**解决方案**：
- 检查 `VOLCENGINE_ACCESS_KEY_ID` 和 `VOLCENGINE_SECRET_ACCESS_KEY` 是否正确
- 确认密钥没有过期
- 重新生成密钥并更新配置

**错误 2：缺少配置**
```
Error: Volcengine Visual API Key or Access Key not configured
```
**解决方案**：
- 在 `.env.local` 中添加签名鉴权配置
- 重启开发服务器

**错误 3：API 调用失败**
```
Error: Volcengine entity_seg API error: {"code": 50204, "message": "Invalid parameters"}
```
**解决方案**：
- 检查图片 URL 是否可访问
- 确认图片格式和大小符合要求

### 查看日志
所有 API 调用都会在控制台输出详细日志：
```
[API /remove-bg] Using Volcengine entity_seg for background removal
[VolcengineProvider] Calling entity_seg API with Signature Auth
[VolcengineProvider] entity_seg response: {...}
```

## 性能对比

| 功能 | 火山引擎 | 阿里云 | 说明 |
|------|---------|--------|------|
| 移除背景 | ✅ entity_seg | qwen-image-edit-max | 火山引擎速度更快 |
| 编辑元素 | ✅ entity_seg + OCR | OCR + inpainting | 火山引擎更完整 |
| Mockup | ✅ 图生图 | wanx2.1 | 效果相近 |
| 编辑文字 | ✅ 图生图 | qwen-image-edit-max | 阿里云更精准 |
| 擦除 | ✅ i2i_inpainting | image-erase-completion | 都支持，火山引擎优先 |
| OCR识别 | ✅ MultiLanguageOCR (50+语言) | qwen-vl-ocr | 火山引擎语言更多 |
| **画质增强/放大** | ✅ **lens_lqir** | wanx2.1 super_resolution | **火山引擎智能增强** ✨ |

## 火山引擎画质增强功能特点

### 优势
- ✅ **智能分析**：自动根据输入画质选择最佳增强方式
- ✅ **双重能力**：
  - 低清图像 → 超分辨率（2x）
  - 高清图像 → 去模糊增强
- ✅ **可选增强**：
  - HDR 增强（enable_hdr）
  - 白平衡调整（enable_wb）
- ✅ **灵活配置**：
  - 自定义分辨率边界
  - 可调 JPEG 质量
  - 支持 4x 放大（两次 2x）

### 与阿里云对比
| 特性 | 火山引擎 lens_lqir | 阿里云 super_resolution |
|------|-------------------|------------------------|
| 超分倍数 | 2x（可叠加到4x） | 2x 或 4x |
| 智能分析 | ✅ 自动选择超分/去模糊 | ❌ 固定超分 |
| HDR 增强 | ✅ 可选 | ❌ |
| 白平衡 | ✅ 可选 | ❌ |
| 质量控制 | ✅ 可调 JPEG 质量 | ❌ |
| 适用场景 | 综合画质提升 | 纯超分辨率 |

### 使用建议
- **低分辨率图片**（< 720p）：自动超分 2x
- **高分辨率图片**（>= 720p）：去模糊增强
- **需要 4x 放大**：先用 360p 边界超分，再对结果超分
- **需要 HDR 效果**：设置 `enable_hdr: true`

## 火山引擎 OCR 功能特点

### 优势
- ✅ **多语种支持**：支持 50+ 种语言，包括中英日韩、欧洲语言、阿拉伯语等
- ✅ **高精度识别**：返回每个文本的置信度分数（prob）
- ✅ **精确定位**：返回文本的四角坐标，支持旋转文本
- ✅ **灵活过滤**：可设置置信度阈值过滤低质量结果
- ✅ **两种模式**：
  - `default`: 按行识别，适合普通文档
  - `text_block`: 按段落识别，适合复杂排版

### 与阿里云对比
| 特性 | 火山引擎 MultiLanguageOCR | 阿里云 qwen-vl-ocr |
|------|--------------------------|-------------------|
| 语言支持 | 50+ 种语言 | 主要中英文 |
| 返回格式 | 标准化坐标 | 需要解析 |
| 置信度 | 每行都有 | 部分支持 |
| 调用方式 | REST API | 兼容模式 |
| 文档完善度 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |

## 火山引擎擦除功能特点

### 优势
- ✅ **无需 prompt**：直接通过 mask 指定消除区域，更简单直观
- ✅ **多种场景**：路人消除、杂物消除、水印消除效果好
- ✅ **质量可调**：支持 H/M/L 三档质量，平衡效果和速度
- ✅ **自动膨胀**：dilate_size 参数自动扩展 mask，确保完整消除

### 注意事项
- ⚠️ **AI鬼脸问题**：算法可能生成异常人脸（错误码 201304），建议重试
- ⚠️ **建议多次生成**：一次返回 3-4 个效果供用户选择（需调整代码）
- ⚠️ **Mask 要求**：
  - 单通道灰度图（0～255）
  - 白色区域（255）= 待消除区域
  - 黑色区域（0）= 保留区域
  - 使用分割接口生成的 mask 建议增加 dilate_size

## 下一步优化

1. ✅ ~~等待火山引擎推出 inpainting API 后集成擦除功能~~ **已完成**
2. ✅ ~~添加 OCR 文字识别功能（如果火山引擎支持）~~ **已完成**
3. 优化图层分解逻辑，支持更多实体类型
4. 添加批量处理支持
5. 实现擦除功能的多结果返回（3-4个效果供选择）
6. 探索火山引擎的其他视觉 API：
   - 图像增强
   - 超分辨率
   - 人脸识别
   - 物体检测
7. 优化 OCR 结果的文本图层渲染
8. 支持 PDF 文件的 OCR 识别

