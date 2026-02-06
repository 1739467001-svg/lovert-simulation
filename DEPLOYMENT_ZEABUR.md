# Zeabur 部署指南

本文档介绍如何将 Lovart 项目部署到 [Zeabur](https://zeabur.com) 平台。

---

## 架构说明

项目采用 Docker 容器化部署，包含以下组件：

```
┌─────────────────────────────────────────────────┐
│                   Zeabur                        │
├─────────────────────────────────────────────────┤
│  ┌─────────────┐      ┌─────────────────────┐  │
│  │   Next.js   │──────│    PostgreSQL       │  │
│  │   (App)     │      │    (Database)       │  │
│  └─────────────┘      └─────────────────────┘  │
│                                                 │
│  External APIs:                                 │
│  - Alibaba Cloud (DashScope, OSS)              │
│  - Volcengine (Ark)                            │
│  - Google Gemini                               │
│  - OpenAI                                      │
│  - Kling AI                                    │
│  - Replicate                                   │
└─────────────────────────────────────────────────┘
```

---

## 部署步骤

### 方式一：使用 GitHub 集成（推荐）

#### 1. 推送代码到 GitHub

```bash
git init
git add .
git commit -m "Initial commit for Zeabur deployment"
git remote add origin https://github.com/YOUR_USERNAME/lovart.git
git push -u origin main
```

#### 2. 在 Zeabur 创建项目

1. 登录 [Zeabur](https://zeabur.com)
2. 点击 **"New Project"**
3. 选择 **"Deploy from GitHub"**
4. 授权并选择 `lovart` 仓库
5. 选择 `Dockerfile` 模板

#### 3. 添加 PostgreSQL 服务

1. 在项目中点击 **"Add Service"**
2. 选择 **"Marketplace"** → **"PostgreSQL"**
3. 记下自动生成的数据库连接信息

#### 4. 配置环境变量

进入 Next.js 服务的 **"Environment Variables"** 页面，添加以下变量：

##### 必需变量

| 变量名 | 说明 | 获取方式 |
|--------|------|----------|
| `DATABASE_URL` | 数据库连接 | Zeabur 自动生成（从 PostgreSQL 服务绑定） |
| `NEXTAUTH_URL` | 应用域名 | 部署后自动生成，如 `https://xxx.zeabur.app` |
| `NEXTAUTH_SECRET` | 加密密钥 | 运行 `openssl rand -base64 32` 生成 |

##### AI 服务配置（按需添加）

```bash
# ===== 阿里云 =====
ALIBABA_CLOUD_ACCESS_KEY_ID=your_key
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_secret
DASHSCOPE_API_KEY=sk-your_key
OSS_BUCKET=your_bucket
OSS_REGION=oss-cn-beijing

# ===== 火山引擎 =====
VOLCENGINE_ACCESS_KEY_ID=your_key
VOLCENGINE_SECRET_ACCESS_KEY=your_secret
ARK_API_KEY=your_key
VOLCENGINE_VISUAL_API_KEY=your_key

# ===== Google Gemini =====
GOOGLE_GEMINI_API_KEY=AIza...
GOOGLE_GEMINI_IMAGE_MODEL=gemini-3-pro-image-preview

# ===== OpenAI =====
OPENAI_API_KEY=sk-...
OPENAI_IMAGE_MODEL=gpt-image-1.5

# ===== 可灵 AI =====
KLING_ACCESS_KEY=your_key
KLING_SECRET_KEY=your_secret

# ===== Replicate =====
REPLICATE_API_TOKEN=r8_...

# ===== Unsplash =====
UNSPLASH_ACCESS_KEY=your_key

# ===== Google OAuth =====
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

#### 5. 绑定服务

1. 将 PostgreSQL 服务拖拽到 Next.js 服务上
2. Zeabur 会自动注入 `DATABASE_URL` 环境变量

#### 6. 部署

点击 **"Deploy"** 按钮，等待构建完成。

---

### 方式二：使用 Docker Compose（本地/自托管）

#### 1. 启动服务

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量
vim .env

# 启动所有服务
docker-compose up -d
```

#### 2. 初始化数据库

```bash
# 生成 Prisma Client
docker-compose exec app npx prisma generate

# 推送数据库结构
docker-compose exec app npx prisma db push
```

#### 3. 访问应用

打开浏览器访问 `http://localhost:3000`

---

## 环境变量说明

### 数据库配置

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `DATABASE_URL` | PostgreSQL 连接字符串 | - |
| `POSTGRES_USER` | 数据库用户 | `lovart` |
| `POSTGRES_PASSWORD` | 数据库密码 | `lovart_password` |
| `POSTGRES_DB` | 数据库名称 | `lovart` |

### NextAuth 配置

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `NEXTAUTH_URL` | 应用完整 URL | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | 加密密钥 | - |

### Google OAuth（登录功能）

| 变量名 | 说明 | 获取方式 |
|--------|------|----------|
| `GOOGLE_CLIENT_ID` | OAuth 客户端 ID | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) |
| `GOOGLE_CLIENT_SECRET` | OAuth 客户端密钥 | 同上 |

### AI 服务提供商

详见 `DEPLOYMENT.md` 文件获取各服务的详细开通指南。

---

## 健康检查

应用暴露了 `/api/health` 端点用于健康检查：

```bash
curl http://your-app.zeabur.app/api/health
```

响应：
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

---

## 故障排查

### 数据库连接失败

1. 检查 PostgreSQL 服务是否正常运行
2. 确认 `DATABASE_URL` 格式正确：
   ```
   postgresql://user:password@host:port/database
   ```
3. 在 Zeabur 中确认服务已正确绑定

### 构建失败

1. 检查 `Dockerfile` 是否存在
2. 确认 `next.config.ts` 中 `output: "standalone"` 已配置
3. 查看 Zeabur 构建日志获取详细错误信息

### AI 调用失败

1. 确认对应 API Key 已正确配置
2. 检查 API Key 是否有效且有额度
3. 查看应用日志获取详细错误信息

---

## 成本估算

### Zeabur 服务费用

| 服务 | 配置 | 预估费用 |
|------|------|----------|
| Next.js App | 512MB RAM | 免费额度内 |
| PostgreSQL | 256MB RAM | 免费额度内 |

### AI 服务费用

详见 `DEPLOYMENT.md` 中各服务的计费说明。

---

## 更新部署

推送新代码到 GitHub 后，Zeabur 会自动触发重新部署：

```bash
git add .
git commit -m "Update application"
git push
```

---

## 自定义域名

1. 在 Zeabur 项目设置中选择 **"Networking"**
2. 点击 **"Custom Domain"**
3. 输入你的域名并按照提示配置 DNS
4. 更新 `NEXTAUTH_URL` 为自定义域名
