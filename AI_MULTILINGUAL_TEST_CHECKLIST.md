# AI 多语言回复功能测试清单

## 测试准备

1. 启动应用
2. 打开浏览器开发者工具（查看 Console 日志）
3. 准备测试不同语言

---

## 测试场景

### 场景 1：基础对话测试

#### 测试步骤：
1. 在右上角选择 **English**
2. 在 AI 对话框输入：`Hello, who are you?`
3. 观察 AI 回复

**预期结果**：
- ✅ AI 应该用英语回复
- ✅ 回复内容类似："Hello! I'm your AI design assistant..."

#### 重复测试其他语言：
- 🇩🇪 德语：`Hallo, wer bist du?`
- 🇫🇷 法语：`Bonjour, qui êtes-vous?`
- 🇯🇵 日语：`こんにちは、あなたは誰ですか？`
- 🇰🇷 韩语：`안녕하세요, 당신은 누구입니까?`

---

### 场景 2：设计需求测试

#### 测试步骤：
1. 选择 **English**
2. 输入：`Design a modern logo for a tech company`
3. 观察 AI 的分析和回复

**预期结果**：
- ✅ 意图识别阶段用英语
- ✅ 设计方案描述用英语
- ✅ 生成完成后的总结用英语

#### 重复测试其他语言：
- 🇩🇪 德语：`Entwerfen Sie ein modernes Logo für ein Technologieunternehmen`
- 🇫🇷 法语：`Concevez un logo moderne pour une entreprise technologique`
- 🇯🇵 日语：`テクノロジー企業のモダンなロゴをデザインしてください`

---

### 场景 3：图片分析测试

#### 测试步骤：
1. 选择 **English**
2. 点击上传图片按钮
3. 上传一张设计图片
4. 输入：`Analyze this image and tell me about its design style`
5. 观察 AI 的分析

**预期结果**：
- ✅ 图片分析用英语
- ✅ 设计特点描述用英语
- ✅ 建议和问题用英语

#### 重复测试其他语言：
- 🇩🇪 德语：`Analysieren Sie dieses Bild und erzählen Sie mir über seinen Designstil`
- 🇫🇷 法语：`Analysez cette image et parlez-moi de son style de design`

---

### 场景 4：需求澄清测试

#### 测试步骤：
1. 选择 **English**
2. 输入模糊的需求：`Make a poster`
3. 观察 AI 的澄清问题

**预期结果**：
- ✅ AI 应该用英语提问
- ✅ 澄清问题列表用英语
- ✅ 格式类似："To create the best poster for you, I need to know..."

#### 重复测试其他语言：
- 🇩🇪 德语：`Machen Sie ein Poster`
- 🇫🇷 法语：`Créez une affiche`

---

### 场景 5：多图生成测试

#### 测试步骤：
1. 选择 **English**
2. 输入：`Generate 3 logo variations for a coffee shop`
3. 观察生成过程和完成消息

**预期结果**：
- ✅ 生成进度提示用英语："Generating image 1/3..."
- ✅ 完成总结用英语："Completed! Generated 3 images..."

---

### 场景 6：语言切换测试

#### 测试步骤：
1. 选择 **简体中文**，发送消息：`你好`
2. 观察 AI 用中文回复
3. 切换到 **English**
4. 发送消息：`Hello`
5. 观察 AI 用英语回复

**预期结果**：
- ✅ 第一次用中文回复
- ✅ 切换后用英语回复
- ✅ 语言切换立即生效

---

### 场景 7：深度思考模式测试

#### 测试步骤：
1. 选择 **English**
2. 开启 **深度思考模式**（点击 Zap 图标）
3. 输入：`Design a professional business card`
4. 观察整个思考和生成过程

**预期结果**：
- ✅ "Understanding requirements..." 用英语
- ✅ "Design strategy" 用英语
- ✅ 所有中间步骤用英语
- ✅ 最终总结用英语

---

### 场景 8：联网搜索模式测试

#### 测试步骤：
1. 选择 **English**
2. 开启 **联网搜索模式**（点击 Globe 图标）
3. 输入：`What are the latest design trends in 2024?`
4. 观察搜索和回复过程

**预期结果**：
- ✅ 搜索提示用英语
- ✅ 搜索结果分析用英语
- ✅ 最终回答用英语

---

## 边界情况测试

### 测试 1：混合语言输入
- 选择 **English**
- 输入中文：`你好，请帮我设计一个logo`
- **预期**：AI 应该用英语回复（因为界面语言是英语）

### 测试 2：特殊字符
- 选择 **Русский**（俄语）
- 输入：`Привет! Кто ты?`
- **预期**：AI 用俄语回复

### 测试 3：空消息 + 图片
- 选择 **日本語**
- 只上传图片，不输入文字
- **预期**：AI 用日语分析图片

---

## 验证检查点

### 前端检查
- [ ] 语言选择器显示正确
- [ ] 选择语言后界面立即切换
- [ ] localStorage 中保存了 locale
- [ ] API 请求中包含 locale 参数

### 后端检查（查看 Console 日志）
- [ ] 收到的 locale 参数正确
- [ ] languageInstruction 生成正确
- [ ] AI 调用的 system prompt 包含语言指令

### AI 回复检查
- [ ] 所有文本回复使用正确语言
- [ ] JSON 输出中的文本字段使用正确语言
- [ ] 错误消息使用正确语言
- [ ] 进度提示使用正确语言

---

## 已知限制

1. **图片生成 Prompt**：图片生成的 prompt 仍然使用英语（这是最佳实践，因为大多数图像模型对英语 prompt 效果最好）

2. **模型名称**：模型名称保持原样（如 "Gemini 3 Pro Image"），不进行翻译

3. **技术术语**：某些技术术语可能保持英语（如 "Logo"、"UI"、"3D" 等）

---

## 测试报告模板

### 测试日期：____________________

### 测试人员：____________________

### 测试结果：

| 场景 | 语言 | 通过 | 失败 | 备注 |
|------|------|------|------|------|
| 基础对话 | English | ☐ | ☐ | |
| 基础对话 | Deutsch | ☐ | ☐ | |
| 基础对话 | Français | ☐ | ☐ | |
| 基础对话 | 日本語 | ☐ | ☐ | |
| 设计需求 | English | ☐ | ☐ | |
| 图片分析 | English | ☐ | ☐ | |
| 需求澄清 | English | ☐ | ☐ | |
| 多图生成 | English | ☐ | ☐ | |
| 语言切换 | 中文→English | ☐ | ☐ | |
| 深度思考 | English | ☐ | ☐ | |
| 联网搜索 | English | ☐ | ☐ | |

### 发现的问题：

1. _______________________________________________
2. _______________________________________________
3. _______________________________________________

### 总体评价：

☐ 优秀 - 所有测试通过
☐ 良好 - 大部分测试通过，有小问题
☐ 需改进 - 多个测试失败

---

## 快速验证命令

如果您想快速验证 API 是否正确接收 locale：

```bash
# 查看后端日志，应该能看到类似输出：
# [StreamChat] User language: English
# [StreamChat] Language instruction: CRITICAL: You MUST respond in English...
```

---

## 成功标准

✅ **完全通过**：
- 所有 10 种语言的基础对话测试通过
- 至少 3 种语言的设计需求测试通过
- 语言切换测试通过
- AI 回复语言与界面语言 100% 一致

🎉 如果达到以上标准，说明多语言 AI 回复功能已完美实现！
