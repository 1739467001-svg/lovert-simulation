# Lovart.ai Mockup 功能完整实现

## 概述

Lovart.ai Mockup 是一个基于 AI 智能体的所见即所得贴图系统，通过对话式交互和拖拽操作实现专业级产品效果图生成。

## 核心技术架构

### 1. 技术栈

- **主体模型**: 支持多种 AI 模型（Nano Banana Pro、Volcengine、OpenAI 等）
- **核心引擎**: MCoT (Mind Chain of Thought) 推理系统
- **渲染技术**: 物理渲染引擎（PBR），模拟光线与材质交互
- **交互框架**: 基于 Canvas + Konva 的图层系统

### 2. 功能分层

```
┌─────────────────────────────────────┐
│         前端交互层 (UI Layer)        │
│  - 拖拽系统  - 实时预览  - 控制面板   │
├─────────────────────────────────────┤
│         智能处理层 (AI Layer)        │
│  - 透视计算  - 材质匹配  - 光影合成   │
├─────────────────────────────────────┤
│         渲染输出层 (Render Layer)    │
│  - 3D空间重建  - 纹理映射  - 后期优化 │
└─────────────────────────────────────┘
```

## 核心模块

### 1. 类型定义 (`lib/ai/mockup/types.ts`)

定义了完整的类型系统：
- `SurfaceType`: 表面类型（平面、圆柱、球面、复杂）
- `MaterialType`: 材质类型（纸张、陶瓷、玻璃等）
- `MockupConfig`: Mockup 配置
- `MockupResult`: 生成结果
- `MCoTStep`: 推理步骤

### 2. 表面检测 (`lib/ai/mockup/surface-detector.ts`)

**功能**:
- 深度估计
- 边缘检测
- 法线计算
- 3D 重建
- 表面分类
- 材质识别

**关键函数**:
```typescript
detectSurfaces(imageUrl: string): Promise<SurfaceDetectionResult>
getMaterialPreset(type: MaterialType): MaterialProperties
```

### 3. 透视变换引擎 (`lib/ai/mockup/perspective-engine.ts`)

**功能**:
- 计算透视变换矩阵
- 平面/圆柱/球面变换
- UV 映射
- 消失点检测

**关键函数**:
```typescript
calculatePerspectiveMatrix(surface, designSize): PerspectiveMatrix
applyPerspectiveTransform(designImage, matrix, surface): Promise<string>
```

### 4. 光影渲染引擎 (`lib/ai/mockup/lighting-engine.ts`)

**功能**:
- 光照分析
- 材质纹理应用
- 环境光遮蔽
- 投射阴影计算
- 色温调整

**关键函数**:
```typescript
analyzeLighting(imageUrl: string): Promise<LightingInfo>
applyLighting(designImage, lighting, material): Promise<string>
calculateCastShadow(designBounds, lighting, surface): ShadowInfo
```

### 5. MCoT 推理引擎 (`lib/ai/mockup/mcot-engine.ts`)

**推理流程**:
1. **解析意图**: 识别主体、目标、任务
2. **知识检索**: 获取材质、光照、表面知识
3. **物理模拟**: 执行透视、材质、光照计算
4. **质量评估**: 检查边缘、光影、透视准确度
5. **优化建议**: 生成改进建议

**关键类**:
```typescript
class MCoTEngine {
    async execute(config: MockupConfig): Promise<ReasoningResult>
    getSteps(): MCoTStep[]
}
```

### 6. 核心服务 (`lib/ai/mockup/index.ts`)

**主要函数**:
```typescript
// 单个 Mockup 生成
generateMockup(config: MockupConfig): Promise<MockupResult>

// 批量生成
generateBatchMockup(config: BatchMockupConfig): Promise<MockupResult[]>

// 表面检测
detectMockupSurfaces(imageUrl: string): Promise<SurfaceDetectionResult>

// 快速预览
generateQuickPreview(designImage, targetImage, position, size): Promise<string>
```

## 前端组件

### 1. Mockup 控制面板 (`components/editor/mockup-control-panel.tsx`)

**功能**:
- 材质选择（9种预设）
- 质量选择（草稿/标准/高清/4K）
- AI 智能检测开关
- 自定义提示词
- 实时状态显示

**使用方式**:
```tsx
<MockupControlPanel
    isOpen={isMockupPanelOpen}
    onClose={() => setIsMockupPanelOpen(false)}
/>
```

### 2. Canvas 集成 (`components/editor/chat-canvas.tsx`)

**拖拽交互流程**:
1. 用户点击图层上的 "Mockup" 按钮
2. 打开控制面板，配置参数
3. 点击"开始贴图"进入 Mockup 模式
4. 画布显示高亮区域和吸附网格
5. 拖拽设计图到目标区域
6. 松开鼠标，自动触发 AI 渲染
7. 显示处理进度和最终结果

**关键状态**:
```typescript
mockupState: 'idle' | 'mockup_mode' | 'processing' | 'adjusted'
mockupTargetId: string | null
mockupConfig: { material, quality, autoDetect, customPrompt }
```

