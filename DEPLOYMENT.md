# Lovart 项目详细部署与资源开通指南

本文档不仅介绍如何运行项目，还详细说明了项目所依赖的各项 AI 和云服务的开通、购买及配置步骤。

---

## 🏗️ 1. 核心资源概览

本项目是一个集成了多种顶尖 AI 模型的创意设计平台。为了让项目完整运行，你需要开通以下核心服务：

1.  **阿里云 (Alibaba Cloud)**:
    *   **对象存储 OSS**: 用于存储用户上传的图片和生成的作品。
    *   **灵积模型服务 (DashScope)**: 提供通义千问 (文本/视觉)、通义万相 (生图)、以及 OCR、抠图等能力。
2.  **火山引擎 (Volcengine)**:
    *   **方舟模型 (Ark)**: 提供豆包模型，用于高质量图像生成、视频生成和 3D 生成。
    *   **视觉智能平台**: 提供图像分割、智能擦除等辅助功能。
3.  **可灵 AI (Kling)**:
    *   提供高质量的视频生成模型。
4.  **Replicate**:
    *   提供 **图片分层 (Image Layering)** 功能，使用 `qwen/qwen-image-layered` 模型。
5.  **Google & OpenAI**:
    *   **Gemini (Google)**: 提供强大的多模态分析与生图能力 (支持 Pro, Flash, Nano 等系列)。
    *   **ChatGPT (OpenAI)**: 提供 GPT-4o 等顶尖对话与视觉模型。
6.  **辅助 API**:
    *   **Unsplash**: 提供无版权参考图搜索。
    *   **第三方接口 (Newcoin/Zaiwen)**: OpenAI 兼容的低成本替代方案。

---

## 📦 2. 文件存储服务 (必选)

本项目使用 **阿里云 OSS (Object Storage Service)** 来存储图片。虽然代码支持本地存储，但为了生产环境的稳定性和访问速度，强烈建议配置 OSS。

