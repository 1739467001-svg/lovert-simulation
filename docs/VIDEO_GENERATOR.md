# 视频生成器功能文档

## 概述

视频生成器是 Lovart 画布编辑器中的一个强大功能，允许用户通过 AI 模型生成高质量的视频内容。

## 功能特性

### 1. 多模型支持

支持多个顶级视频生成模型：

- **可灵 (Kling)**
  - Kling 2.6 (推荐) - 最新版本，支持音效
  - Kling 2.5 Turbo (快速) - 快速生成
  - Kling 2.1 Master - 专业版
  - Kling O1 (全能) - 支持图像、视频多模态输入

- **谷歌 (Google)**
  - Veo 3.1 (专业) - 高质量视频生成
  - Veo 3.1 Fast (快速) - 快速生成

- **OpenAI**
  - Sora 2 (专业) - 高质量视频生成
  - Sora 2 Pro (专业) - 专业级视频生成

- **阿里云**
  - Seedance Pro 1.5 - 阿里云视频生成模型

### 2. 视频比例选择

支持三种常见视频比例：

- **16:9** (1920×1080) - 横屏视频，适合电脑、电视
- **9:16** (1080×1920) - 竖屏视频，适合手机、短视频平台
- **1:1** (1080×1080) - 方形视频，适合社交媒体

### 3. 时长选择

- **5秒** - 短视频片段
- **10秒** - 标准视频片段

### 4. 生成模式

- **std (标准模式)** - 快速生成，适合预览
- **pro (专业模式)** - 高质量生成，推荐使用

### 5. 输入方式

- **文本输入** - 纯文本描述生成视频
- **图像输入** - 上传参考图片，基于图片生成视频
- **视频输入** - 上传参考视频，进行视频编辑

### 6. 自动音效

- 自动为生成的视频添加音效和配乐
- 根据视频内容智能匹配音效
- 支持自定义音效提示词

## 使用方法

### 1. 创建视频生成框

1. 点击左侧工具栏的**视频生成器**按钮（视频图标）
2. 在画布上点击任意位置，创建一个视频生成框（1920×1080）
3. 视频生成框会自动选中，并显示生成器面板

### 2. 配置生成参数

在生成器面板中：

1. **选择模型** - 点击顶部的模型选择器，选择合适的视频生成模型
2. **输入提示词** - 在输入框中描述你想要生成的视频内容
3. **上传参考图片**（可选）- 点击上传按钮，上传参考图片
4. **打开设置面板** - 点击设置按钮，配置详细参数：
   - 选择输入类型（文本/图像/视频）
   - 选择视频比例（16:9/9:16/1:1）
   - 选择时长（5s/10s）
   - 选择生成模式（std/pro）

### 3. 生成视频

1. 点击**生成视频**按钮
2. 等待视频生成（显示进度条）
3. 生成完成后，视频会自动替换生成框，成为可编辑的视频图层

### 4. 编辑视频

生成的视频图层可以：

- 移动位置
- 调整大小
- 旋转
- 复制
- 删除
- 导出

## API 对接

### 后端 API

视频生成功能已对接以下后端服务：

- **可灵 (Kling)** - `/api/generate/kling-video`
- **阿里云** - 通过可灵 API 调用
- **火山引擎** - `/api/volcengine/video-tasks`

### API 参数

```typescript
{
  prompt: string              // 提示词
  model: string              // 模型 ID
  aspectRatio: '16:9' | '9:16' | '1:1'  // 视频比例
  duration: '5' | '10'       // 时长（秒）
  mode: 'std' | 'pro'        // 生成模式
  referenceImages?: string[] // 参考图片（可选）
  addAudio: boolean          // 是否自动添加音效
}
```

### API 响应

```typescript
{
  success: boolean
  videoUrl: string           // 视频 URL
  audioUrlMp3?: string       // 音效 URL (MP3)
  audioUrlWav?: string       // 音效 URL (WAV)
  duration: string           // 视频时长
  model: string              // 使用的模型
}
```

## 技术实现

### 组件结构

```
components/editor/
├── video-generator-overlay.tsx  # 视频生成器 UI 组件
├── chat-canvas.tsx              # 画布主组件（集成视频生成器）
└── left-toolbar.tsx             # 左侧工具栏（视频生成器按钮）
```

### 状态管理

使用 Zustand 管理画布状态：

```typescript
// lib/store/canvas-store.ts
type LayerType = 'video_gen_frame' | 'video' | ...

interface CanvasLayer {
  type: LayerType
  // ... 其他属性
}
```

### 视频图层渲染

```typescript
// VideoLayer 组件
const VideoLayer = ({ layer, ... }) => {
  const videoElement = useMemo(() => {
    const el = document.createElement('video')
    el.src = layer.src
    el.loop = true
    el.muted = true
    el.autoplay = true
    return el
  }, [layer.src])
  
  return <KonvaImage image={videoElement} ... />
}
```

## 注意事项

1. **视频生成时间** - 根据模型和时长，生成时间可能需要 30 秒到 2 分钟
2. **网络要求** - 需要稳定的网络连接
3. **API 密钥** - 需要配置相应的 API 密钥（环境变量）
4. **视频大小** - 生成的视频文件可能较大，注意存储空间

## 环境变量配置

```bash
# .env.local
KLING_ACCESS_KEY=your_kling_access_key
KLING_SECRET_KEY=your_kling_secret_key
```

## 未来计划

- [ ] 支持更多视频比例（4:3、21:9 等）
- [ ] 支持更长时长（15s、30s、60s）
- [ ] 支持视频编辑功能（剪辑、拼接、特效）
- [ ] 支持批量生成
- [ ] 支持视频模板
- [ ] 支持实时预览

## 更新日志

### 2025-02-01
- ✅ 完成视频生成器 UI 组件
- ✅ 集成多个视频生成模型
- ✅ 支持视频比例、时长、模式选择
- ✅ 支持参考图片上传
- ✅ 自动添加音效功能
- ✅ 完整的 API 对接（可灵、阿里云、火山引擎）