### 3. Context Toolbar 集成 (`components/editor/context-toolbar.tsx`)

在图层选中时显示 Mockup 按钮，点击后打开控制面板。

## API 路由

### POST /api/mockup

**Actions**:

1. **generate** - 生成单个 Mockup
```json
{
    "action": "generate",
    "designImage": "base64 or url",
    "targetImage": "base64 or url",
    "position": { "x": 0.3, "y": 0.3 },
    "size": { "width": 0.4, "height": 0.4 },
    "autoDetect": true,
    "material": "paper",
    "quality": "standard",
    "customPrompt": "增强光泽效果"
}
```

2. **batch** - 批量生成
```json
{
    "action": "batch",
    "designs": ["url1", "url2"],
    "scenes": ["url3", "url4"],
    "baseConfig": { ... }
}
```

3. **detect** - 表面检测
```json
{
    "action": "detect",
    "imageUrl": "url"
}
```

4. **preview** - 快速预览
```json
{
    "action": "preview",
    "designImage": "url",
    "targetImage": "url",
    "position": { "x": 0.3, "y": 0.3 },
    "size": { "width": 0.4, "height": 0.4 }
}
```

### GET /api/mockup

**查询参数**:
- `?action=materials` - 获取材质列表
- `?action=qualities` - 获取质量列表
- 无参数 - 获取功能信息

## 使用场景

### 场景 1: 咖啡杯贴图

```typescript
const config: MockupConfig = {
    designImage: 'logo.png',
    targetImage: 'coffee-cup.jpg',
    position: { x: 0.3, y: 0.4 },
    size: { width: 0.4, height: 0.3 },
    autoDetect: true,
    quality: 'high'
}

const result = await generateMockup(config)
// 自动应用：
// - 圆柱体透视变形
// - 纸材质粗糙纹理叠加
// - 顶部光源高光
// - 接触阴影
```

### 场景 2: 批量场景合成

```typescript
const config: BatchMockupConfig = {
    designs: ['logo1.png', 'logo2.png'],
    scenes: ['scene1.jpg', 'scene2.jpg', 'scene3.jpg'],
    baseConfig: {
        position: { x: 0.3, y: 0.3 },
        size: { width: 0.4, height: 0.4 },
        autoDetect: true,
        quality: 'standard'
    }
}

const results = await generateBatchMockup(config)
// 生成 2 × 3 = 6 张效果图
```

### 场景 3: 复杂物体贴图

对于不规则物体（礼盒、褶皱帆布袋）：
- 使用深度图 + 法线图精确重建 3D 表面
- 基于物理的 UV 展开算法
- 智能填充拉伸区域（Inpainting）

## 性能优化

### 1. 前端优化
- **Web Worker**: AI 计算放到后台线程
- **Canvas 分层渲染**: 静态背景与动态图层分离
- **LOD**: 拖拽时显示低分辨率预览

### 2. 后端优化
- **模型量化**: INT8 量化加速推理
- **缓存机制**: 相同材质/光照条件的渲染结果缓存
- **GPU 加速**: 使用 CUDA 并行计算
- **异步队列**: 批量任务使用消息队列

### 3. 用户体验优化
- **渐进式加载**: 先显示低质量结果，逐步增强
- **操作撤销**: 支持 50 步历史记录
- **智能提示**: 根据设计元素推荐最佳贴图位置

## 创新亮点

| 特性 | 传统 PS 方式 | Lovart Mockup |
|------|-------------|---------------|
| 操作门槛 | 需掌握智能对象、扭曲工具 | 拖拽即可完成 |
| 处理时间 | 10-30 分钟/张 | 5-10 秒/张 |
| 真实感 | 依赖人工调整光影 | AI 自动物理渲染 |
| 批量能力 | 手动重复操作 | 一键批量生成 |
| 学习成本 | 数周至数月 | 零基础上手 |

## 核心创新

将 **3D 几何重建**、**物理渲染**、**材质识别** 三大技术封装为对话式交互，使非专业用户也能获得专业级效果。

## 开发者集成

### 安装依赖

```bash
npm install
```

### 环境变量

```env
# AI 模型配置
OPENAI_API_KEY=your_key
VOLCENGINE_ACCESS_KEY=your_key
VOLCENGINE_SECRET_KEY=your_key

# 存储配置
OSS_ACCESS_KEY=your_key
OSS_SECRET_KEY=your_key
```

### 启动开发服务器

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
npm start
```

## 未来规划

1. **实时协作**: 多人同时编辑 Mockup
2. **3D 预览**: 支持 360° 旋转查看
3. **视频 Mockup**: 支持动态产品视频贴图
4. **AR 预览**: 通过手机摄像头实时预览效果
5. **模板市场**: 预设场景和产品模板库

## 技术支持

- 文档: [https://docs.lovart.ai/mockup](https://docs.lovart.ai/mockup)
- 示例: [https://lovart.ai/examples/mockup](https://lovart.ai/examples/mockup)
- API 参考: [https://api.lovart.ai/docs](https://api.lovart.ai/docs)

## 许可证

MIT License

---

**Lovart.ai** - 让设计更简单，让创意更自由

