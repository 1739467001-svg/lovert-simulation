# 多语言国际化完整实现指南

## 当前状态

✅ **已完成：**
- 核心 i18n 系统（10种语言）
- 首页完整多语言支持
- 语言选择器组件
- 翻译键类型定义（100+ 键）

⏳ **进行中：**
- Canvas 页面翻译（需要更新组件）
- RightSidebar 翻译（需要更新组件）
- 其他组件翻译

## 翻译文件结构

```
lib/i18n/translations.ts
├── Header (3 keys)
├── Home Page (8 keys)
├── Categories (5 keys)
├── Inspiration (9 keys)
├── Tooltips (6 keys)
├── Sidebar (4 keys)
├── Model Selection (8 keys)
├── Common (7 keys)
├── Canvas Page (3 keys)
├── Right Sidebar (60+ keys)
└── Left Toolbar (4 keys)
```

## 快速使用指南

### 1. 在组件中使用翻译

```tsx
import { useI18n } from '@/lib/i18n'

function MyComponent() {
  const { t } = useI18n()
  
  return (
    <div>
      <h1>{t('canvas.untitledProject')}</h1>
      <button>{t('sidebar.newChat')}</button>
    </div>
  )
}
```

### 2. 需要更新的主要组件

#### Canvas Page (`app/canvas/[projectId]/page.tsx`)
```tsx
// 需要替换的硬编码文本：
- "图层" → t('canvas.layers')
- "图层面板" → t('canvas.layerPanel')
- "Untitled Project" → t('canvas.untitledProject')
```

#### RightSidebar (`components/editor/right-sidebar.tsx`)
```tsx
// 需要替换的硬编码文本：
- "新建对话" → t('sidebar.newChat')
- "清空对话" → t('sidebar.clearChat')
- "历史对话" → t('sidebar.history')
- "分享" → t('sidebar.share')
- "文件列表" → t('sidebar.files')
- "收起" → t('sidebar.collapse')
- "暂无对话可新建" → t('sidebar.noConversation')
- "暂无历史对话" → t('sidebar.noHistory')
- "暂无文件可查看" → t('sidebar.noFiles')
- "Hi，我是你的AI设计师\n让我们开始今天的创作吧！" → t('sidebar.welcome')
- "试试这些 Lovart Skills" → t('sidebar.welcomeTitle')
- "我们将行业最佳实践封装为Skills..." → t('sidebar.welcomeDesc')
- "请输入你的设计需求" → t('input.placeholder')
- "AI 正在思考并生成中..." → t('input.placeholderProcessing')
- "描述您希望 AI 如何分析这些图片..." → t('input.placeholderWithImages')
- "思考中..." → t('message.thinking')
- "生成已停止" → t('message.stopped')
- "处理过程中出现错误，请重试。" → t('message.error')
- "确定要清空当前对话吗？此操作无法撤销。" → t('confirm.clearChat')
```

#### AgentDropdown (`components/agent/agent-dropdown.tsx`)
```tsx
// 需要替换的硬编码文本：
- "Agent" → t('agent.universal')
- "通用智能助手" → t('agent.universalDesc')
- "图像生成器" → t('agent.imageGenerator')
- "专注图像创作" → t('agent.imageGeneratorDesc')
- "视频生成器" → t('agent.videoGenerator')
- "专注视频制作" → t('agent.videoGeneratorDesc')
```

#### LeftToolbar (`components/editor/left-toolbar.tsx`)
```tsx
// 需要替换的硬编码文本：
- "新增" → t('toolbar.new')
- "上传图片" → t('toolbar.uploadImage')
- "上传视频" → t('toolbar.uploadVideo')
- "智能画板" → t('toolbar.smartCanvas')
```

### 3. 更新步骤

对于每个组件：

1. **导入 useI18n hook**
```tsx
import { useI18n } from '@/lib/i18n'
```

2. **在组件中使用**
```tsx
function MyComponent() {
  const { t } = useI18n()
  // ... rest of component
}
```

3. **替换硬编码文本**
```tsx
// Before
<button>新建对话</button>

// After
<button>{t('sidebar.newChat')}</button>
```

4. **处理条件渲染**
```tsx
// Before
placeholder={isProcessing ? "AI 正在思考并生成中..." : "请输入你的设计需求"}

// After
placeholder={isProcessing ? t('input.placeholderProcessing') : t('input.placeholder')}
```

## 剩余工作清单

### 高优先级（用户可见）
- [ ] 更新 RightSidebar 组件（60+ 处文本）
- [ ] 更新 Canvas Page 组件（5+ 处文本）
- [ ] 更新 AgentDropdown 组件（6 处文本）
- [ ] 更新 LeftToolbar 组件（4 处文本）
- [ ] 更新 SuggestedCards 组件（Skills 卡片）

### 中优先级（部分可见）
- [ ] 更新 TopBar 组件
- [ ] 更新 LayerPanel 组件
- [ ] 更新 ModelPreferencePanel 组件
- [ ] 更新 MessageBubble 组件

### 低优先级（较少使用）
- [ ] 更新 HistoryPanel 组件
- [ ] 更新 FilesPanel 组件
- [ ] 更新其他对话框和模态框

## 添加新翻译键

1. 在 `lib/i18n/translations.ts` 的 `Translations` 类型中添加新键：
```typescript
export type Translations = {
  // ... existing keys
  'myNewSection.myNewKey': string
}
```

2. 为所有 10 种语言添加翻译：
```typescript
'zh-CN': {
  'myNewSection.myNewKey': '我的新键',
},
'en': {
  'myNewSection.myNewKey': 'My New Key',
},
// ... 其他 8 种语言
```

## 测试清单

- [ ] 切换到每种语言，检查首页显示
- [ ] 切换语言后刷新页面，确认语言保持
- [ ] 检查所有 Tooltip 是否正确翻译
- [ ] 检查模型选择面板是否正确翻译
- [ ] 检查日期格式是否根据语言调整

## 注意事项

1. **品牌名称不翻译**：如 "Lovart", "Nano Banana Pro" 等
2. **技术术语保持一致**：如 "Agent", "Skills" 等可以选择性翻译
3. **占位符文本**：确保翻译后长度合适，不会破坏 UI
4. **错误消息**：确保翻译清晰易懂
5. **按钮文本**：保持简洁，避免过长

## 支持的语言

| 代码 | 语言 | 完成度 |
|------|------|--------|
| zh-CN | 简体中文 | 100% |
| zh-TW | 繁體中文 | 100% |
| en | English | 100% |
| ja | 日本語 | 100% |
| de | Deutsch | 50% |
| ru | Русский | 50% |
| fr | Français | 50% |
| ko | 한국어 | 50% |
| pt | Português | 50% |
| it | Italiano | 50% |

注：德语、俄语、法语、韩语、葡萄牙语、意大利语的 Canvas 相关翻译需要补充完整。

## 下一步行动

1. **立即执行**：更新 RightSidebar 组件（影响最大）
2. **然后执行**：更新 Canvas Page 和 AgentDropdown
3. **最后执行**：更新其他辅助组件

完成这些更新后，整个应用将实现完整的多语言支持！
