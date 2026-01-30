# 环境变量配置检查清单

## ✅ 配置检查

### 1. 火山引擎配置（优先）

```bash
# 在 .env.local 中检查以下配置：

✓ ARK_API_KEY=sk-xxxxx                    # 必需
✓ VOLCENGINE_VISUAL_API_KEY=sk-xxxxx     # 可选（如果与 ARK_API_KEY 相同可省略）
```

### 2. 阿里云配置（降级备用）

```bash
✓ DASHSCOPE_API_KEY=sk-xxxxx            # 推荐配置
✓ ALIBABA_CLOUD_ACCESS_KEY_ID=xxxxx    # 可选
✓ ALIBABA_CLOUD_ACCESS_KEY_SECRET=xxxxx # 可选
```

## 🔍 功能测试清单

### 测试火山引擎功能

| 功能 | API | 测试方法 | 预期日志 |
|------|-----|---------|---------|
| ✅ 移除背景 | entity_seg | 上传图片 → 点击"移除背景" | `[API /remove-bg] Using Volcengine entity_seg` |
| ✅ 编辑元素 | entity_seg + OCR | 上传图片 → 点击"编辑元素" | `[API /explode] Using Volcengine entity_seg` |
| ✅ 擦除 | i2i_inpainting | 涂抹区域 → 点击"擦除" | `[API /erase] Using Volcengine i2i_inpainting` |
| ✅ 放大 | lens_lqir | 选择图层 → 点击"放大" | `[API /upscale] Using Volcengine lens_lqir` |
| ✅ Mockup | 图生图 | 选择图层 → 生成 Mockup | `[API /edit-image] Using Volcengine` |
| ✅ 编辑文字 | 图生图 | 上传图片 → 编辑文字 | `[API /edit-text] Using Volcengine` |

## 🚨 常见问题排查

### 问题 1: 火山引擎调用失败

**症状**: 控制台显示 `Volcengine failed, falling back to Alibaba`

**检查**:
1. ✓ API Key 是否正确配置
2. ✓ API Key 是否有效（未过期）
3. ✓ 账户余额是否充足
4. ✓ API 端点是否正确

**解决**:
```bash
# 检查 .env.local 文件
cat .env.local | grep ARK_API_KEY
cat .env.local | grep VOLCENGINE_VISUAL_API_KEY

# 确保没有多余的空格或引号
ARK_API_KEY=sk-xxxxx  # ✓ 正确
ARK_API_KEY="sk-xxxxx"  # ✗ 错误（不要加引号）
ARK_API_KEY= sk-xxxxx  # ✗ 错误（等号后有空格）
```

### 问题 2: 所有功能都使用阿里云

**症状**: 控制台从不显示 `Using Volcengine`

**检查**:
1. ✓ 是否配置了 `ARK_API_KEY`
2. ✓ 是否重启了开发服务器
3. ✓ `.env.local` 文件是否在项目根目录

**解决**:
```bash
# 1. 确认配置文件位置
ls -la .env.local

# 2. 重启开发服务器
# 按 Ctrl+C 停止
npm run dev  # 重新启动

# 3. 清除缓存（如果需要）
rm -rf .next
npm run dev
```

### 问题 3: 某些功能失败

**症状**: 特定功能报错，如 OCR、画质增强等

**检查**:
1. ✓ `VOLCENGINE_VISUAL_API_KEY` 是否配置
2. ✓ Visual API Key 是否与 ARK API Key 不同
3. ✓ 是否有相应的 API 权限

**解决**:
```bash
# 如果 Visual API Key 与 ARK API Key 相同
# 可以只配置 ARK_API_KEY，系统会自动使用它

# 如果不同，需要单独配置
VOLCENGINE_VISUAL_API_KEY=your_visual_key_here
```

## 📊 配置优先级

系统会按以下顺序尝试：

```
1. 火山引擎 (Volcengine)
   ↓ 失败
2. 阿里云 (Alibaba)
   ↓ 失败
3. Gemini (Newcoin)
   ↓ 失败
4. 返回错误
```

## 🎯 推荐配置

### 最小配置（仅火山引擎）
```bash
ARK_API_KEY=your_key_here
```

### 推荐配置（火山引擎 + 阿里云备用）
```bash
ARK_API_KEY=your_volcengine_key
VOLCENGINE_VISUAL_API_KEY=your_volcengine_key  # 如果相同可省略
DASHSCOPE_API_KEY=your_alibaba_key
```

### 完整配置（所有功能）
```bash
# 火山引擎
ARK_API_KEY=your_volcengine_ark_key
VOLCENGINE_VISUAL_API_KEY=your_volcengine_visual_key

# 阿里云
DASHSCOPE_API_KEY=your_alibaba_key
ALIBABA_CLOUD_ACCESS_KEY_ID=your_access_key_id
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_access_key_secret

# OSS（如果需要）
OSS_REGION=oss-cn-hangzhou
OSS_BUCKET=your-bucket-name
```

## 🔧 调试技巧

### 1. 查看详细日志
```bash
# 开发模式会显示详细的 API 调用日志
npm run dev

# 查看特定功能的日志
# 例如：移除背景
# 控制台会显示：
# [API /remove-bg] Using Volcengine entity_seg for background removal
# [VolcengineProvider] Calling entity_seg API
# [VolcengineProvider] entity_seg response: {...}
```

### 2. 测试 API Key
```bash
# 可以使用 curl 测试 API Key 是否有效
# 火山引擎 ARK API
curl -X POST https://ark.cn-beijing.volces.com/api/v3/images/generations \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"doubao-seedream-4-5-251128","prompt":"test"}'
```

### 3. 检查环境变量加载
```typescript
// 在代码中临时添加日志
console.log('ARK_API_KEY:', process.env.ARK_API_KEY ? '已配置' : '未配置')
console.log('VOLCENGINE_VISUAL_API_KEY:', process.env.VOLCENGINE_VISUAL_API_KEY ? '已配置' : '未配置')
```

## ✨ 配置完成后

1. ✅ 重启开发服务器
2. ✅ 测试各项功能
3. ✅ 查看控制台日志确认使用的提供商
4. ✅ 如果火山引擎失败，检查是否自动降级到阿里云

## 📞 获取帮助

如果遇到问题：
1. 查看 `VOLCENGINE_SETUP.md` 了解详细的 API 说明
2. 查看控制台错误日志
3. 确认 API Key 权限和余额
4. 检查网络连接和 API 端点