### 2.1 如何开通与购买
1.  **注册/登录**: 访问 [阿里云官网](https://www.aliyun.com/) 并登录。
2.  **开通 OSS**:
    *   在产品栏搜索 "对象存储 OSS"。
    *   点击 "立即开通"。
    *   **计费模式推荐**: 对于初期项目，推荐选择 **“按量付费” (Pay-As-You-Go)**，即用多少付多少，成本极低。如果预计流量巨大，可以购买 "资源包" (存储包 + 下行流量包)。
3.  **创建 Bucket (存储桶)**:
    *   进入 [OSS 控制台](https://oss.console.aliyun.com/bucket)。
    *   点击 "创建 Bucket"。
    *   **Bucket 名称**: 自定义 (例如 `lovart-assets`)，需全局唯一。
    *   **地域 (Region)**: 选择离你用户最近的地方 (例如 `华北2 北京` / `oss-cn-beijing`)。记下这个地域 ID。
    *   **读写权限 (ACL)**: 选择 **“公共读” (Public Read)**。这是为了让生成的图片可以在前端直接展示。(⚠️ 注意：私有读写会导致图片无法直接显示)。

### 2.2 获取访问密钥 (AccessKey)
1.  鼠标悬停在右上角头像，选择 **AccessKey 管理**。
2.  为了安全，建议使用 **RAM 用户 (子账号)**：
    *   创建一个新用户，勾选 "OpenAPI 调用访问"。
    *   创建后，点击该用户，添加权限：搜索 `AliyunOSSFullAccess` 并在权限策略中添加。
    *   **记录**: `AccessKey ID` 和 `AccessKey Secret`。

---

## 🤖 3. AI 模型服务开通 (核心)

### 3.1 阿里云 DashScope (灵积)
用于：文本对话 (Qwen)、基础生图 (Wanx)、OCR 文字识别、抠图。

1.  **开通**: 访问 [阿里云百炼 (DashScope) 控制台](https://dashscope.console.aliyun.com/)。
2.  **获取 API Key**:
    *   点击左侧 "API-KEY 管理"。
    *   创建新的 API Key 并复制。
3.  **计费**: 开通时通常会赠送一定额度的免费 Token。之后为按量付费，需要在阿里云账户充值余额。

### 3.2 火山引擎 (豆包模型)
用于：核心生图 (Doubao-Seedream)、视频生成 (Seedance)、3D 生成 (Seed3D)。

1.  **注册**: 访问 [火山引擎官网](https://www.volcengine.com/)。
2.  **开通方舟 (Ark)**:
    *   搜索 "火山方舟" 或访问 [方舟控制台](https://console.volcengine.com/ark)。
    *   点击 "开通服务"。
3.  **创建推理接入点 (Endpoint)**:
    *   在方舟控制台，找到 "在线推理" -> "推理接入点"。
    *   点击 "创建推理接入点"。
    *   **选择模型**: 你需要分别创建以下模型的接入点：
        *   `Doubao-Seedream` (图像生成)
        *   `Doubao-Seedance` (视频生成) (可选)
        *   `Doubao-Seed3D` (3D 生成) (可选)
4.  **获取 API Key**:
    *   在方舟控制台左侧 "API Key 管理" 中创建并复制。
5.  **视觉智能平台 (可选)**:
    *   若需使用火山的高级擦除功能，需访问 [视觉智能平台](https://console.volcengine.com/visual) 并开通相应服务。

### 3.3 Google Gemini (Google AI Studio)
用于：Gemini 1.5 Pro, Flash, Nano (通过 API 可用) 等多模态模型。

1.  **访问平台**: 访问 [Google AI Studio](https://aistudio.google.com/)。
2.  **登录**: 使用 Google 账号登录。
3.  **创建 API Key**:
    *   点击左上角的 **"Get API key"**。
    *   点击 **"Create API key in new project"**。
    *   复制生成的 Key (`AIza...`)。
4.  **配置与使用**:
    *   将 Key 填入 `.env.local` 的 `GOOGLE_GEMINI_API_KEY`。
    *   **Nano / Pro / Flash 说明**: Google 的 API 统称为 Gemini API。你在项目中配置好 Key 后，可以通过修改 `GOOGLE_GEMINI_IMAGE_MODEL` 或文本模型配置来切换具体版本（如 `gemini-1.5-pro`, `gemini-1.5-flash`）。
5.  **注意**: Google AI Studio 提供免费层级 (Free Tier)，但有速率限制。如需更高配额，需绑定 Google Cloud 计费账户。

### 3.4 OpenAI (ChatGPT)
用于：GPT-4o, DALL-E 3 等模型。

1.  **访问平台**: 访问 [OpenAI Platform](https://platform.openai.com/)。
2.  **注册/登录**: 使用邮箱注册或直接登录。
3.  **绑定支付方式**:
    *   点击左侧菜单的 **"Settings"** -> **"Billing"**。
    *   你需要绑定一张国际信用卡并充值余额 (Credit balance) 才能使用 API。
4.  **创建 API Key**:
    *   点击左侧菜单的 **"API keys"**。
    *   点击 **"Create new secret key"**。
    *   创建并立即复制 Key (`sk-...`)，它只显示一次。
5.  **配置**:
    *   将 Key 填入 `.env.local` 的 `OPENAI_API_KEY`。

### 3.5 可灵 AI (Kling)
用于：高质量视频生成。

1.  **注册**: 访问 [快手可灵 AI 开放平台](https://klingai.kuaishou.com/api)。
2.  **申请 API**: 需要注册账号并申请 API 访问权限。
3.  **获取密钥**:
    *   在控制台获取 `Access Key` 和 `Secret Key`。
    *   填入配置文件的 `KLING_ACCESS_KEY` 和 `KLING_SECRET_KEY`。

### 3.6 Replicate (用于图片分层)
用于：智能图片分层 (Image Layering/Explode) 功能。

1.  **注册**: 访问 [Replicate 官网](https://replicate.com/)。
2.  **绑定支付方式**: 需要绑定信用卡。
3.  **获取 Token**:
    *   访问 [API Tokens 页面](https://replicate.com/account/api-tokens)。
    *   创建一个新 Token。
4.  **模型说明**: 本项目使用的分层模型是 `qwen/qwen-image-layered`。

### 3.7 其他辅助 API

*   **Unsplash (参考图片)**:
    *   访问 [Unsplash Developers](https://unsplash.com/developers)。
    *   "New Application" -> 同意条款 -> 获取 "Access Key"。
    *   填入 `UNSPLASH_ACCESS_KEY`。
*   **NVIDIA / Kimi / 第三方聚合**:
    *   根据需要访问对应官网注册获取 Key。

---

## 🛠️ 4. 完整环境配置 (.env.local)

请将项目根目录下的 `.env` 复制为 `.env.local`，并将以下所有配置项填入。

```bash
# ==========================================
# 1. Google OAuth (谷歌登录)
# ==========================================
# 获取地址: https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# ==========================================
# 2. NextAuth (基础鉴权)
# ==========================================
NEXTAUTH_URL=http://localhost:3000
# 使用 openssl rand -base64 32 生成
NEXTAUTH_SECRET=your_nextauth_secret_key

# ==========================================
# 3. 阿里云配置 (OSS存储 & AI模型)
# ==========================================
# 阿里云 OSS (必填)
OSS_BUCKET=your_oss_bucket_name
OSS_REGION=oss-cn-beijing
# 阿里云 Access Key (必填) - 用于 OSS 和 DashScope
ALIBABA_CLOUD_ACCESS_KEY_ID=your_aliyun_access_key
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_aliyun_access_secret

# 阿里云 DashScope (灵积)
DASHSCOPE_API_KEY=sk-your_dashscope_key
DASHSCOPE_API_URL=https://dashscope.aliyuncs.com

# 阿里云模型版本
ALIBABA_MODEL_IMAGE_WANX=wan2.6-image
ALIBABA_MODEL_IMAGE_QWEN=qwen-image-max
ALIBABA_MODEL_VISION=qwen-vl-max
ALIBABA_TEXT_MODEL=qwen-turbo
ALIBABA_MODEL_BACKGROUND=wanx-background-generation-v2
ALIBABA_MODEL_EDIT_WANX=qwen-image-edit-max
ALIBABA_MODEL_EDIT_QWEN=qwen-image-edit-max-2026-01-16
ALIBABA_MODEL_OCR=qwen-vl-ocr-latest
ALIBABA_MODEL_SEGMENTATION=image-instance-segmentation
ALIBABA_MODEL_ERASE=image-erase-completion

# ==========================================
# 4. 火山引擎配置 (生图/视频/3D)
# ==========================================
# 火山引擎 Access Key (API签名用)
VOLCENGINE_ACCESS_KEY_ID=your_volcengine_ak
VOLCENGINE_SECRET_ACCESS_KEY=your_volcengine_sk

# 视觉智能 & 方舟平台 API Key
VOLCENGINE_VISUAL_API_KEY=your_visual_api_key
ARK_API_KEY=your_ark_api_key
VOLCENGINE_API_URL=https://ark.cn-beijing.volces.com/api/v3
VOLCENGINE_VISUAL_API_URL=https://visual.volcengineapi.com

# 火山模型版本 (可根据控制台最新版本更新)
VOLCENGINE_MODEL_IMAGE=doubao-seedream-4-5-251128
VOLCENGINE_MODEL_VIDEO=doubao-1-5-pro-256k-250115
VOLCENGINE_MODEL_3D=doubao-seed3d-1-0
VOLCENGINE_TEXT_MODEL=doubao-seed-1-6
VOLCENGINE_EMBEDDING_MODEL=doubao-embedding-vision

# ==========================================
# 5. Google Gemini (Nano, Pro, Flash)
# ==========================================
# 获取地址: https://aistudio.google.com/
GOOGLE_GEMINI_API_KEY=AIza...your_google_vertex_or_studio_key
# 可选模型: gemini-1.5-pro, gemini-1.5-flash, gemini-3-pro-image-preview
GOOGLE_GEMINI_IMAGE_MODEL=gemini-3-pro-image-preview

# ==========================================
# 6. OpenAI (ChatGPT)
# ==========================================
# 获取地址: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-...your_openai_key
# 常用模型: dall-e-3, gpt-4o, gpt-4-turbo
OPENAI_IMAGE_MODEL=gpt-image-1.5

# ==========================================
# 7. 可灵 AI (Kling)
# ==========================================
KLING_ACCESS_KEY=your_kling_access_key
KLING_SECRET_KEY=your_kling_secret_key
KLING_API_URL=https://api-beijing.klingai.com
KLING_MODEL_IMAGE=kling-v2-1
KLING_MODEL_VIDEO=kling-v2-6
KLING_MODEL_MULTI_IMAGE2VIDEO=kling-v1-6

# ==========================================
# 8. Replicate (图片分层)
# ==========================================
REPLICATE_API_TOKEN=r8_your_replicate_token
REPLICATE_IMAGE_MODEL=black-forest-labs/flux-1.1-pro-ultra
REPLICATE_EXPLODE_MODEL=qwen/qwen-image-layered

# ==========================================
# 9. 其他辅助与聚合 API
# ==========================================
# Unsplash
UNSPLASH_ACCESS_KEY=your_unsplash_access_key

# NVIDIA API
NVIDIA_API_KEY=your_nvidia_key
NVIDIA_API_URL=https://integrate.api.nvidia.com/v1/chat/completions
NVIDIA_VISION_MODEL=moonshotai/kimi-k2.5

# 视觉分析提供商 (nvidia/kimi/glm/claude/deepseek)
VISION_PROVIDER=nvidia

# Hugging Face
HUGGING_FACE_TOKEN=hf_your_token
HUGGINGFACE_API_TOKEN=hf_your_token

# Newcoin (兼容 OpenAI)
NEWCOIN_API_URL=https://api.newcoin.tech
NEWCOIN_API_KEY=your_newcoin_key
NEWCOIN_MODEL_ID=gemini-3-pro-image-preview

# Zaiwen AI
ZAIWEN_API_KEY=your_zaiwen_key
ZAIWEN_API_URL=https://back.zaiwenai.com/api/v1/ai

# Agent 分析模型
AGENT_ANALYSIS_MODEL=gemini-2.0-flash-exp
```

---

## 🚀 5. 安装与运行

### 5.1 安装依赖
确保已安装 `Node.js` (v18+)。
```bash
npm install
```

### 5.2 初始化数据库
项目使用 SQLite 本地数据库。
```bash
# 生成 Prisma 客户端
npm run db:generate

# 初始化数据库结构
npm run db:migrate
```

### 5.3 启动开发服务器
```bash
npm run dev
```
访问 `http://localhost:3000` 即可看到项目运行。

### 5.4 生产环境部署
```bash
npm run build
npm run start
```
