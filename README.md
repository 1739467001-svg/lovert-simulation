# Lovart - AI 驱动的设计协作平台

<div align="center">
  <img src="https://via.placeholder.com/800x200/000000/FFFFFF?text=Lovart" alt="Lovart Logo" />
  
  <p align="center">
    <strong>专业级设计工具 + AI 智能助手 = 无限创意可能</strong>
  </p>

  <p align="center">
    <a href="#特性">特性</a> •
    <a href="#快速开始">快速开始</a> •
    <a href="#使用指南">使用指南</a> •
    <a href="#技术栈">技术栈</a> •
    <a href="#贡献">贡献</a>
  </p>
</div>

---

## ✨ 特性

### 🎨 完整的设计工具集
- **多种绘图工具** - 矩形、圆形、三角形、星形等基础形状
- **文本编辑** - 支持多种字体、样式和对齐方式
- **手绘工具** - 铅笔和钢笔工具，自由创作
- **图层管理** - 完整的图层系统，支持分组、锁定、隐藏
- **智能对齐** - 自动对齐和分布功能

### 🤖 AI 智能功能
- **AI 图像生成** - 文本转图像，快速生成设计素材
- **AI 视频生成** - 从静态图像生成动态视频
- **智能画板** - AI 辅助的创意画板
- **图像编辑** - AI 驱动的图像优化和编辑

### ⚡ 高效工作流
- **键盘快捷键** - 全面的快捷键支持，提升工作效率
- **右键菜单** - 快速访问常用功能
- **图层分组** - 组织复杂项目的最佳方式
- **多格式导出** - 支持 PNG、JPG、SVG 等格式

### 🎯 专业功能
- **无限画布** - 自由缩放和平移
- **实时协作** - 多人同时编辑（即将推出）
- **版本历史** - 撤销/重做，永不丢失工作
- **云端同步** - 自动保存，随时随地访问

---

## 🚀 快速开始

### 环境要求
- Node.js 18+ 
- npm 或 yarn
- 现代浏览器（Chrome、Firefox、Safari、Edge）

### 安装

```bash
# 克隆仓库
git clone https://github.com/yourusername/lovart.git

# 进入项目目录
cd lovart

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 `http://localhost:3000` 开始使用！

---

## 📖 使用指南

### 基础操作

#### 1. 创建新项目
- 点击顶部菜单 → 新建项目
- 或使用快捷键 `⌘ N`

#### 2. 添加元素
- 使用左侧工具栏选择工具
- 在画布上点击或拖拽创建元素
- 快捷键：
  - `T` - 文本工具
  - `R` - 矩形工具
  - `C` - 圆形工具

#### 3. 编辑图层
- 选择工具 (`V`) 选中图层
- 拖拽移动，拖拽角落缩放
- 右键打开上下文菜单

#### 4. 图层管理
- 右键菜单 → 图层顺序
- 快捷键：
  - `⌘ ]` - 上移一层
  - `⌘ [` - 下移一层
  - `]` - 移至顶层
  - `[` - 移至底层

#### 5. 图层分组
- 选中多个图层（按住 `Shift` 点击）
- 右键 → 创建编组
- 或使用快捷键 `⌘ G`

#### 6. 导出作品
- 选中要导出的图层
- 右键 → 导出
- 选择格式（PNG/JPG/SVG）

### 高级功能

#### AI 图像生成
1. 点击左侧工具栏的 AI 图像生成器 (`A`)
2. 在画布上拖拽创建生成框
3. 输入提示词
4. 等待 AI 生成图像

#### 智能画板
1. 点击左侧工具栏的智能画板 (`F`)
2. 在画布上创建智能画板
3. 使用 AI 辅助进行创作

#### 图层分组管理
1. 选中多个相关图层
2. 按 `⌘ G` 创建编组
3. 编组可以整体移动、缩放
4. 按 `⌘ G` 解散编组

---

## ⌨️ 键盘快捷键

### 工具切换
| 快捷键 | 功能 |
|--------|------|
| `V` | 选择工具 |
| `H` | 手型工具 |
| `T` | 文字工具 |
| `P` | 铅笔工具 |
| `A` | AI 图像生成器 |
| `F` | 智能画板 |

