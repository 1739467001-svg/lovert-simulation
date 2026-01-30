# 阿里云通义万相配置指南

## 获取 API 密钥

### 1. 注册阿里云账号
访问：https://www.aliyun.com/

### 2. 开通通义万相服务
1. 登录阿里云控制台
2. 搜索"通义万相"或访问：https://dashscope.console.aliyun.com/
3. 开通服务（可能需要实名认证）

### 3. 创建 API Key
1. 进入 DashScope 控制台
2. 点击"API-KEY管理"
3. 创建新的 API Key
4. 复制生成的 Key（格式类似：sk-xxxxxxxxxxxxx）

## 配置步骤

### 1. 添加到 `.env.local`

```env
# 阿里云通义万相配置
ALIBABA_CLOUD_ACCESS_KEY_ID=sk-your-api-key-here
```

**注意**：通义万相使用的是 DashScope API Key，不是传统的 AccessKey/SecretKey

### 2. 重启服务器

```bash
npm run dev
```

## 使用说明

### API 调用方式

通义万相使用**异步生成模式**：
1. 提交生成任务，获得 task_id
2. 轮询任务状态（每2秒检查一次）
3. 任务完成后返回图片URL

平均生成时间：10-15秒

### 支持的尺寸

- 1024*1024（默认）
- 720*1280
- 1280*720

### 模型特点

- **中文优化**：对中文提示词理解更好
- **风格多样**：支持多种艺术风格
- **价格实惠**：相比国外服务更经济

## 价格

- 标准版：约 ¥0.08/张
- 高级版：约 ¥0.15/张

详细价格请查看：https://help.aliyun.com/zh/dashscope/developer-reference/tongyi-wanxiang-pricing

## 测试

```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "一只紫色的龙在吃披萨",
    "model": "Tongyi Wanxiang"
  }'
```

## 常见问题

### "Alibaba Cloud credentials not configured"
→ 检查 `.env.local` 中的 `ALIBABA_CLOUD_ACCESS_KEY_ID` 是否正确配置

### "Task timeout"
→ 网络问题或服务繁忙，稍后重试

### 生成速度慢
→ 通义万相使用异步模式，正常需要10-15秒

## 技术支持

- 官方文档：https://help.aliyun.com/zh/dashscope/
- API 文档：https://help.aliyun.com/zh/dashscope/developer-reference/api-text-to-image