### 编辑操作
| 快捷键 | 功能 |
|--------|------|
| `⌘ C` | 复制 |
| `⌘ V` | 粘贴 |
| `⌘ D` | 复制对象 |
| `⌘ G` | 创建/解散编组 |
| `Delete` | 删除 |
| `⌘ Z` | 撤销 |
| `⌘ ⇧ Z` | 重做 |

### 图层操作
| 快捷键 | 功能 |
|--------|------|
| `⌘ ]` | 上移一层 |
| `⌘ [` | 下移一层 |
| `]` | 移至顶层 |
| `[` | 移至底层 |
| `⇧ ⌘ H` | 显示/隐藏 |
| `⇧ ⌘ L` | 锁定/解锁 |

### 视图操作
| 快捷键 | 功能 |
|--------|------|
| `⌘ +` | 放大 |
| `⌘ -` | 缩小 |
| `⌘ 0` | 重置缩放 |
| `⌘ /` | 显示快捷键面板 |

**完整快捷键列表**: 按 `⌘ /` 查看

---

## 🛠️ 技术栈

### 前端
- **React 18** - UI 框架
- **Next.js 14** - React 框架
- **TypeScript** - 类型安全
- **Tailwind CSS** - 样式框架
- **Konva.js** - Canvas 渲染引擎

### 状态管理
- **Zustand** - 轻量级状态管理
- **React Hooks** - 组件状态管理

### AI 集成
- **OpenAI API** - GPT 模型
- **Stability AI** - 图像生成
- **Google Gemini** - 多模态 AI

### 后端
- **Next.js API Routes** - API 服务
- **Prisma** - ORM
- **PostgreSQL** - 数据库

---

## 📁 项目结构

```
lovart/
├── app/                      # Next.js 应用目录
│   ├── api/                  # API 路由
│   ├── canvas/               # 画布页面
│   └── home/                 # 主页
├── components/               # React 组件
│   ├── editor/               # 编辑器组件
│   │   ├── left-toolbar.tsx  # 左侧工具栏
│   │   ├── top-bar.tsx       # 顶部菜单
│   │   ├── context-menu.tsx  # 右键菜单
│   │   └── chat-canvas.tsx   # 画布组件
│   └── ui/                   # UI 组件
├── lib/                      # 工具库
│   ├── store/                # 状态管理
│   │   └── canvas-store.ts   # 画布状态
│   ├── hooks/                # 自定义 Hooks
│   │   └── use-keyboard-shortcuts.ts  # 快捷键
│   └── models/               # AI 模型
├── docs/                     # 文档
│   └── FEATURES.md           # 功能文档
└── public/                   # 静态资源
```

---

## 🎯 路线图

### 已完成 ✅
- [x] 完整的绘图工具集
- [x] 图层管理系统
- [x] 键盘快捷键
- [x] 右键上下文菜单
- [x] 图层分组功能
- [x] 多格式导出
- [x] AI 图像生成
- [x] 智能画板

### 进行中 🚧
- [ ] 实时协作功能
- [ ] 版本历史面板
- [ ] 更多 AI 功能
- [ ] 移动端适配

### 计划中 📋
- [ ] 插件系统
- [ ] 模板市场
- [ ] 团队协作
- [ ] API 开放平台

---

## 🤝 贡献

我们欢迎所有形式的贡献！

### 如何贡献
1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 开发指南
- 遵循 TypeScript 最佳实践
- 使用 ESLint 和 Prettier
- 编写清晰的提交信息
- 添加必要的测试

---

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

---

## 📞 联系我们

- **官网**: https://lovart.ai
- **邮箱**: support@lovart.ai
- **Twitter**: [@lovart_ai](https://twitter.com/lovart_ai)
- **Discord**: [加入社区](https://discord.gg/lovart)

---

## 🙏 致谢

感谢所有为 Lovart 做出贡献的开发者和用户！

特别感谢：
- [Konva.js](https://konvajs.org/) - 强大的 Canvas 库
- [Next.js](https://nextjs.org/) - 优秀的 React 框架
- [Tailwind CSS](https://tailwindcss.com/) - 实用的 CSS 框架
- [Zustand](https://github.com/pmndrs/zustand) - 简洁的状态管理

---

<div align="center">
  <p>用 ❤️ 打造</p>
  <p>© 2025 Lovart Team. All rights reserved.</p>
</div>

