import { Locale } from './config'

export type Translations = {
  // Header
  'header.language': string
  'header.notifications': string
  'header.upgrade': string

  // Home Page
  'home.title': string
  'home.subtitle': string
  'home.placeholder': string
  'home.newProject': string
  'home.recentProjects': string
  'home.viewAll': string
  'home.inspiration': string
  'home.noImages': string

  // Categories
  'category.design': string
  'category.branding': string
  'category.illustration': string
  'category.ecommerce': string
  'category.video': string

  // Inspiration Categories
  'inspiration.all': string
  'inspiration.brandDesign': string
  'inspiration.poster': string
  'inspiration.illustration': string
  'inspiration.uiDesign': string
  'inspiration.character': string
  'inspiration.film': string
  'inspiration.product': string
  'inspiration.architecture': string

  // Tooltips
  'tooltip.addImage': string
  'tooltip.inspiration': string
  'tooltip.speedMode': string
  'tooltip.webSearch': string
  'tooltip.modelSelection': string
  'tooltip.send': string

  // Sidebar
  'sidebar.home': string
  'sidebar.projects': string
  'sidebar.profile': string
  'sidebar.info': string

  // Model Selection
  'model.models': string
  'model.auto': string
  'model.default': string
  'model.image': string
  'model.video': string
  'model.3d': string
  'model.commerce': string

  // Model Tab
  'modelTab.image': string
  'modelTab.video': string
  'modelTab.3d': string


  // Canvas Page
  'canvas.untitledProject': string
  'canvas.layers': string
  'canvas.layerPanel': string

  // Layer Panel
  'layerPanel.history': string
  'layerPanel.layers': string
  'layerPanel.blendMode': string
  'layerPanel.opacity': string
  'layerPanel.noHistory': string
  'layerPanel.noLayers': string
  'layerPanel.createGroup': string
  'layerPanel.ungroup': string
  'layerPanel.effects': string
  'layerPanel.deleteLayer': string
  'layerPanel.confirmDelete': string
  'layerPanel.lock': string
  'layerPanel.unlock': string
  'layerPanel.rename': string
  'layerPanel.hide': string
  'layerPanel.show': string
  'layerPanel.confirmDeleteLayer': string
  'layerPanel.effectsApplied': string
  'layerPanel.blendModes.normal': string
  'layerPanel.blendModes.darken': string
  'layerPanel.blendModes.multiply': string
  'layerPanel.blendModes.darkenMode': string
  'layerPanel.blendModes.colorBurn': string
  'layerPanel.blendModes.lighten': string
  'layerPanel.blendModes.screen': string
  'layerPanel.blendModes.lightenMode': string
  'layerPanel.blendModes.colorDodge': string
  'layerPanel.blendModes.contrast': string
  'layerPanel.blendModes.overlay': string
  'layerPanel.blendModes.softLight': string
  'layerPanel.blendModes.hardLight': string
  'layerPanel.blendModes.comparison': string
  'layerPanel.blendModes.difference': string
  'layerPanel.blendModes.exclusion': string
  'layerPanel.blendModes.color': string
  'layerPanel.blendModes.hue': string
  'layerPanel.blendModes.saturation': string
  'layerPanel.blendModes.colorMode': string
  'layerPanel.blendModes.luminosity': string

  // Common
  'common.updatedAt': string
  'common.createdAt': string
  'common.loading': string
  'common.cancel': string
  'common.confirm': string
  'common.save': string
  'common.delete': string
  'common.close': string
  'sidebar.newChat': string
  'sidebar.clearChat': string
  'sidebar.history': string
  'sidebar.share': string
  'sidebar.files': string
  'sidebar.collapse': string
  'sidebar.noConversation': string
  'sidebar.noHistory': string
  'sidebar.noFiles': string

  // Right Sidebar - Welcome
  'sidebar.welcome': string
  'sidebar.welcomeTitle': string
  'sidebar.welcomeDesc': string

  // Right Sidebar - Skills
  'skill.ecommerce': string
  'skill.ecommerceDesc': string
  'skill.ecommercePrompt': string
  'skill.logoDesign': string
  'skill.logoDesignDesc': string
  'skill.logoDesignPrompt': string
  'skill.marketingPoster': string
  'skill.marketingPosterDesc': string
  'skill.marketingPosterPrompt': string
  'skill.socialMedia': string
  'skill.socialMediaDesc': string
  'skill.socialMediaPrompt': string
  'skill.videoStoryboard': string
  'skill.videoStoryboardDesc': string
  'skill.videoStoryboardPrompt': string

  // Right Sidebar - Input
  'input.placeholder': string
  'input.placeholderProcessing': string
  'input.placeholderWithImages': string
  'input.enterDesignNeeds': string
  'input.analyzeImages': string

  // Right Sidebar - Agent
  'agent.universal': string
  'agent.universalDesc': string
  'agent.imageGenerator': string
  'agent.imageGeneratorDesc': string
  'agent.videoGenerator': string
  'agent.videoGeneratorDesc': string

  // Right Sidebar - Modes
  'mode.speedMode': string
  'mode.deepThinking': string
  'mode.webSearch': string

  // Right Sidebar - Upload
  'upload.maxImages': string
  'upload.analyzing': string
  'upload.markedArea': string
  'upload.customize': string

  // Right Sidebar - Messages
  'message.thinking': string
  'message.stopped': string
  'message.error': string
  'message.retry': string
  'message.generationStopped': string

  // Right Sidebar - Confirm
  'confirm.clearChat': string
  'confirm.clearChatDesc': string

  // Left Toolbar
  'toolbar.select': string
  'toolbar.hand': string
  'toolbar.mark': string
  'toolbar.new': string
  'toolbar.uploadImage': string
  'toolbar.uploadVideo': string
  'toolbar.smartCanvas': string
  'toolbar.rectangle': string
  'toolbar.circle': string
  'toolbar.triangle': string
  'toolbar.star': string
  'toolbar.bubble': string
  'toolbar.leftArrow': string
  'toolbar.rightArrow': string
  'toolbar.pencil': string
  'toolbar.pen': string
  'toolbar.text': string
  'toolbar.imageGenerator': string
  'toolbar.videoGenerator': string
  'toolbar.shape': string
  'toolbar.shapeText': string
  'toolbar.uploadedImage': string
  'toolbar.uploadedVideo': string

  // Model Descriptions
  'model.geminiFlashImageDesc': string
  'model.nanoBananaDesc': string
  'model.seedreamDesc': string
  'model.fluxDesc': string
  'model.qwenImageMaxDesc': string
  'model.doubaoSeedreamDesc': string
  'model.klingImageO1Desc': string
  'model.klingMultiRefDesc': string
  'model.klingV21Desc': string
  'model.klingV2Desc': string
  'model.klingV15Desc': string
  'model.klingVideoO1Desc': string
  'model.doubaoVideoDesc': string
  'model.veo31Desc': string
  'model.sora2ProDesc': string
  'model.veo31FastDesc': string
  'model.doubaoVideo2Desc': string
  'model.klingV26Desc': string
  'model.klingV25TurboDesc': string
  'model.klingV21MasterDesc': string
  'model.doubao3dDesc': string

  // Message Bubble Actions & Status
  'message.copy': string
  'message.copyContent': string // Distinct from 'message.copy' ? 'message.copy' exists in translations.ts but maybe for generic copy
  'message.downloadImage': string
  'message.downloadVideo': string
  'message.downloadModel': string
  'message.conversationId': string
  'message.copyId': string
  'message.modelGenerated': string
  'message.analyzing': string
  'message.imageGenerating': string
  'message.videoGenerating': string
  'message.modelGenerating': string
  'message.usingModel': string
  'message.generatingVideo': string // distinct from videoGenerating? videoGenerating is Title, generatingVideo is "generating video..." action text
  'message.generating3d': string
  'message.resend': string
  'message.copied': string
}

export const translations: Record<Locale, Translations> = {
  'zh-CN': {
    // Header
    'header.language': '简体中文',
    'header.notifications': '通知',
    'header.upgrade': '升级',

    // Home Page
    'home.title': 'Lovart 让设计更简单',
    'home.subtitle': '懂你的设计代理，帮你搞定一切',
    'home.placeholder': '让 Lovart 设计一张美丽的婚礼海报',
    'home.newProject': '新建项目',
    'home.recentProjects': '最近项目',
    'home.viewAll': '查看全部',
    'home.inspiration': '灵感发现',
    'home.noImages': '暂无图片',

    // Categories
    'category.design': '设计',
    'category.branding': '品牌',
    'category.illustration': '插画',
    'category.ecommerce': '电商',
    'category.video': '视频',

    // Inspiration Categories
    'inspiration.all': '全部',
    'inspiration.brandDesign': '品牌设计',
    'inspiration.poster': '海报与广告',
    'inspiration.illustration': '插画',
    'inspiration.uiDesign': 'UI设计',
    'inspiration.character': '角色设计',
    'inspiration.film': '影片与分镜',
    'inspiration.product': '产品设计',
    'inspiration.architecture': '建筑设计',

    // Tooltips
    'tooltip.addImage': '添加图片',
    'tooltip.inspiration': '灵感',
    'tooltip.speedMode': '极速模式',
    'tooltip.webSearch': '联网搜索',
    'tooltip.modelSelection': '模型选择',
    'tooltip.send': '发送',

    // Sidebar
    'sidebar.home': '首页',
    'sidebar.projects': '项目',
    'sidebar.profile': '个人',
    'sidebar.info': '信息',

    // Model Selection
    'model.models': '模型',
    'model.auto': '自动',
    'model.default': '默认',
    'model.image': '图片',
    'model.video': '视频',
    'model.3d': '3D',
    'model.commerce': '电商',

    // Model Tab
    'modelTab.image': '图片',
    'modelTab.video': '视频',
    'modelTab.3d': '3D',


    // Canvas Page
    'canvas.untitledProject': 'Untitled Project',
    'canvas.layers': '图层',
    'canvas.layerPanel': '图层面板',

    // Layer Panel
    'layerPanel.history': '历史记录',
    'layerPanel.layers': '图层',
    'layerPanel.blendMode': '混合模式',
    'layerPanel.opacity': '不透明度',
    'layerPanel.noHistory': '暂无历史记录',
    'layerPanel.noLayers': '暂无图层',
    'layerPanel.createGroup': '创建组',
    'layerPanel.ungroup': '解散组',
    'layerPanel.effects': '图层效果',
    'layerPanel.deleteLayer': '删除图层',
    'layerPanel.confirmDelete': '确定要删除选中的图层吗？',
    'layerPanel.lock': '锁定',
    'layerPanel.unlock': '解锁',
    'layerPanel.rename': '重命名',
    'layerPanel.hide': '隐藏',
    'layerPanel.show': '显示',
    'layerPanel.confirmDeleteLayer': '确定要删除这个图层吗？',
    'layerPanel.effectsApplied': '已应用效果',
    'layerPanel.blendModes.normal': '正常',
    'layerPanel.blendModes.darken': '变暗',
    'layerPanel.blendModes.multiply': '正片叠底',
    'layerPanel.blendModes.darkenMode': '变暗',
    'layerPanel.blendModes.colorBurn': '颜色加深',
    'layerPanel.blendModes.lighten': '变亮',
    'layerPanel.blendModes.screen': '滤色',
    'layerPanel.blendModes.lightenMode': '变亮',
    'layerPanel.blendModes.colorDodge': '颜色减淡',
    'layerPanel.blendModes.contrast': '对比',
    'layerPanel.blendModes.overlay': '叠加',
    'layerPanel.blendModes.softLight': '柔光',
    'layerPanel.blendModes.hardLight': '强光',
    'layerPanel.blendModes.comparison': '比较',
    'layerPanel.blendModes.difference': '差值',
    'layerPanel.blendModes.exclusion': '排除',
    'layerPanel.blendModes.color': '色彩',
    'layerPanel.blendModes.hue': '色相',
    'layerPanel.blendModes.saturation': '饱和度',
    'layerPanel.blendModes.colorMode': '颜色',
    'layerPanel.blendModes.luminosity': '明度',

    // Common
    'common.updatedAt': '更新于',
    'common.createdAt': '创建于',
    'common.loading': '加载中...',
    'common.cancel': '取消',
    'common.confirm': '确认',
    'common.save': '保存',
    'common.delete': '删除',
    'common.close': '关闭',

    // Right Sidebar - Header
    'sidebar.newChat': '新建对话',
    'sidebar.clearChat': '清空对话',
    'sidebar.history': '历史对话',
    'sidebar.share': '分享',
    'sidebar.files': '文件列表',
    'sidebar.collapse': '收起',
    'sidebar.noConversation': '暂无对话可新建',
    'sidebar.noHistory': '暂无历史对话',
    'sidebar.noFiles': '暂无文件可查看',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi，我是你的AI设计师\n让我们开始今天的创作吧！',
    'sidebar.welcomeTitle': '试试这些 Lovart Skills',
    'sidebar.welcomeDesc': '我们将行业最佳实践封装为Skills，只需输入简单的需求，即刻实现专业产出。',

    // Right Sidebar - Skills
    'skill.ecommerce': '电商产品主图生成',
    'skill.ecommerceDesc': '专注电商创作',
    'skill.ecommercePrompt': '为我的产品生成专业的电商主图，包括白底图、场景图和详情页',
    'skill.logoDesign': 'Logo 品牌设计',
    'skill.logoDesignDesc': '品牌标识设计',
    'skill.logoDesignPrompt': '设计一套完整的品牌视觉识别系统，包括 Logo、配色方案和字体规范',
    'skill.marketingPoster': '营销海报设计',
    'skill.marketingPosterDesc': '营销物料制作',
    'skill.marketingPosterPrompt': '创建专业的营销海报，包括促销海报、活动宣传和产品推广',
    'skill.socialMedia': '社交媒体素材',
    'skill.socialMediaDesc': '社交媒体内容',
    'skill.socialMediaPrompt': '为社交媒体设计一套视觉素材，包括封面图、帖子模板和故事模板',
    'skill.videoStoryboard': '视频故事板',
    'skill.videoStoryboardDesc': '视频脚本规划',
    'skill.videoStoryboardPrompt': '创建视频故事板，用于短视频、广告或动画项目的前期规划',

    // Right Sidebar - Input
    'input.placeholder': '请输入你的设计需求',
    'input.placeholderProcessing': 'AI 正在思考并生成中...',
    'input.placeholderWithImages': '描述您希望 AI 如何分析这些图片...',
    'input.enterDesignNeeds': '请输入你的设计需求',
    'input.analyzeImages': '请分析这些图片',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': '通用智能助手',
    'agent.imageGenerator': '图像生成器',
    'agent.imageGeneratorDesc': '专注图像创作',
    'agent.videoGenerator': '视频生成器',
    'agent.videoGeneratorDesc': '专注视频制作',

    // Right Sidebar - Modes
    'mode.speedMode': '极速模式',
    'mode.deepThinking': '深度思考',
    'mode.webSearch': '联网搜索',

    // Right Sidebar - Upload
    'upload.maxImages': '最多上传 5 张图片',
    'upload.analyzing': '分析中...',
    'upload.markedArea': '标记区域',
    'upload.customize': '自定义',

    // Right Sidebar - Messages
    'message.thinking': '思考中...',
    'message.stopped': '生成已停止',
    'message.error': '处理过程中出现错误，请重试。',
    'message.retry': '重试',
    'message.generationStopped': '生成已停止',

    // Right Sidebar - Confirm
    'confirm.clearChat': '确定要清空当前对话吗？此操作无法撤销。',
    'confirm.clearChatDesc': '清空对话',

    // Left Toolbar
    'toolbar.select': '选择',
    'toolbar.hand': '平移画布',
    'toolbar.mark': '标记',
    'toolbar.new': '新增',
    'toolbar.uploadImage': '上传图片',
    'toolbar.uploadVideo': '上传视频',
    'toolbar.smartCanvas': '智能画板',
    'toolbar.rectangle': '矩形',
    'toolbar.circle': '圆形',
    'toolbar.triangle': '三角形',
    'toolbar.star': '星形',
    'toolbar.bubble': '对话框',
    'toolbar.leftArrow': '左箭头',
    'toolbar.rightArrow': '右箭头',
    'toolbar.pencil': '铅笔',
    'toolbar.pen': '钢笔',
    'toolbar.text': '文字',
    'toolbar.imageGenerator': '图片生成器',
    'toolbar.videoGenerator': '视频生成器',
    'toolbar.shape': '形状',
    'toolbar.shapeText': '形状文本',
    'toolbar.uploadedImage': '上传图片',
    'toolbar.uploadedVideo': '上传视频',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - 高质量图像生成',
    'model.nanoBananaDesc': '最高质量图像生成，支持4K精细画质 - 在问 AI',
    'model.seedreamDesc': 'Seedream 4.0 最新版 - 电影级视觉效果 - 在问 AI',
    'model.fluxDesc': 'FLUX 系列顶级模型 - 极致写实与构图 - 在问 AI',
    'model.qwenImageMaxDesc': 'Alibaba 最专业的设计模型',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 最新版 - 火山引擎绘图',
    'model.klingImageO1Desc': '可灵 Omni-Image (O1) - 多模态智能生成',
    'model.klingMultiRefDesc': '可灵多图参考生图 - 最多4张主体图',
    'model.klingV21Desc': '可灵 V2.1 - 最新版本',
    'model.klingV2Desc': '可灵 V2 - 高质量生成',
    'model.klingV15Desc': '可灵 V1.5 - 支持角色参考',
    'model.klingVideoO1Desc': '可灵 Omni-Video (O1) - 多模态视频生成',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro 最新版 - 有声视频生成',
    'model.veo31Desc': 'Google 最新 Veo 3.1 视频模型 - 在问 AI',
    'model.sora2ProDesc': 'OpenAI 最新 Sora 2 视频模型 - 在问 AI',
    'model.veo31FastDesc': 'Google Veo 3.1 极速版 - 在问 AI',
    'model.doubaoVideo2Desc': '字节跳动最新视频模型',
    'model.klingV26Desc': '可灵 V2.6 - 文生视频（支持声音）',
    'model.klingV25TurboDesc': '可灵 V2.5 Turbo - 快速文生视频',
    'model.klingV21MasterDesc': '可灵 V2.1 Master - 高质量文生视频',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 最新版 - 图像转3D',

    // Message Bubble Actions & Status
    'message.copy': '复制',
    'message.copyContent': '复制内容',
    'message.downloadImage': '下载图片',
    'message.downloadVideo': '下载视频',
    'message.downloadModel': '下载模型',
    'message.conversationId': '对话 ID',
    'message.copyId': '复制对话 ID',
    'message.modelGenerated': '3D 模型已生成',
    'message.analyzing': '正在分析您的请求...',
    'message.imageGenerating': '设计图生成中',
    'message.videoGenerating': '视频生成中',
    'message.modelGenerating': '3D模型生成中',
    'message.usingModel': '使用',
    'message.generatingVideo': '生成视频...',
    'message.generating3d': '生成3D模型...',
    'message.resend': '重新发送',
    'message.copied': '已复制',
  },

  'zh-TW': {
    // Header
    'header.language': '繁體中文',
    'header.notifications': '通知',
    'header.upgrade': '升級',

    // Home Page
    'home.title': 'Lovart 讓設計更簡單',
    'home.subtitle': '懂你的設計代理，幫你搞定一切',
    'home.placeholder': '讓 Lovart 設計一張美麗的婚禮海報',
    'home.newProject': '新建項目',
    'home.recentProjects': '最近項目',
    'home.viewAll': '查看全部',
    'home.inspiration': '靈感發現',
    'home.noImages': '暫無圖片',

    // Categories
    'category.design': '設計',
    'category.branding': '品牌',
    'category.illustration': '插畫',
    'category.ecommerce': '電商',
    'category.video': '視頻',

    // Inspiration Categories
    'inspiration.all': '全部',
    'inspiration.brandDesign': '品牌設計',
    'inspiration.poster': '海報與廣告',
    'inspiration.illustration': '插畫',
    'inspiration.uiDesign': 'UI設計',
    'inspiration.character': '角色設計',
    'inspiration.film': '影片與分鏡',
    'inspiration.product': '產品設計',
    'inspiration.architecture': '建築設計',

    // Tooltips
    'tooltip.addImage': '添加圖片',
    'tooltip.inspiration': '靈感',
    'tooltip.speedMode': '極速模式',
    'tooltip.webSearch': '聯網搜索',
    'tooltip.modelSelection': '模型選擇',
    'tooltip.send': '發送',

    // Sidebar
    'sidebar.home': '首頁',
    'sidebar.projects': '項目',
    'sidebar.profile': '個人',
    'sidebar.info': '信息',

    // Model Selection
    'model.models': '模型',
    'model.auto': '自動',
    'model.default': '默認',
    'model.image': '圖片',
    'model.video': '視頻',
    'model.3d': '3D',
    'model.commerce': '電商',

    // Model Tab
    'modelTab.image': '圖片',
    'modelTab.video': '視頻',
    'modelTab.3d': '3D',


    // Canvas Page
    'canvas.untitledProject': 'Untitled Project',
    'canvas.layers': '圖層',
    'canvas.layerPanel': '圖層面板',

    // Layer Panel
    'layerPanel.history': '歷史記錄',
    'layerPanel.layers': '圖層',
    'layerPanel.blendMode': '混合模式',
    'layerPanel.opacity': '不透明度',
    'layerPanel.noHistory': '暫無歷史記錄',
    'layerPanel.noLayers': '暫無圖層',
    'layerPanel.createGroup': '創建組',
    'layerPanel.ungroup': '解散組',
    'layerPanel.effects': '圖層效果',
    'layerPanel.deleteLayer': '刪除圖層',
    'layerPanel.confirmDelete': '確定要刪除選中的圖層嗎？',
    'layerPanel.lock': '鎖定',
    'layerPanel.unlock': '解鎖',
    'layerPanel.rename': '重命名',
    'layerPanel.hide': '隱藏',
    'layerPanel.show': '顯示',
    'layerPanel.confirmDeleteLayer': '確定要刪除這個圖層嗎？',
    'layerPanel.effectsApplied': '已應用效果',
    'layerPanel.blendModes.normal': '正常',
    'layerPanel.blendModes.darken': '變暗',
    'layerPanel.blendModes.multiply': '正片疊底',
    'layerPanel.blendModes.darkenMode': '變暗',
    'layerPanel.blendModes.colorBurn': '顏色加深',
    'layerPanel.blendModes.lighten': '變亮',
    'layerPanel.blendModes.screen': '濾色',
    'layerPanel.blendModes.lightenMode': '變亮',
    'layerPanel.blendModes.colorDodge': '顏色減淡',
    'layerPanel.blendModes.contrast': '對比',
    'layerPanel.blendModes.overlay': '疊加',
    'layerPanel.blendModes.softLight': '柔光',
    'layerPanel.blendModes.hardLight': '強光',
    'layerPanel.blendModes.comparison': '比較',
    'layerPanel.blendModes.difference': '差值',
    'layerPanel.blendModes.exclusion': '排除',
    'layerPanel.blendModes.color': '色彩',
    'layerPanel.blendModes.hue': '色相',
    'layerPanel.blendModes.saturation': '飽和度',
    'layerPanel.blendModes.colorMode': '顏色',
    'layerPanel.blendModes.luminosity': '明度',

    // Common
    'common.updatedAt': '更新於',
    'common.createdAt': '創建於',
    'common.loading': '加載中...',
    'common.cancel': '取消',
    'common.confirm': '確認',
    'common.save': '保存',
    'common.delete': '刪除',
    'common.close': '關閉',

    // Right Sidebar - Header
    'sidebar.newChat': '新建對話',
    'sidebar.clearChat': '清空對話',
    'sidebar.history': '歷史對話',
    'sidebar.share': '分享',
    'sidebar.files': '文件列表',
    'sidebar.collapse': '收起',
    'sidebar.noConversation': '暫無對話可新建',
    'sidebar.noHistory': '暫無歷史對話',
    'sidebar.noFiles': '暫無文件可查看',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi，我是你的AI設計師\n讓我們開始今天的創作吧！',
    'sidebar.welcomeTitle': '試試這些 Lovart Skills',
    'sidebar.welcomeDesc': '我們將行業最佳實踐封裝為Skills，只需輸入簡單的需求，即刻實現專業產出。',

    // Right Sidebar - Skills
    'skill.ecommerce': '電商產品主圖生成',
    'skill.ecommerceDesc': '專注電商創作',
    'skill.ecommercePrompt': '為我的產品生成專業的電商主圖，包括白底圖、場景圖和詳情頁',
    'skill.logoDesign': 'Logo 品牌設計',
    'skill.logoDesignDesc': '品牌標識設計',
    'skill.logoDesignPrompt': '設計一套完整的品牌視覺識別系統，包括 Logo、配色方案和字體規範',
    'skill.marketingPoster': '營銷海報設計',
    'skill.marketingPosterDesc': '營銷物料製作',
    'skill.marketingPosterPrompt': '創建專業的營銷海報，包括促銷海報、活動宣傳和產品推廣',
    'skill.socialMedia': '社交媒體素材',
    'skill.socialMediaDesc': '社交媒體內容',
    'skill.socialMediaPrompt': '為社交媒體設計一套視覺素材，包括封面圖、帖子模板和故事模板',
    'skill.videoStoryboard': '視頻故事板',
    'skill.videoStoryboardDesc': '視頻腳本規劃',
    'skill.videoStoryboardPrompt': '創建視頻故事板，用於短視頻、廣告或動畫項目的前期規劃',

    // Right Sidebar - Input
    'input.placeholder': '請輸入你的設計需求',
    'input.placeholderProcessing': 'AI 正在思考並生成中...',
    'input.placeholderWithImages': '描述您希望 AI 如何分析這些圖片...',
    'input.enterDesignNeeds': '請輸入你的設計需求',
    'input.analyzeImages': '請分析這些圖片',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': '通用智能助手',
    'agent.imageGenerator': '圖像生成器',
    'agent.imageGeneratorDesc': '專注圖像創作',
    'agent.videoGenerator': '視頻生成器',
    'agent.videoGeneratorDesc': '專注視頻製作',

    // Right Sidebar - Modes
    'mode.speedMode': '極速模式',
    'mode.deepThinking': '深度思考',
    'mode.webSearch': '聯網搜索',

    // Right Sidebar - Upload
    'upload.maxImages': '最多上傳 5 張圖片',
    'upload.analyzing': '分析中...',
    'upload.markedArea': '標記區域',
    'upload.customize': '自定義',

    // Right Sidebar - Messages
    'message.thinking': '思考中...',
    'message.stopped': '生成已停止',
    'message.error': '處理過程中出現錯誤，請重試。',
    'message.retry': '重試',
    'message.generationStopped': '生成已停止',

    // Right Sidebar - Confirm
    'confirm.clearChat': '確定要清空當前對話嗎？此操作無法撤銷。',
    'confirm.clearChatDesc': '清空對話',

    // Left Toolbar
    'toolbar.select': '選擇',
    'toolbar.hand': '平移畫布',
    'toolbar.mark': '標記',
    'toolbar.new': '新增',
    'toolbar.uploadImage': '上傳圖片',
    'toolbar.uploadVideo': '上傳視頻',
    'toolbar.smartCanvas': '智能畫板',
    'toolbar.rectangle': '矩形',
    'toolbar.circle': '圓形',
    'toolbar.triangle': '三角形',
    'toolbar.star': '星形',
    'toolbar.bubble': '對話框',
    'toolbar.leftArrow': '左箭頭',
    'toolbar.rightArrow': '右箭頭',
    'toolbar.pencil': '鉛筆',
    'toolbar.pen': '鋼筆',
    'toolbar.text': '文字',
    'toolbar.imageGenerator': '圖片生成器',
    'toolbar.videoGenerator': '視頻生成器',
    'toolbar.shape': '形狀',
    'toolbar.shapeText': '形狀文本',
    'toolbar.uploadedImage': '上傳圖片',
    'toolbar.uploadedVideo': '上傳視頻',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - 高品質圖像生成',
    'model.nanoBananaDesc': '最高品質圖像生成，支援4K精細畫質 - 在問 AI',
    'model.seedreamDesc': 'Seedream 4.0 最新版 - 電影級視覺效果 - 在問 AI',
    'model.fluxDesc': 'FLUX 系列頂級模型 - 極致寫實與構圖 - 在問 AI',
    'model.qwenImageMaxDesc': 'Alibaba 最專業的設計模型',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 最新版 - 火山引擎繪圖',
    'model.klingImageO1Desc': '可靈 Omni-Image (O1) - 多模態智能生成',
    'model.klingMultiRefDesc': '可靈多圖參考生圖 - 最多4張主體圖',
    'model.klingV21Desc': '可靈 V2.1 - 最新版本',
    'model.klingV2Desc': '可靈 V2 - 高品質生成',
    'model.klingV15Desc': '可靈 V1.5 - 支援角色參考',
    'model.klingVideoO1Desc': '可靈 Omni-Video (O1) - 多模態視頻生成',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro 最新版 - 有聲視頻生成',
    'model.veo31Desc': 'Google 最新 Veo 3.1 視頻模型 - 在問 AI',
    'model.sora2ProDesc': 'OpenAI 最新 Sora 2 視頻模型 - 在問 AI',
    'model.veo31FastDesc': 'Google Veo 3.1 極速版 - 在問 AI',
    'model.doubaoVideo2Desc': '字節跳動最新視頻模型',
    'model.klingV26Desc': '可靈 V2.6 - 文生視頻（支援聲音）',
    'model.klingV25TurboDesc': '可靈 V2.5 Turbo - 快速文生視頻',
    'model.klingV21MasterDesc': '可靈 V2.1 Master - 高品質文生視頻',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 最新版 - 圖像轉3D',

    // Message Bubble Actions & Status
    'message.copy': '複製',
    'message.copyContent': '複製內容',
    'message.downloadImage': '下載圖片',
    'message.downloadVideo': '下載視頻',
    'message.downloadModel': '下載模型',
    'message.conversationId': '對話 ID',
    'message.copyId': '複製對話 ID',
    'message.modelGenerated': '3D 模型已生成',
    'message.analyzing': '正在分析您的請求...',
    'message.imageGenerating': '設計圖生成中',
    'message.videoGenerating': '視頻生成中',
    'message.modelGenerating': '3D模型生成中',
    'message.usingModel': '使用',
    'message.generatingVideo': '生成視頻...',
    'message.generating3d': '生成3D模型...',
    'message.resend': '重新發送',
    'message.copied': '已複製',
  },

  'en': {
    // Header
    'header.language': 'English',
    'header.notifications': 'Notifications',
    'header.upgrade': 'Upgrade',

    // Home Page
    'home.title': 'Lovart Makes Design Simple',
    'home.subtitle': 'Your design agent that understands you',
    'home.placeholder': 'Let Lovart design a beautiful wedding poster',
    'home.newProject': 'New Project',
    'home.recentProjects': 'Recent Projects',
    'home.viewAll': 'View All',
    'home.inspiration': 'Inspiration',
    'home.noImages': 'No Images',

    // Categories
    'category.design': 'Design',
    'category.branding': 'Branding',
    'category.illustration': 'Illustration',
    'category.ecommerce': 'E-Commerce',
    'category.video': 'Video',

    // Inspiration Categories
    'inspiration.all': 'All',
    'inspiration.brandDesign': 'Brand Design',
    'inspiration.poster': 'Poster & Ads',
    'inspiration.illustration': 'Illustration',
    'inspiration.uiDesign': 'UI Design',
    'inspiration.character': 'Character Design',
    'inspiration.film': 'Film & Storyboard',
    'inspiration.product': 'Product Design',
    'inspiration.architecture': 'Architecture',

    // Tooltips
    'tooltip.addImage': 'Add Image',
    'tooltip.inspiration': 'Inspiration',
    'tooltip.speedMode': 'Speed Mode',
    'tooltip.webSearch': 'Web Search',
    'tooltip.modelSelection': 'Model Selection',
    'tooltip.send': 'Send',

    // Sidebar
    'sidebar.home': 'Home',
    'sidebar.projects': 'Projects',
    'sidebar.profile': 'Profile',
    'sidebar.info': 'Info',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': 'Auto',
    'model.image': 'Image',
    'model.video': 'Video',
    'model.3d': '3D',
    'model.commerce': 'Commerce',

    // Model Tab
    'modelTab.image': 'Image',
    'modelTab.video': 'Video',
    'modelTab.3d': '3D',


    // Canvas Page
    'canvas.untitledProject': 'Untitled Project',
    'canvas.layers': 'Layers',
    'canvas.layerPanel': 'Layer Panel',

    // Layer Panel
    'layerPanel.history': 'History',
    'layerPanel.layers': 'Layers',
    'layerPanel.blendMode': 'Blend Mode',
    'layerPanel.opacity': 'Opacity',
    'layerPanel.noHistory': 'No history available',
    'layerPanel.noLayers': 'No layers',
    'layerPanel.createGroup': 'Create Group',
    'layerPanel.ungroup': 'Ungroup',
    'layerPanel.effects': 'Layer Effects',
    'layerPanel.deleteLayer': 'Delete Layer',
    'layerPanel.confirmDelete': 'Are you sure you want to delete the selected layers?',
    'layerPanel.lock': 'Lock',
    'layerPanel.unlock': 'Unlock',
    'layerPanel.rename': 'Rename',
    'layerPanel.hide': 'Hide',
    'layerPanel.show': 'Show',
    'layerPanel.confirmDeleteLayer': 'Are you sure you want to delete this layer?',
    'layerPanel.effectsApplied': 'Effects applied',
    'layerPanel.blendModes.normal': 'Normal',
    'layerPanel.blendModes.darken': 'Darken',
    'layerPanel.blendModes.multiply': 'Multiply',
    'layerPanel.blendModes.darkenMode': 'Darken',
    'layerPanel.blendModes.colorBurn': 'Color Burn',
    'layerPanel.blendModes.lighten': 'Lighten',
    'layerPanel.blendModes.screen': 'Screen',
    'layerPanel.blendModes.lightenMode': 'Lighten',
    'layerPanel.blendModes.colorDodge': 'Color Dodge',
    'layerPanel.blendModes.contrast': 'Contrast',
    'layerPanel.blendModes.overlay': 'Overlay',
    'layerPanel.blendModes.softLight': 'Soft Light',
    'layerPanel.blendModes.hardLight': 'Hard Light',
    'layerPanel.blendModes.comparison': 'Comparison',
    'layerPanel.blendModes.difference': 'Difference',
    'layerPanel.blendModes.exclusion': 'Exclusion',
    'layerPanel.blendModes.color': 'Color',
    'layerPanel.blendModes.hue': 'Hue',
    'layerPanel.blendModes.saturation': 'Saturation',
    'layerPanel.blendModes.colorMode': 'Color',
    'layerPanel.blendModes.luminosity': 'Luminosity',

    // Common
    'common.updatedAt': 'Updated',
    'common.createdAt': 'Created',
    'common.loading': 'Loading...',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.close': 'Close',

    // Right Sidebar - Header
    'sidebar.newChat': 'New Chat',
    'sidebar.clearChat': 'Clear Chat',
    'sidebar.history': 'History',
    'sidebar.share': 'Share',
    'sidebar.files': 'Files',
    'sidebar.collapse': 'Collapse',
    'sidebar.noConversation': 'No conversation to create',
    'sidebar.noHistory': 'No history available',
    'sidebar.noFiles': 'No files to view',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',


    // Right Sidebar - Messages
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',

    // Left Toolbar
    'toolbar.select': 'Select',
    'toolbar.hand': 'Pan Canvas',
    'toolbar.mark': 'Mark',
    'toolbar.new': 'New',
    'toolbar.uploadImage': 'Upload Image',
    'toolbar.uploadVideo': 'Upload Video',
    'toolbar.smartCanvas': 'Smart Canvas',
    'toolbar.rectangle': 'Rectangle',
    'toolbar.circle': 'Circle',
    'toolbar.triangle': 'Triangle',
    'toolbar.star': 'Star',
    'toolbar.bubble': 'Bubble',
    'toolbar.leftArrow': 'Left Arrow',
    'toolbar.rightArrow': 'Right Arrow',
    'toolbar.pencil': 'Pencil',
    'toolbar.pen': 'Pen',
    'toolbar.text': 'Text',
    'toolbar.imageGenerator': 'Image Generator',
    'toolbar.videoGenerator': 'Video Generator',
    'toolbar.shape': 'Shape',
    'toolbar.shapeText': 'Shape Text',
    'toolbar.uploadedImage': 'Uploaded Image',
    'toolbar.uploadedVideo': 'Uploaded Video',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - High-quality image generation',
    'model.nanoBananaDesc': 'Highest quality image generation, supports 4K fine detail - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro latest - Cinematic visual effects - Zaiwen AI',
    'model.fluxDesc': 'FLUX series top model - Ultimate realism & composition - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Alibaba\'s most professional design model',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 latest - Volcengine drawing',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - Multimodal intelligent generation',
    'model.klingMultiRefDesc': 'Kling multi-image reference - Up to 4 subject images',
    'model.klingV21Desc': 'Kling V2.1 - Latest version',
    'model.klingV2Desc': 'Kling V2 - High-quality generation',
    'model.klingV15Desc': 'Kling V1.5 - Supports character reference',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - Multimodal video generation',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro latest - Video with audio',
    'model.veo31Desc': 'Google latest Veo 3.1 video model - Zaiwen AI',
    'model.sora2ProDesc': 'OpenAI latest Sora 2 video model - Zaiwen AI',
    'model.veo31FastDesc': 'Google Veo 3.1 fast version - Zaiwen AI',
    'model.doubaoVideo2Desc': 'ByteDance latest video model',
    'model.klingV26Desc': 'Kling V2.6 - Text-to-video (with audio)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - Fast text-to-video',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - High-quality text-to-video',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 latest - Image to 3D',

    // Message Bubble Actions & Status
    'message.copy': 'Copy',
    'message.copyContent': 'Copy content',
    'message.downloadImage': 'Download image',
    'message.downloadVideo': 'Download video',
    'message.downloadModel': 'Download model',
    'message.conversationId': 'Conversation ID',
    'message.copyId': 'Copy Conversation ID',
    'message.modelGenerated': '3D model generated',
    'message.analyzing': 'Analyzing your request...',
    'message.imageGenerating': 'Generating image',
    'message.videoGenerating': 'Generating video',
    'message.modelGenerating': 'Generating 3D model',
    'message.usingModel': 'Using',
    'message.generatingVideo': 'generating video...',
    'message.generating3d': 'generating 3D model...',
    'message.resend': 'Resend',
    'message.copied': 'Copied',
  },

  'de': {
    // Header
    'header.language': 'Deutsch',
    'header.notifications': 'Benachrichtigungen',
    'header.upgrade': 'Upgrade',

    // Home Page
    'home.title': 'Lovart macht Design einfach',
    'home.subtitle': 'Ihr Design-Agent, der Sie versteht',
    'home.placeholder': 'Lassen Sie Lovart ein schönes Hochzeitsposter entwerfen',
    'home.newProject': 'Neues Projekt',
    'home.recentProjects': 'Letzte Projekte',
    'home.viewAll': 'Alle anzeigen',
    'home.inspiration': 'Inspiration',
    'home.noImages': 'Keine Bilder',

    // Categories
    'category.design': 'Design',
    'category.branding': 'Branding',
    'category.illustration': 'Illustration',
    'category.ecommerce': 'E-Commerce',
    'category.video': 'Video',

    // Inspiration Categories
    'inspiration.all': 'Alle',
    'inspiration.brandDesign': 'Markendesign',
    'inspiration.poster': 'Poster & Werbung',
    'inspiration.illustration': 'Illustration',
    'inspiration.uiDesign': 'UI-Design',
    'inspiration.character': 'Charakterdesign',
    'inspiration.film': 'Film & Storyboard',
    'inspiration.product': 'Produktdesign',
    'inspiration.architecture': 'Architektur',

    // Tooltips
    'tooltip.addImage': 'Bild hinzufügen',
    'tooltip.inspiration': 'Inspiration',
    'tooltip.speedMode': 'Schnellmodus',
    'tooltip.webSearch': 'Websuche',
    'tooltip.modelSelection': 'Modellauswahl',
    'tooltip.send': 'Senden',

    // Sidebar
    'sidebar.home': 'Startseite',
    'sidebar.projects': 'Projekte',
    'sidebar.profile': 'Profil',
    'sidebar.info': 'Info',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': 'Auto',
    'model.image': 'Bild',
    'model.video': 'Video',
    'model.3d': '3D',
    'model.commerce': 'Commerce',

    // Model Tab
    'modelTab.image': 'Bild',
    'modelTab.video': 'Video',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': 'Aktualisiert',
    'common.createdAt': 'Erstellt',
    'common.loading': 'Laden...',
    'common.cancel': 'Abbrechen',
    'common.confirm': 'Bestätigen',
    'common.save': 'Speichern',
    'common.delete': 'Löschen',
    'common.close': 'Schließen',

    // Canvas Page
    'canvas.untitledProject': 'Unbenanntes Projekt',
    'canvas.layers': 'Ebenen',
    'canvas.layerPanel': 'Ebenen-Panel',

    // Layer Panel
    'layerPanel.history': 'Verlauf',
    'layerPanel.layers': 'Ebenen',
    'layerPanel.blendMode': 'Mischmodus',
    'layerPanel.opacity': 'Deckkraft',
    'layerPanel.noHistory': 'Kein Verlauf verfügbar',
    'layerPanel.noLayers': 'Keine Ebenen',
    'layerPanel.createGroup': 'Gruppe erstellen',
    'layerPanel.ungroup': 'Gruppierung aufheben',
    'layerPanel.effects': 'Ebeneneffekte',
    'layerPanel.deleteLayer': 'Ebene löschen',
    'layerPanel.confirmDelete': 'Möchten Sie die ausgewählten Ebenen wirklich löschen?',
    'layerPanel.lock': 'Sperren',
    'layerPanel.unlock': 'Entsperren',
    'layerPanel.rename': 'Umbenennen',
    'layerPanel.hide': 'Ausblenden',
    'layerPanel.show': 'Einblenden',
    'layerPanel.confirmDeleteLayer': 'Möchten Sie diese Ebene wirklich löschen?',
    'layerPanel.effectsApplied': 'Effekte angewendet',
    'layerPanel.blendModes.normal': 'Normal',
    'layerPanel.blendModes.darken': 'Abdunkeln',
    'layerPanel.blendModes.multiply': 'Multiplizieren',
    'layerPanel.blendModes.darkenMode': 'Abdunkeln',
    'layerPanel.blendModes.colorBurn': 'Farbig nachbelichten',
    'layerPanel.blendModes.lighten': 'Aufhellen',
    'layerPanel.blendModes.screen': 'Negativ multiplizieren',
    'layerPanel.blendModes.lightenMode': 'Aufhellen',
    'layerPanel.blendModes.colorDodge': 'Farbig abwedeln',
    'layerPanel.blendModes.contrast': 'Kontrast',
    'layerPanel.blendModes.overlay': 'Ineinanderkopieren',
    'layerPanel.blendModes.softLight': 'Weiches Licht',
    'layerPanel.blendModes.hardLight': 'Hartes Licht',
    'layerPanel.blendModes.comparison': 'Vergleich',
    'layerPanel.blendModes.difference': 'Differenz',
    'layerPanel.blendModes.exclusion': 'Ausschluss',
    'layerPanel.blendModes.color': 'Farbe',
    'layerPanel.blendModes.hue': 'Farbton',
    'layerPanel.blendModes.saturation': 'Sättigung',
    'layerPanel.blendModes.colorMode': 'Farbe',
    'layerPanel.blendModes.luminosity': 'Luminanz',

    // Right Sidebar - Header
    'sidebar.newChat': 'Neuer Chat',
    'sidebar.clearChat': 'Chat löschen',
    'sidebar.history': 'Verlauf',
    'sidebar.share': 'Teilen',
    'sidebar.files': 'Dateien',
    'sidebar.collapse': 'Einklappen',
    'sidebar.noConversation': 'Keine Konversation zum Erstellen',
    'sidebar.noHistory': 'Kein Verlauf verfügbar',
    'sidebar.noFiles': 'Keine Dateien zum Anzeigen',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',



    // Left Toolbar
    'toolbar.select': 'Auswählen',
    'toolbar.hand': 'Leinwand verschieben',
    'toolbar.mark': 'Markieren',
    'toolbar.new': 'Neu',
    'toolbar.uploadImage': 'Bild hochladen',
    'toolbar.uploadVideo': 'Video hochladen',
    'toolbar.smartCanvas': 'Intelligente Leinwand',
    'toolbar.rectangle': 'Rechteck',
    'toolbar.circle': 'Kreis',
    'toolbar.triangle': 'Dreieck',
    'toolbar.star': 'Stern',
    'toolbar.bubble': 'Sprechblase',
    'toolbar.leftArrow': 'Pfeil links',
    'toolbar.rightArrow': 'Pfeil rechts',
    'toolbar.pencil': 'Bleistift',
    'toolbar.pen': 'Stift',
    'toolbar.text': 'Text',
    'toolbar.imageGenerator': 'Bildgenerator',
    'toolbar.videoGenerator': 'Videogenerator',
    'toolbar.shape': 'Form',
    'toolbar.shapeText': 'Formtext',
    'toolbar.uploadedImage': 'Hochgeladenes Bild',
    'toolbar.uploadedVideo': 'Hochgeladenes Video',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - Hochwertige Bildgenerierung',
    'model.nanoBananaDesc': 'Höchste Bildqualität, unterstützt 4K-Feindetails - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro neueste Version - Filmische visuelle Effekte - Zaiwen AI',
    'model.fluxDesc': 'FLUX-Serie Top-Modell - Ultimativer Realismus & Komposition - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Alibabas professionellstes Designmodell',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 neueste Version - Volcengine Zeichnung',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - Multimodale intelligente Generierung',
    'model.klingMultiRefDesc': 'Kling Multi-Bild-Referenz - Bis zu 4 Motivbilder',
    'model.klingV21Desc': 'Kling V2.1 - Neueste Version',
    'model.klingV2Desc': 'Kling V2 - Hochwertige Generierung',
    'model.klingV15Desc': 'Kling V1.5 - Unterstützt Charakterreferenz',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - Multimodale Videogenerierung',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro neueste Version - Video mit Audio',
    'model.veo31Desc': 'Google neuestes Veo 3.1 Videomodell - Zaiwen AI',
    'model.sora2ProDesc': 'OpenAI neuestes Sora 2 Videomodell - Zaiwen AI',
    'model.veo31FastDesc': 'Google Veo 3.1 Schnellversion - Zaiwen AI',
    'model.doubaoVideo2Desc': 'ByteDance neuestes Videomodell',
    'model.klingV26Desc': 'Kling V2.6 - Text-zu-Video (mit Audio)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - Schnelles Text-zu-Video',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - Hochwertiges Text-zu-Video',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 neueste Version - Bild zu 3D',

    // Message Bubble Actions & Status
    'message.copy': 'Kopieren',
    'message.copyContent': 'Inhalt kopieren',
    'message.downloadImage': 'Bild herunterladen',
    'message.downloadVideo': 'Video herunterladen',
    'message.downloadModel': 'Modell herunterladen',
    'message.conversationId': 'Konversations-ID',
    'message.copyId': 'Konversations-ID kopieren',
    'message.modelGenerated': '3D-Modell generiert',
    'message.analyzing': 'Analysiere Ihre Anfrage...',
    'message.imageGenerating': 'Bild wird generiert',
    'message.videoGenerating': 'Video wird generiert',
    'message.modelGenerating': '3D-Modell wird generiert',
    'message.usingModel': 'Verwende',
    'message.generatingVideo': 'Video generieren...',
    'message.generating3d': '3D-Modell generieren...',
    'message.resend': 'Erneut senden',
    'message.copied': 'Kopiert',
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',
  },

  'ru': {
    // Header
    'header.language': 'Русский',
    'header.notifications': 'Уведомления',
    'header.upgrade': 'Обновить',

    // Home Page
    'home.title': 'Lovart делает дизайн простым',
    'home.subtitle': 'Ваш дизайн-агент, который понимает вас',
    'home.placeholder': 'Пусть Lovart создаст красивый свадебный постер',
    'home.newProject': 'Новый проект',
    'home.recentProjects': 'Недавние проекты',
    'home.viewAll': 'Показать все',
    'home.inspiration': 'Вдохновение',
    'home.noImages': 'Нет изображений',

    // Categories
    'category.design': 'Дизайн',
    'category.branding': 'Брендинг',
    'category.illustration': 'Иллюстрация',
    'category.ecommerce': 'Электронная коммерция',
    'category.video': 'Видео',

    // Inspiration Categories
    'inspiration.all': 'Все',
    'inspiration.brandDesign': 'Дизайн бренда',
    'inspiration.poster': 'Постеры и реклама',
    'inspiration.illustration': 'Иллюстрация',
    'inspiration.uiDesign': 'UI-дизайн',
    'inspiration.character': 'Дизайн персонажей',
    'inspiration.film': 'Фильм и раскадровка',
    'inspiration.product': 'Дизайн продукта',
    'inspiration.architecture': 'Архитектура',

    // Tooltips
    'tooltip.addImage': 'Добавить изображение',
    'tooltip.inspiration': 'Вдохновение',
    'tooltip.speedMode': 'Быстрый режим',
    'tooltip.webSearch': 'Веб-поиск',
    'tooltip.modelSelection': 'Выбор модели',
    'tooltip.send': 'Отправить',

    // Sidebar
    'sidebar.home': 'Главная',
    'sidebar.projects': 'Проекты',
    'sidebar.profile': 'Профиль',
    'sidebar.info': 'Информация',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': 'Авто',
    'model.image': 'Изображение',
    'model.video': 'Видео',
    'model.3d': '3D',
    'model.commerce': 'Коммерция',

    // Model Tab
    'modelTab.image': 'Изображение',
    'modelTab.video': 'Видео',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': 'Обновлено',
    'common.createdAt': 'Создано',
    'common.loading': 'Загрузка...',
    'common.cancel': 'Отмена',
    'common.confirm': 'Подтвердить',
    'common.save': 'Сохранить',
    'common.delete': 'Удалить',
    'common.close': 'Закрыть',

    // Canvas Page
    'canvas.untitledProject': 'Безымянный проект',
    'canvas.layers': 'Слои',
    'canvas.layerPanel': 'Панель слоев',

    // Layer Panel
    'layerPanel.history': 'История',
    'layerPanel.layers': 'Слои',
    'layerPanel.blendMode': 'Режим наложения',
    'layerPanel.opacity': 'Непрозрачность',
    'layerPanel.noHistory': 'История недоступна',
    'layerPanel.noLayers': 'Нет слоев',
    'layerPanel.createGroup': 'Создать группу',
    'layerPanel.ungroup': 'Разгруппировать',
    'layerPanel.effects': 'Эффекты слоя',
    'layerPanel.deleteLayer': 'Удалить слой',
    'layerPanel.confirmDelete': 'Вы уверены, что хотите удалить выбранные слои?',
    'layerPanel.lock': 'Заблокировать',
    'layerPanel.unlock': 'Разблокировать',
    'layerPanel.rename': 'Переименовать',
    'layerPanel.hide': 'Скрыть',
    'layerPanel.show': 'Показать',
    'layerPanel.confirmDeleteLayer': 'Вы уверены, что хотите удалить этот слой?',
    'layerPanel.effectsApplied': 'Эффекты применены',
    'layerPanel.blendModes.normal': 'Обычный',
    'layerPanel.blendModes.darken': 'Затемнение',
    'layerPanel.blendModes.multiply': 'Умножение',
    'layerPanel.blendModes.darkenMode': 'Затемнение',
    'layerPanel.blendModes.colorBurn': 'Затемнение основы',
    'layerPanel.blendModes.lighten': 'Осветление',
    'layerPanel.blendModes.screen': 'Экран',
    'layerPanel.blendModes.lightenMode': 'Осветление',
    'layerPanel.blendModes.colorDodge': 'Осветление основы',
    'layerPanel.blendModes.contrast': 'Контраст',
    'layerPanel.blendModes.overlay': 'Перекрытие',
    'layerPanel.blendModes.softLight': 'Мягкий свет',
    'layerPanel.blendModes.hardLight': 'Жесткий свет',
    'layerPanel.blendModes.comparison': 'Сравнение',
    'layerPanel.blendModes.difference': 'Разница',
    'layerPanel.blendModes.exclusion': 'Исключение',
    'layerPanel.blendModes.color': 'Цвет',
    'layerPanel.blendModes.hue': 'Цветовой тон',
    'layerPanel.blendModes.saturation': 'Насыщенность',
    'layerPanel.blendModes.colorMode': 'Цвет',
    'layerPanel.blendModes.luminosity': 'Яркость',

    // Right Sidebar - Header
    'sidebar.newChat': 'Новый чат',
    'sidebar.clearChat': 'Очистить чат',
    'sidebar.history': 'История',
    'sidebar.share': 'Поделиться',
    'sidebar.files': 'Файлы',
    'sidebar.collapse': 'Свернуть',
    'sidebar.noConversation': 'Нет разговора для создания',
    'sidebar.noHistory': 'История недоступна',
    'sidebar.noFiles': 'Нет файлов для просмотра',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',



    // Left Toolbar
    'toolbar.select': 'Выбрать',
    'toolbar.hand': 'Переместить холст',
    'toolbar.mark': 'Отметить',
    'toolbar.new': 'Новый',
    'toolbar.uploadImage': 'Загрузить изображение',
    'toolbar.uploadVideo': 'Загрузить видео',
    'toolbar.smartCanvas': 'Умный холст',
    'toolbar.rectangle': 'Прямоугольник',
    'toolbar.circle': 'Круг',
    'toolbar.triangle': 'Треугольник',
    'toolbar.star': 'Звезда',
    'toolbar.bubble': 'Облачко',
    'toolbar.leftArrow': 'Стрелка влево',
    'toolbar.rightArrow': 'Стрелка вправо',
    'toolbar.pencil': 'Карандаш',
    'toolbar.pen': 'Перо',
    'toolbar.text': 'Текст',
    'toolbar.imageGenerator': 'Генератор изображений',
    'toolbar.videoGenerator': 'Генератор видео',
    'toolbar.shape': 'Форма',
    'toolbar.shapeText': 'Текст формы',
    'toolbar.uploadedImage': 'Загруженное изображение',
    'toolbar.uploadedVideo': 'Загруженное видео',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - Высококачественная генерация изображений',
    'model.nanoBananaDesc': 'Генерация изображений высочайшего качества, поддержка 4K детализации - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro последняя версия - Кинематографические визуальные эффекты - Zaiwen AI',
    'model.fluxDesc': 'Топовая модель серии FLUX - Максимальный реализм и композиция - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Самая профессиональная дизайнерская модель Alibaba',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 последняя версия - Рисование Volcengine',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - Мультимодальная интеллектуальная генерация',
    'model.klingMultiRefDesc': 'Kling мультиизображение - До 4 основных изображений',
    'model.klingV21Desc': 'Kling V2.1 - Последняя версия',
    'model.klingV2Desc': 'Kling V2 - Высококачественная генерация',
    'model.klingV15Desc': 'Kling V1.5 - Поддержка ссылки на персонажа',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - Мультимодальная генерация видео',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro последняя версия - Видео со звуком',
    'model.veo31Desc': 'Последняя видеомодель Google Veo 3.1 - Zaiwen AI',
    'model.sora2ProDesc': 'Последняя видеомодель OpenAI Sora 2 - Zaiwen AI',
    'model.veo31FastDesc': 'Быстрая версия Google Veo 3.1 - Zaiwen AI',
    'model.doubaoVideo2Desc': 'Последняя видеомодель ByteDance',
    'model.klingV26Desc': 'Kling V2.6 - Текст в видео (со звуком)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - Быстрый текст в видео',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - Высококачественный текст в видео',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 последняя версия - Изображение в 3D',

    // Message Bubble Actions & Status
    'message.copy': 'Копировать',
    'message.copyContent': 'Копировать содержимое',
    'message.downloadImage': 'Скачать изображение',
    'message.downloadVideo': 'Скачать видео',
    'message.downloadModel': 'Скачать модель',
    'message.conversationId': 'ID разговора',
    'message.copyId': 'Копировать ID разговора',
    'message.modelGenerated': '3D модель создана',
    'message.analyzing': 'Анализирую ваш запрос...',
    'message.imageGenerating': 'Генерация изображения',
    'message.videoGenerating': 'Генерация видео',
    'message.modelGenerating': 'Генерация 3D модели',
    'message.usingModel': 'Используя',
    'message.generatingVideo': 'генерация видео...',
    'message.generating3d': 'генерация 3D модели...',
    'message.resend': 'Отправить снова',
    'message.copied': 'Скопировано',
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',
  },

  'fr': {
    // Header
    'header.language': 'Français',
    'header.notifications': 'Notifications',
    'header.upgrade': 'Mettre à niveau',

    // Home Page
    'home.title': 'Lovart rend le design simple',
    'home.subtitle': 'Votre agent de design qui vous comprend',
    'home.placeholder': 'Laissez Lovart créer une belle affiche de mariage',
    'home.newProject': 'Nouveau projet',
    'home.recentProjects': 'Projets récents',
    'home.viewAll': 'Voir tout',
    'home.inspiration': 'Inspiration',
    'home.noImages': 'Aucune image',

    // Categories
    'category.design': 'Design',
    'category.branding': 'Image de marque',
    'category.illustration': 'Illustration',
    'category.ecommerce': 'E-Commerce',
    'category.video': 'Vidéo',

    // Inspiration Categories
    'inspiration.all': 'Tout',
    'inspiration.brandDesign': 'Design de marque',
    'inspiration.poster': 'Affiches et publicités',
    'inspiration.illustration': 'Illustration',
    'inspiration.uiDesign': 'Design UI',
    'inspiration.character': 'Design de personnages',
    'inspiration.film': 'Film et storyboard',
    'inspiration.product': 'Design de produit',
    'inspiration.architecture': 'Architecture',

    // Tooltips
    'tooltip.addImage': 'Ajouter une image',
    'tooltip.inspiration': 'Inspiration',
    'tooltip.speedMode': 'Mode rapide',
    'tooltip.webSearch': 'Recherche web',
    'tooltip.modelSelection': 'Sélection du modèle',
    'tooltip.send': 'Envoyer',

    // Sidebar
    'sidebar.home': 'Accueil',
    'sidebar.projects': 'Projets',
    'sidebar.profile': 'Profil',
    'sidebar.info': 'Info',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': 'Auto',
    'model.image': 'Image',
    'model.video': 'Vidéo',
    'model.3d': '3D',
    'model.commerce': 'Commerce',

    // Model Tab
    'modelTab.image': 'Image',
    'modelTab.video': 'Vidéo',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': 'Mis à jour',
    'common.createdAt': 'Créé',
    'common.loading': 'Chargement...',
    'common.cancel': 'Annuler',
    'common.confirm': 'Confirmer',
    'common.save': 'Enregistrer',
    'common.delete': 'Supprimer',
    'common.close': 'Fermer',

    // Canvas Page
    'canvas.untitledProject': 'Projet sans titre',
    'canvas.layers': 'Calques',
    'canvas.layerPanel': 'Panneau des calques',

    // Layer Panel
    'layerPanel.history': 'Historique',
    'layerPanel.layers': 'Calques',
    'layerPanel.blendMode': 'Mode de fusion',
    'layerPanel.opacity': 'Opacité',
    'layerPanel.noHistory': 'Aucun historique disponible',
    'layerPanel.noLayers': 'Aucun calque',
    'layerPanel.createGroup': 'Créer un groupe',
    'layerPanel.ungroup': 'Dissocier',
    'layerPanel.effects': 'Effets de calque',
    'layerPanel.deleteLayer': 'Supprimer le calque',
    'layerPanel.confirmDelete': 'Êtes-vous sûr de vouloir supprimer les calques sélectionnés?',
    'layerPanel.lock': 'Verrouiller',
    'layerPanel.unlock': 'Déverrouiller',
    'layerPanel.rename': 'Renommer',
    'layerPanel.hide': 'Masquer',
    'layerPanel.show': 'Afficher',
    'layerPanel.confirmDeleteLayer': 'Êtes-vous sûr de vouloir supprimer ce calque?',
    'layerPanel.effectsApplied': 'Effets appliqués',
    'layerPanel.blendModes.normal': 'Normal',
    'layerPanel.blendModes.darken': 'Obscurcir',
    'layerPanel.blendModes.multiply': 'Produit',
    'layerPanel.blendModes.darkenMode': 'Obscurcir',
    'layerPanel.blendModes.colorBurn': 'Densité couleur +',
    'layerPanel.blendModes.lighten': 'Éclaircir',
    'layerPanel.blendModes.screen': 'Superposition',
    'layerPanel.blendModes.lightenMode': 'Éclaircir',
    'layerPanel.blendModes.colorDodge': 'Densité couleur -',
    'layerPanel.blendModes.contrast': 'Contraste',
    'layerPanel.blendModes.overlay': 'Incrustation',
    'layerPanel.blendModes.softLight': 'Lumière tamisée',
    'layerPanel.blendModes.hardLight': 'Lumière crue',
    'layerPanel.blendModes.comparison': 'Comparaison',
    'layerPanel.blendModes.difference': 'Différence',
    'layerPanel.blendModes.exclusion': 'Exclusion',
    'layerPanel.blendModes.color': 'Couleur',
    'layerPanel.blendModes.hue': 'Teinte',
    'layerPanel.blendModes.saturation': 'Saturation',
    'layerPanel.blendModes.colorMode': 'Couleur',
    'layerPanel.blendModes.luminosity': 'Luminosité',

    // Right Sidebar - Header
    'sidebar.newChat': 'Nouveau chat',
    'sidebar.clearChat': 'Effacer le chat',
    'sidebar.history': 'Historique',
    'sidebar.share': 'Partager',
    'sidebar.files': 'Fichiers',
    'sidebar.collapse': 'Réduire',
    'sidebar.noConversation': 'Aucune conversation à créer',
    'sidebar.noHistory': 'Aucun historique disponible',
    'sidebar.noFiles': 'Aucun fichier à afficher',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',



    // Left Toolbar
    'toolbar.select': 'Sélectionner',
    'toolbar.hand': 'Déplacer le canevas',
    'toolbar.mark': 'Marquer',
    'toolbar.new': 'Nouveau',
    'toolbar.uploadImage': 'Télécharger une image',
    'toolbar.uploadVideo': 'Télécharger une vidéo',
    'toolbar.smartCanvas': 'Canevas intelligent',
    'toolbar.rectangle': 'Rectangle',
    'toolbar.circle': 'Cercle',
    'toolbar.triangle': 'Triangle',
    'toolbar.star': 'Étoile',
    'toolbar.bubble': 'Bulle',
    'toolbar.leftArrow': 'Flèche gauche',
    'toolbar.rightArrow': 'Flèche droite',
    'toolbar.pencil': 'Crayon',
    'toolbar.pen': 'Stylo',
    'toolbar.text': 'Texte',
    'toolbar.imageGenerator': 'Générateur d\'images',
    'toolbar.videoGenerator': 'Générateur de vidéos',
    'toolbar.shape': 'Forme',
    'toolbar.shapeText': 'Texte de forme',
    'toolbar.uploadedImage': 'Image téléchargée',
    'toolbar.uploadedVideo': 'Vidéo téléchargée',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - Génération d\'images de haute qualité',
    'model.nanoBananaDesc': 'Génération d\'images de la plus haute qualité, prend en charge les détails fins 4K - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro dernière version - Effets visuels cinématographiques - Zaiwen AI',
    'model.fluxDesc': 'Modèle haut de gamme de la série FLUX - Réalisme et composition ultimes - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Le modèle de conception le plus professionnel d\'Alibaba',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 dernière version - Dessin Volcengine',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - Génération intelligente multimodale',
    'model.klingMultiRefDesc': 'Référence multi-images Kling - Jusqu\'à 4 images de sujet',
    'model.klingV21Desc': 'Kling V2.1 - Dernière version',
    'model.klingV2Desc': 'Kling V2 - Génération de haute qualité',
    'model.klingV15Desc': 'Kling V1.5 - Prend en charge la référence de personnage',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - Génération vidéo multimodale',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro dernière version - Vidéo avec audio',
    'model.veo31Desc': 'Dernier modèle vidéo Google Veo 3.1 - Zaiwen AI',
    'model.sora2ProDesc': 'Dernier modèle vidéo OpenAI Sora 2 - Zaiwen AI',
    'model.veo31FastDesc': 'Version rapide de Google Veo 3.1 - Zaiwen AI',
    'model.doubaoVideo2Desc': 'Dernier modèle vidéo ByteDance',
    'model.klingV26Desc': 'Kling V2.6 - Texte vers vidéo (avec audio)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - Texte vers vidéo rapide',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - Texte vers vidéo de haute qualité',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 dernière version - Image vers 3D',

    // Message Bubble Actions & Status
    'message.copy': 'Copier',
    'message.copyContent': 'Copier le contenu',
    'message.downloadImage': 'Télécharger l\'image',
    'message.downloadVideo': 'Télécharger la vidéo',
    'message.downloadModel': 'Télécharger le modèle',
    'message.conversationId': 'ID de conversation',
    'message.copyId': 'Copier l\'ID de conversation',
    'message.modelGenerated': 'Modèle 3D généré',
    'message.analyzing': 'Analyse de votre demande...',
    'message.imageGenerating': 'Génération d\'image',
    'message.videoGenerating': 'Génération de vidéo',
    'message.modelGenerating': 'Génération de modèle 3D',
    'message.usingModel': 'Utilisation',
    'message.generatingVideo': 'génération de vidéo...',
    'message.generating3d': 'génération de modèle 3D...',
    'message.resend': 'Réessayer',
    'message.copied': 'Copié',
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',
  },

  'ko': {
    // Header
    'header.language': '한국어',
    'header.notifications': '알림',
    'header.upgrade': '업그레이드',

    // Home Page
    'home.title': 'Lovart로 디자인을 더 쉽게',
    'home.subtitle': '당신을 이해하는 디자인 에이전트',
    'home.placeholder': 'Lovart가 아름다운 결혼식 포스터를 디자인하게 하세요',
    'home.newProject': '새 프로젝트',
    'home.recentProjects': '최근 프로젝트',
    'home.viewAll': '모두 보기',
    'home.inspiration': '영감',
    'home.noImages': '이미지 없음',

    // Categories
    'category.design': '디자인',
    'category.branding': '브랜딩',
    'category.illustration': '일러스트',
    'category.ecommerce': '전자상거래',
    'category.video': '비디오',

    // Inspiration Categories
    'inspiration.all': '전체',
    'inspiration.brandDesign': '브랜드 디자인',
    'inspiration.poster': '포스터 및 광고',
    'inspiration.illustration': '일러스트',
    'inspiration.uiDesign': 'UI 디자인',
    'inspiration.character': '캐릭터 디자인',
    'inspiration.film': '영화 및 스토리보드',
    'inspiration.product': '제품 디자인',
    'inspiration.architecture': '건축',

    // Tooltips
    'tooltip.addImage': '이미지 추가',
    'tooltip.inspiration': '영감',
    'tooltip.speedMode': '빠른 모드',
    'tooltip.webSearch': '웹 검색',
    'tooltip.modelSelection': '모델 선택',
    'tooltip.send': '보내기',

    // Sidebar
    'sidebar.home': '홈',
    'sidebar.projects': '프로젝트',
    'sidebar.profile': '프로필',
    'sidebar.info': '정보',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': '자동',
    'model.image': '이미지',
    'model.video': '비디오',
    'model.3d': '3D',
    'model.commerce': '커머스',

    // Model Tab
    'modelTab.image': '이미지',
    'modelTab.video': '비디오',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': '업데이트됨',
    'common.createdAt': '생성됨',
    'common.loading': '로딩 중...',
    'common.cancel': '취소',
    'common.confirm': '확인',
    'common.save': '저장',
    'common.delete': '삭제',
    'common.close': '닫기',

    // Canvas Page
    'canvas.untitledProject': '제목 없는 프로젝트',
    'canvas.layers': '레이어',
    'canvas.layerPanel': '레이어 패널',

    // Layer Panel
    'layerPanel.history': '히스토리',
    'layerPanel.layers': '레이어',
    'layerPanel.blendMode': '블렌드 모드',
    'layerPanel.opacity': '불투명도',
    'layerPanel.noHistory': '사용 가능한 히스토리 없음',
    'layerPanel.noLayers': '레이어 없음',
    'layerPanel.createGroup': '그룹 만들기',
    'layerPanel.ungroup': '그룹 해제',
    'layerPanel.effects': '레이어 효과',
    'layerPanel.deleteLayer': '레이어 삭제',
    'layerPanel.confirmDelete': '선택한 레이어를 삭제하시겠습니까?',
    'layerPanel.lock': '잠금',
    'layerPanel.unlock': '잠금 해제',
    'layerPanel.rename': '이름 변경',
    'layerPanel.hide': '숨기기',
    'layerPanel.show': '표시',
    'layerPanel.confirmDeleteLayer': '이 레이어를 삭제하시겠습니까?',
    'layerPanel.effectsApplied': '효과 적용됨',
    'layerPanel.blendModes.normal': '정상',
    'layerPanel.blendModes.darken': '어둡게',
    'layerPanel.blendModes.multiply': '곱하기',
    'layerPanel.blendModes.darkenMode': '어둡게',
    'layerPanel.blendModes.colorBurn': '색상 번',
    'layerPanel.blendModes.lighten': '밝게',
    'layerPanel.blendModes.screen': '스크린',
    'layerPanel.blendModes.lightenMode': '밝게',
    'layerPanel.blendModes.colorDodge': '색상 닷지',
    'layerPanel.blendModes.contrast': '대비',
    'layerPanel.blendModes.overlay': '오버레이',
    'layerPanel.blendModes.softLight': '소프트 라이트',
    'layerPanel.blendModes.hardLight': '하드 라이트',
    'layerPanel.blendModes.comparison': '비교',
    'layerPanel.blendModes.difference': '차이',
    'layerPanel.blendModes.exclusion': '제외',
    'layerPanel.blendModes.color': '색상',
    'layerPanel.blendModes.hue': '색조',
    'layerPanel.blendModes.saturation': '채도',
    'layerPanel.blendModes.colorMode': '색상',
    'layerPanel.blendModes.luminosity': '광도',

    // Right Sidebar - Header
    'sidebar.newChat': '새 채팅',
    'sidebar.clearChat': '채팅 지우기',
    'sidebar.history': '히스토리',
    'sidebar.share': '공유',
    'sidebar.files': '파일',
    'sidebar.collapse': '접기',
    'sidebar.noConversation': '생성할 대화 없음',
    'sidebar.noHistory': '사용 가능한 히스토리 없음',
    'sidebar.noFiles': '볼 파일 없음',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',



    // Left Toolbar
    'toolbar.select': '선택',
    'toolbar.hand': '캔버스 이동',
    'toolbar.mark': '표시',
    'toolbar.new': '새로 만들기',
    'toolbar.uploadImage': '이미지 업로드',
    'toolbar.uploadVideo': '비디오 업로드',
    'toolbar.smartCanvas': '스마트 캔버스',
    'toolbar.rectangle': '직사각형',
    'toolbar.circle': '원',
    'toolbar.triangle': '삼각형',
    'toolbar.star': '별',
    'toolbar.bubble': '말풍선',
    'toolbar.leftArrow': '왼쪽 화살표',
    'toolbar.rightArrow': '오른쪽 화살표',
    'toolbar.pencil': '연필',
    'toolbar.pen': '펜',
    'toolbar.text': '텍스트',
    'toolbar.imageGenerator': '이미지 생성기',
    'toolbar.videoGenerator': '비디오 생성기',
    'toolbar.shape': '도형',
    'toolbar.shapeText': '도형 텍스트',
    'toolbar.uploadedImage': '업로드된 이미지',
    'toolbar.uploadedVideo': '업로드된 비디오',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - 고품질 이미지 생성',
    'model.nanoBananaDesc': '최고 품질 이미지 생성, 4K 정밀 화질 지원 - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro 최신 버전 - 영화급 시각 효과 - Zaiwen AI',
    'model.fluxDesc': 'FLUX 시리즈 최고 모델 - 극사실주의 및 구도 - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Alibaba의 가장 전문적인 디자인 모델',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 최신 버전 - Volcengine 드로잉',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - 멀티모달 지능형 생성',
    'model.klingMultiRefDesc': 'Kling 다중 이미지 참조 - 최대 4개 주제 이미지',
    'model.klingV21Desc': 'Kling V2.1 - 최신 버전',
    'model.klingV2Desc': 'Kling V2 - 고품질 생성',
    'model.klingV15Desc': 'Kling V1.5 - 캐릭터 참조 지원',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - 멀티모달 비디오 생성',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro 최신 버전 - 오디오 포함 비디오',
    'model.veo31Desc': 'Google 최신 Veo 3.1 비디오 모델 - Zaiwen AI',
    'model.sora2ProDesc': 'OpenAI 최신 Sora 2 비디오 모델 - Zaiwen AI',
    'model.veo31FastDesc': 'Google Veo 3.1 고속 버전 - Zaiwen AI',
    'model.doubaoVideo2Desc': 'ByteDance 최신 비디오 모델',
    'model.klingV26Desc': 'Kling V2.6 - 텍스트-비디오 (오디오 포함)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - 빠른 텍스트-비디오',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - 고품질 텍스트-비디오',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 최신 버전 - 이미지에서 3D로',

    // Message Bubble Actions & Status
    'message.copy': '복사',
    'message.copyContent': '내용 복사',
    'message.downloadImage': '이미지 다운로드',
    'message.downloadVideo': '비디오 다운로드',
    'message.downloadModel': '모델 다운로드',
    'message.conversationId': '대화 ID',
    'message.copyId': '대화 ID 복사',
    'message.modelGenerated': '3D 모델 생성됨',
    'message.analyzing': '요청 분석 중...',
    'message.imageGenerating': '이미지 생성 중',
    'message.videoGenerating': '비디오 생성 중',
    'message.modelGenerating': '3D 모델 생성 중',
    'message.usingModel': '사용',
    'message.generatingVideo': '비디오 생성 중...',
    'message.generating3d': '3D 모델 생성 중...',
    'message.resend': '재시도',
    'message.copied': '복사됨',
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',
  },

  'pt': {
    // Header
    'header.language': 'Português',
    'header.notifications': 'Notificações',
    'header.upgrade': 'Atualizar',

    // Home Page
    'home.title': 'Lovart torna o design simples',
    'home.subtitle': 'Seu agente de design que te entende',
    'home.placeholder': 'Deixe o Lovart criar um lindo pôster de casamento',
    'home.newProject': 'Novo Projeto',
    'home.recentProjects': 'Projetos Recentes',
    'home.viewAll': 'Ver Tudo',
    'home.inspiration': 'Inspiração',
    'home.noImages': 'Sem Imagens',

    // Categories
    'category.design': 'Design',
    'category.branding': 'Branding',
    'category.illustration': 'Ilustração',
    'category.ecommerce': 'E-Commerce',
    'category.video': 'Vídeo',

    // Inspiration Categories
    'inspiration.all': 'Todos',
    'inspiration.brandDesign': 'Design de Marca',
    'inspiration.poster': 'Pôster e Anúncios',
    'inspiration.illustration': 'Ilustração',
    'inspiration.uiDesign': 'Design de UI',
    'inspiration.character': 'Design de Personagens',
    'inspiration.film': 'Filme e Storyboard',
    'inspiration.product': 'Design de Produto',
    'inspiration.architecture': 'Arquitetura',

    // Tooltips
    'tooltip.addImage': 'Adicionar Imagem',
    'tooltip.inspiration': 'Inspiração',
    'tooltip.speedMode': 'Modo Rápido',
    'tooltip.webSearch': 'Busca na Web',
    'tooltip.modelSelection': 'Seleção de Modelo',
    'tooltip.send': 'Enviar',

    // Sidebar
    'sidebar.home': 'Início',
    'sidebar.projects': 'Projetos',
    'sidebar.profile': 'Perfil',
    'sidebar.info': 'Info',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': 'Auto',
    'model.image': 'Imagem',
    'model.video': 'Vídeo',
    'model.3d': '3D',
    'model.commerce': 'Comércio',

    // Model Tab
    'modelTab.image': 'Imagem',
    'modelTab.video': 'Vídeo',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': 'Atualizado',
    'common.createdAt': 'Criado',
    'common.loading': 'Carregando...',
    'common.cancel': 'Cancelar',
    'common.confirm': 'Confirmar',
    'common.save': 'Salvar',
    'common.delete': 'Excluir',
    'common.close': 'Fechar',

    // Canvas Page
    'canvas.untitledProject': 'Projeto sem título',
    'canvas.layers': 'Camadas',
    'canvas.layerPanel': 'Painel de Camadas',

    // Layer Panel
    'layerPanel.history': 'Histórico',
    'layerPanel.layers': 'Camadas',
    'layerPanel.blendMode': 'Modo de Mesclagem',
    'layerPanel.opacity': 'Opacidade',
    'layerPanel.noHistory': 'Nenhum histórico disponível',
    'layerPanel.noLayers': 'Sem camadas',
    'layerPanel.createGroup': 'Criar Grupo',
    'layerPanel.ungroup': 'Desagrupar',
    'layerPanel.effects': 'Efeitos de Camada',
    'layerPanel.deleteLayer': 'Excluir Camada',
    'layerPanel.confirmDelete': 'Tem certeza de que deseja excluir as camadas selecionadas?',
    'layerPanel.lock': 'Bloquear',
    'layerPanel.unlock': 'Desbloquear',
    'layerPanel.rename': 'Renomear',
    'layerPanel.hide': 'Ocultar',
    'layerPanel.show': 'Mostrar',
    'layerPanel.confirmDeleteLayer': 'Tem certeza de que deseja excluir esta camada?',
    'layerPanel.effectsApplied': 'Efeitos aplicados',
    'layerPanel.blendModes.normal': 'Normal',
    'layerPanel.blendModes.darken': 'Escurecer',
    'layerPanel.blendModes.multiply': 'Multiplicar',
    'layerPanel.blendModes.darkenMode': 'Escurecer',
    'layerPanel.blendModes.colorBurn': 'Superexposição de Cor',
    'layerPanel.blendModes.lighten': 'Clarear',
    'layerPanel.blendModes.screen': 'Tela',
    'layerPanel.blendModes.lightenMode': 'Clarear',
    'layerPanel.blendModes.colorDodge': 'Subexposição de Cor',
    'layerPanel.blendModes.contrast': 'Contraste',
    'layerPanel.blendModes.overlay': 'Sobrepor',
    'layerPanel.blendModes.softLight': 'Luz Suave',
    'layerPanel.blendModes.hardLight': 'Luz Forte',
    'layerPanel.blendModes.comparison': 'Comparação',
    'layerPanel.blendModes.difference': 'Diferença',
    'layerPanel.blendModes.exclusion': 'Exclusão',
    'layerPanel.blendModes.color': 'Cor',
    'layerPanel.blendModes.hue': 'Matiz',
    'layerPanel.blendModes.saturation': 'Saturação',
    'layerPanel.blendModes.colorMode': 'Cor',
    'layerPanel.blendModes.luminosity': 'Luminosidade',

    // Right Sidebar - Header
    'sidebar.newChat': 'Novo Chat',
    'sidebar.clearChat': 'Limpar Chat',
    'sidebar.history': 'Histórico',
    'sidebar.share': 'Compartilhar',
    'sidebar.files': 'Arquivos',
    'sidebar.collapse': 'Recolher',
    'sidebar.noConversation': 'Nenhuma conversa para criar',
    'sidebar.noHistory': 'Nenhum histórico disponível',
    'sidebar.noFiles': 'Nenhum arquivo para visualizar',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',



    // Left Toolbar
    'toolbar.select': 'Selecionar',
    'toolbar.hand': 'Mover tela',
    'toolbar.mark': 'Marcar',
    'toolbar.new': 'Novo',
    'toolbar.uploadImage': 'Carregar imagem',
    'toolbar.uploadVideo': 'Carregar vídeo',
    'toolbar.smartCanvas': 'Tela inteligente',
    'toolbar.rectangle': 'Retângulo',
    'toolbar.circle': 'Círculo',
    'toolbar.triangle': 'Triângulo',
    'toolbar.star': 'Estrela',
    'toolbar.bubble': 'Balão',
    'toolbar.leftArrow': 'Seta esquerda',
    'toolbar.rightArrow': 'Seta direita',
    'toolbar.pencil': 'Lápis',
    'toolbar.pen': 'Caneta',
    'toolbar.text': 'Texto',
    'toolbar.imageGenerator': 'Gerador de imagens',
    'toolbar.videoGenerator': 'Gerador de vídeos',
    'toolbar.shape': 'Forma',
    'toolbar.shapeText': 'Texto de forma',
    'toolbar.uploadedImage': 'Imagem carregada',
    'toolbar.uploadedVideo': 'Vídeo carregado',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - Geração de imagens de alta qualidade',
    'model.nanoBananaDesc': 'Geração de imagens da mais alta qualidade, suporta detalhes finos 4K - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro versão mais recente - Efeitos visuais cinematográficos - Zaiwen AI',
    'model.fluxDesc': 'Modelo top da série FLUX - Realismo e composição definitivos - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Modelo de design mais profissional da Alibaba',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 versão mais recente - Desenho Volcengine',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - Geração inteligente multimodal',
    'model.klingMultiRefDesc': 'Referência multi-imagem Kling - Até 4 imagens de assunto',
    'model.klingV21Desc': 'Kling V2.1 - Versão mais recente',
    'model.klingV2Desc': 'Kling V2 - Geração de alta qualidade',
    'model.klingV15Desc': 'Kling V1.5 - Suporta referência de personagem',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - Geração de vídeo multimodal',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro versão mais recente - Vídeo com áudio',
    'model.veo31Desc': 'Modelo de vídeo Google Veo 3.1 mais recente - Zaiwen AI',
    'model.sora2ProDesc': 'Modelo de vídeo OpenAI Sora 2 mais recente - Zaiwen AI',
    'model.veo31FastDesc': 'Versão rápida do Google Veo 3.1 - Zaiwen AI',
    'model.doubaoVideo2Desc': 'Modelo de vídeo ByteDance mais recente',
    'model.klingV26Desc': 'Kling V2.6 - Texto para vídeo (com áudio)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - Texto para vídeo rápido',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - Texto para vídeo de alta qualidade',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 versão mais recente - Imagem para 3D',

    // Message Bubble Actions & Status
    'message.copy': 'Copiar',
    'message.copyContent': 'Copiar conteúdo',
    'message.downloadImage': 'Baixar imagem',
    'message.downloadVideo': 'Baixar vídeo',
    'message.downloadModel': 'Baixar modelo',
    'message.conversationId': 'ID da conversa',
    'message.copyId': 'Copiar ID da conversa',
    'message.modelGenerated': 'Modelo 3D gerado',
    'message.analyzing': 'Analisando sua solicitação...',
    'message.imageGenerating': 'Gerando imagem',
    'message.videoGenerating': 'Gerando vídeo',
    'message.modelGenerating': 'Gerando modelo 3D',
    'message.usingModel': 'Usando',
    'message.generatingVideo': 'gerando vídeo...',
    'message.generating3d': 'gerando modelo 3D...',
    'message.resend': 'Tentar novamente',
    'message.copied': 'Copiado',
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',
  },

  'ja': {
    // Header
    'header.language': '日本語',
    'header.notifications': '通知',
    'header.upgrade': 'アップグレード',

    // Home Page
    'home.title': 'Lovartでデザインをもっと簡単に',
    'home.subtitle': 'あなたを理解するデザインエージェント',
    'home.placeholder': 'Lovartに美しい結婚式のポスターをデザインさせましょう',
    'home.newProject': '新規プロジェクト',
    'home.recentProjects': '最近のプロジェクト',
    'home.viewAll': 'すべて表示',
    'home.inspiration': 'インスピレーション',
    'home.noImages': '画像なし',

    // Categories
    'category.design': 'デザイン',
    'category.branding': 'ブランディング',
    'category.illustration': 'イラスト',
    'category.ecommerce': 'Eコマース',
    'category.video': 'ビデオ',

    // Inspiration Categories
    'inspiration.all': 'すべて',
    'inspiration.brandDesign': 'ブランドデザイン',
    'inspiration.poster': 'ポスターと広告',
    'inspiration.illustration': 'イラスト',
    'inspiration.uiDesign': 'UIデザイン',
    'inspiration.character': 'キャラクターデザイン',
    'inspiration.film': '映画とストーリーボード',
    'inspiration.product': '製品デザイン',
    'inspiration.architecture': '建築',

    // Tooltips
    'tooltip.addImage': '画像を追加',
    'tooltip.inspiration': 'インスピレーション',
    'tooltip.speedMode': 'スピードモード',
    'tooltip.webSearch': 'ウェブ検索',
    'tooltip.modelSelection': 'モデル選択',
    'tooltip.send': '送信',

    // Sidebar
    'sidebar.home': 'ホーム',
    'sidebar.projects': 'プロジェクト',
    'sidebar.profile': 'プロフィール',
    'sidebar.info': '情報',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': '自動',
    'model.image': '画像',
    'model.video': 'ビデオ',
    'model.3d': '3D',
    'model.commerce': 'コマース',

    // Model Tab
    'modelTab.image': '画像',
    'modelTab.video': 'ビデオ',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': '更新日',
    'common.createdAt': '作成日',
    'common.loading': '読み込み中...',
    'common.cancel': 'キャンセル',
    'common.confirm': '確認',
    'common.save': '保存',
    'common.delete': '削除',
    'common.close': '閉じる',

    // Canvas Page
    'canvas.untitledProject': '無題のプロジェクト',
    'canvas.layers': 'レイヤー',
    'canvas.layerPanel': 'レイヤーパネル',

    // Layer Panel
    'layerPanel.history': '履歴',
    'layerPanel.layers': 'レイヤー',
    'layerPanel.blendMode': '描画モード',
    'layerPanel.opacity': '不透明度',
    'layerPanel.noHistory': '履歴がありません',
    'layerPanel.noLayers': 'レイヤーがありません',
    'layerPanel.createGroup': 'グループを作成',
    'layerPanel.ungroup': 'グループ解除',
    'layerPanel.effects': 'レイヤー効果',
    'layerPanel.deleteLayer': 'レイヤーを削除',
    'layerPanel.confirmDelete': '選択したレイヤーを削除してもよろしいですか？',
    'layerPanel.lock': 'ロック',
    'layerPanel.unlock': 'ロック解除',
    'layerPanel.rename': '名前を変更',
    'layerPanel.hide': '非表示',
    'layerPanel.show': '表示',
    'layerPanel.confirmDeleteLayer': 'このレイヤーを削除してもよろしいですか？',
    'layerPanel.effectsApplied': '効果が適用されました',
    'layerPanel.blendModes.normal': '通常',
    'layerPanel.blendModes.darken': '暗く',
    'layerPanel.blendModes.multiply': '乗算',
    'layerPanel.blendModes.darkenMode': '暗く',
    'layerPanel.blendModes.colorBurn': '焼き込みカラー',
    'layerPanel.blendModes.lighten': '明るく',
    'layerPanel.blendModes.screen': 'スクリーン',
    'layerPanel.blendModes.lightenMode': '明るく',
    'layerPanel.blendModes.colorDodge': '覆い焼きカラー',
    'layerPanel.blendModes.contrast': 'コントラスト',
    'layerPanel.blendModes.overlay': 'オーバーレイ',
    'layerPanel.blendModes.softLight': 'ソフトライト',
    'layerPanel.blendModes.hardLight': 'ハードライト',
    'layerPanel.blendModes.comparison': '比較',
    'layerPanel.blendModes.difference': '差の絶対値',
    'layerPanel.blendModes.exclusion': '除外',
    'layerPanel.blendModes.color': 'カラー',
    'layerPanel.blendModes.hue': '色相',
    'layerPanel.blendModes.saturation': '彩度',
    'layerPanel.blendModes.colorMode': 'カラー',
    'layerPanel.blendModes.luminosity': '輝度',

    // Right Sidebar - Header
    'sidebar.newChat': '新しい会話',
    'sidebar.clearChat': '会話をクリア',
    'sidebar.history': '履歴',
    'sidebar.share': '共有',
    'sidebar.files': 'ファイル',
    'sidebar.collapse': '折りたたむ',
    'sidebar.noConversation': '作成する会話がありません',
    'sidebar.noHistory': '履歴がありません',
    'sidebar.noFiles': '表示するファイルがありません',



    // Right Sidebar - Welcome
    'sidebar.welcome': 'こんにちは、私はあなたのAIデザイナーです\n今日の創作を始めましょう！',
    'sidebar.welcomeTitle': 'これらの Lovart Skills を試してみてください',
    'sidebar.welcomeDesc': '業界のベストプラクティスをSkillsにパッケージ化しました。簡単な要件を入力するだけでプロフェッショナルな出力が得られます。',

    // Right Sidebar - Skills
    'skill.ecommerce': 'Eコマース商品画像生成',
    'skill.ecommerceDesc': 'Eコマース制作に特化',
    'skill.ecommercePrompt': '商品のプロフェッショナルなEコマース画像を生成します。白背景、シーン画像、詳細ページを含みます',
    'skill.logoDesign': 'ロゴブランドデザイン',
    'skill.logoDesignDesc': 'ブランドアイデンティティデザイン',
    'skill.logoDesignPrompt': '完全なブランドビジュアルアイデンティティシステムを設計します。ロゴ、カラースキーム、タイポグラフィを含みます',
    'skill.marketingPoster': 'マーケティングポスターデザイン',
    'skill.marketingPosterDesc': 'マーケティング資料制作',
    'skill.marketingPosterPrompt': 'プロフェッショナルなマーケティングポスターを作成します。プロモーションポスター、イベント宣伝、製品広告を含みます',
    'skill.socialMedia': 'ソーシャルメディア素材',
    'skill.socialMediaDesc': 'ソーシャルメディアコンテンツ',
    'skill.socialMediaPrompt': 'ソーシャルメディア用のビジュアル素材セットをデザインします。カバー画像、投稿テンプレート、ストーリーテンプレートを含みます',
    'skill.videoStoryboard': 'ビデオストーリーボード',
    'skill.videoStoryboardDesc': 'ビデオスクリプト計画',
    'skill.videoStoryboardPrompt': 'ショートビデオ、広告、アニメーションプロジェクト用のビデオストーリーボードを作成します',

    // Right Sidebar - Input
    'input.placeholder': 'デザイン要件を入力してください',
    'input.placeholderProcessing': 'AIが考えて生成中...',
    'input.placeholderWithImages': 'AIにこれらの画像をどのように分析してほしいか説明してください...',
    'input.enterDesignNeeds': 'デザイン要件を入力してください',
    'input.analyzeImages': 'これらの画像を分析してください',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': '汎用インテリジェントアシスタント',
    'agent.imageGenerator': '画像ジェネレーター',
    'agent.imageGeneratorDesc': '画像制作に特化',
    'agent.videoGenerator': 'ビデオジェネレーター',
    'agent.videoGeneratorDesc': 'ビデオ制作に特化',

    // Right Sidebar - Modes
    'mode.speedMode': 'スピードモード',
    'mode.deepThinking': '深い思考',
    'mode.webSearch': 'ウェブ検索',

    // Right Sidebar - Upload
    'upload.maxImages': '最大5枚の画像',
    'upload.analyzing': '分析中...',
    'upload.markedArea': 'マークされた領域',
    'upload.customize': 'カスタマイズ',

    // Right Sidebar - Messages
    'message.thinking': '考え中...',
    'message.stopped': '生成が停止しました',
    'message.error': '処理中にエラーが発生しました。もう一度お試しください。',
    'message.retry': '再試行',
    'message.generationStopped': '生成が停止しました',

    // Right Sidebar - Confirm
    'confirm.clearChat': '現在の会話をクリアしてもよろしいですか？この操作は元に戻せません。',
    'confirm.clearChatDesc': '会話をクリア',

    // Left Toolbar
    'toolbar.select': '選択',
    'toolbar.hand': 'キャンバスを移動',
    'toolbar.mark': 'マーク',
    'toolbar.new': '新規',
    'toolbar.uploadImage': '画像をアップロード',
    'toolbar.uploadVideo': 'ビデオをアップロード',
    'toolbar.smartCanvas': 'スマートキャンバス',
    'toolbar.rectangle': '長方形',
    'toolbar.circle': '円',
    'toolbar.triangle': '三角形',
    'toolbar.star': '星',
    'toolbar.bubble': '吹き出し',
    'toolbar.leftArrow': '左矢印',
    'toolbar.rightArrow': '右矢印',
    'toolbar.pencil': '鉛筆',
    'toolbar.pen': 'ペン',
    'toolbar.text': 'テキスト',
    'toolbar.imageGenerator': '画像ジェネレーター',
    'toolbar.videoGenerator': 'ビデオジェネレーター',
    'toolbar.shape': '図形',
    'toolbar.shapeText': '図形テキスト',
    'toolbar.uploadedImage': 'アップロードされた画像',
    'toolbar.uploadedVideo': 'アップロードされたビデオ',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - 高品質画像生成',
    'model.nanoBananaDesc': '最高品質の画像生成、4K精細画質対応 - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro最新版 - 映画レベルの視覚効果 - Zaiwen AI',
    'model.fluxDesc': 'FLUXシリーズトップモデル - 究極のリアリズムと構図 - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Alibabaの最もプロフェッショナルなデザインモデル',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0最新版 - Volcengine描画',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - マルチモーダルインテリジェント生成',
    'model.klingMultiRefDesc': 'Kling複数画像参照 - 最大4枚の主体画像',
    'model.klingV21Desc': 'Kling V2.1 - 最新バージョン',
    'model.klingV2Desc': 'Kling V2 - 高品質生成',
    'model.klingV15Desc': 'Kling V1.5 - キャラクター参照対応',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - マルチモーダル動画生成',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro最新版 - 音声付き動画生成',
    'model.veo31Desc': 'Google最新Veo 3.1動画モデル - Zaiwen AI',
    'model.sora2ProDesc': 'OpenAI最新Sora 2動画モデル - Zaiwen AI',
    'model.veo31FastDesc': 'Google Veo 3.1高速版 - Zaiwen AI',
    'model.doubaoVideo2Desc': 'ByteDance最新動画モデル',
    'model.klingV26Desc': 'Kling V2.6 - テキストから動画（音声対応）',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - 高速テキストから動画',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - 高品質テキストから動画',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0最新版 - 画像から3D',

    // Message Bubble Actions & Status
    'message.copy': 'コピー',
    'message.copyContent': '内容をコピー',
    'message.downloadImage': '画像をダウンロード',
    'message.downloadVideo': 'ビデオをダウンロード',
    'message.downloadModel': 'モデルをダウンロード',
    'message.conversationId': '会話ID',
    'message.copyId': '会話IDをコピー',
    'message.modelGenerated': '3Dモデルが生成されました',
    'message.analyzing': 'リクエストを分析中...',
    'message.imageGenerating': '画像生成中',
    'message.videoGenerating': 'ビデオ生成中',
    'message.modelGenerating': '3Dモデル生成中',
    'message.usingModel': '使用',
    'message.generatingVideo': 'ビデオを生成中...',
    'message.generating3d': '3Dモデルを生成中...',
    'message.resend': '再試行',
    'message.copied': 'コピーしました',
  },

  'it': {
    // Header
    'header.language': 'Italiano',
    'header.notifications': 'Notifiche',
    'header.upgrade': 'Aggiorna',

    // Home Page
    'home.title': 'Lovart rende il design semplice',
    'home.subtitle': 'Il tuo agente di design che ti capisce',
    'home.placeholder': 'Lascia che Lovart crei un bellissimo poster per matrimoni',
    'home.newProject': 'Nuovo Progetto',
    'home.recentProjects': 'Progetti Recenti',
    'home.viewAll': 'Vedi Tutto',
    'home.inspiration': 'Ispirazione',
    'home.noImages': 'Nessuna Immagine',

    // Categories
    'category.design': 'Design',
    'category.branding': 'Branding',
    'category.illustration': 'Illustrazione',
    'category.ecommerce': 'E-Commerce',
    'category.video': 'Video',

    // Inspiration Categories
    'inspiration.all': 'Tutti',
    'inspiration.brandDesign': 'Design del Marchio',
    'inspiration.poster': 'Poster e Pubblicità',
    'inspiration.illustration': 'Illustrazione',
    'inspiration.uiDesign': 'Design UI',
    'inspiration.character': 'Design dei Personaggi',
    'inspiration.film': 'Film e Storyboard',
    'inspiration.product': 'Design del Prodotto',
    'inspiration.architecture': 'Architettura',

    // Tooltips
    'tooltip.addImage': 'Aggiungi Immagine',
    'tooltip.inspiration': 'Ispirazione',
    'tooltip.speedMode': 'Modalità Veloce',
    'tooltip.webSearch': 'Ricerca Web',
    'tooltip.modelSelection': 'Selezione Modello',
    'tooltip.send': 'Invia',

    // Sidebar
    'sidebar.home': 'Home',
    'sidebar.projects': 'Progetti',
    'sidebar.profile': 'Profilo',
    'sidebar.info': 'Info',

    // Model Selection
    'model.models': 'Models',
    'model.default': 'Default',
    'model.auto': 'Auto',
    'model.image': 'Immagine',
    'model.video': 'Video',
    'model.3d': '3D',
    'model.commerce': 'Commercio',

    // Model Tab
    'modelTab.image': 'Immagine',
    'modelTab.video': 'Video',
    'modelTab.3d': '3D',

    // Common
    'common.updatedAt': 'Aggiornato',
    'common.createdAt': 'Creato',
    'common.loading': 'Caricamento...',
    'common.cancel': 'Annulla',
    'common.confirm': 'Conferma',
    'common.save': 'Salva',
    'common.delete': 'Elimina',
    'common.close': 'Chiudi',

    // Canvas Page
    'canvas.untitledProject': 'Progetto senza titolo',
    'canvas.layers': 'Livelli',
    'canvas.layerPanel': 'Pannello Livelli',

    // Layer Panel
    'layerPanel.history': 'Cronologia',
    'layerPanel.layers': 'Livelli',
    'layerPanel.blendMode': 'Metodo di Fusione',
    'layerPanel.opacity': 'Opacità',
    'layerPanel.noHistory': 'Nessuna cronologia disponibile',
    'layerPanel.noLayers': 'Nessun livello',
    'layerPanel.createGroup': 'Crea Gruppo',
    'layerPanel.ungroup': 'Separa',
    'layerPanel.effects': 'Effetti Livello',
    'layerPanel.deleteLayer': 'Elimina Livello',
    'layerPanel.confirmDelete': 'Sei sicuro di voler eliminare i livelli selezionati?',
    'layerPanel.lock': 'Blocca',
    'layerPanel.unlock': 'Sblocca',
    'layerPanel.rename': 'Rinomina',
    'layerPanel.hide': 'Nascondi',
    'layerPanel.show': 'Mostra',
    'layerPanel.confirmDeleteLayer': 'Sei sicuro di voler eliminare questo livello?',
    'layerPanel.effectsApplied': 'Effetti applicati',
    'layerPanel.blendModes.normal': 'Normale',
    'layerPanel.blendModes.darken': 'Scurisci',
    'layerPanel.blendModes.multiply': 'Moltiplica',
    'layerPanel.blendModes.darkenMode': 'Scurisci',
    'layerPanel.blendModes.colorBurn': 'Brucia colore',
    'layerPanel.blendModes.lighten': 'Schiarisci',
    'layerPanel.blendModes.screen': 'Scolora',
    'layerPanel.blendModes.lightenMode': 'Schiarisci',
    'layerPanel.blendModes.colorDodge': 'Scherma colore',
    'layerPanel.blendModes.contrast': 'Contrasto',
    'layerPanel.blendModes.overlay': 'Sovrapponi',
    'layerPanel.blendModes.softLight': 'Luce soffusa',
    'layerPanel.blendModes.hardLight': 'Luce intensa',
    'layerPanel.blendModes.comparison': 'Confronto',
    'layerPanel.blendModes.difference': 'Differenza',
    'layerPanel.blendModes.exclusion': 'Esclusione',
    'layerPanel.blendModes.color': 'Colore',
    'layerPanel.blendModes.hue': 'Tonalità',
    'layerPanel.blendModes.saturation': 'Saturazione',
    'layerPanel.blendModes.colorMode': 'Colore',
    'layerPanel.blendModes.luminosity': 'Luminosità',

    // Right Sidebar - Header
    'sidebar.newChat': 'Nuova Chat',
    'sidebar.clearChat': 'Cancella Chat',
    'sidebar.history': 'Cronologia',
    'sidebar.share': 'Condividi',
    'sidebar.files': 'File',
    'sidebar.collapse': 'Comprimi',
    'sidebar.noConversation': 'Nessuna conversazione da creare',
    'sidebar.noHistory': 'Nessuna cronologia disponibile',
    'sidebar.noFiles': 'Nessun file da visualizzare',

    // Right Sidebar - Welcome
    'sidebar.welcome': 'Hi, I\'m your AI designer\nLet\'s start creating today!',
    'sidebar.welcomeTitle': 'Try these Lovart Skills',
    'sidebar.welcomeDesc': 'We\'ve packaged industry best practices into Skills. Just input simple requirements for professional output.',

    // Right Sidebar - Skills
    'skill.ecommerce': 'E-commerce Product Images',
    'skill.ecommerceDesc': 'Focus on e-commerce creation',
    'skill.ecommercePrompt': 'Generate professional e-commerce product images, including white background, scene, and detail pages',
    'skill.logoDesign': 'Logo Brand Design',
    'skill.logoDesignDesc': 'Brand identity design',
    'skill.logoDesignPrompt': 'Design a complete brand visual identity system, including logo, color scheme, and typography',
    'skill.marketingPoster': 'Marketing Poster Design',
    'skill.marketingPosterDesc': 'Marketing materials',
    'skill.marketingPosterPrompt': 'Create professional marketing posters, including promotional posters, event promotions, and product advertising',
    'skill.socialMedia': 'Social Media Assets',
    'skill.socialMediaDesc': 'Social media content',
    'skill.socialMediaPrompt': 'Design a set of visual assets for social media, including cover images, post templates, and story templates',
    'skill.videoStoryboard': 'Video Storyboard',
    'skill.videoStoryboardDesc': 'Video script planning',
    'skill.videoStoryboardPrompt': 'Create video storyboards for short videos, advertisements, or animation projects',

    // Right Sidebar - Input
    'input.placeholder': 'Enter your design requirements',
    'input.placeholderProcessing': 'AI is thinking and generating...',
    'input.placeholderWithImages': 'Describe how you want AI to analyze these images...',
    'input.enterDesignNeeds': 'Enter your design requirements',
    'input.analyzeImages': 'Please analyze these images',

    // Right Sidebar - Agent
    'agent.universal': 'Agent',
    'agent.universalDesc': 'Universal AI assistant',
    'agent.imageGenerator': 'Image Generator',
    'agent.imageGeneratorDesc': 'Focus on image creation',
    'agent.videoGenerator': 'Video Generator',
    'agent.videoGeneratorDesc': 'Focus on video production',

    // Right Sidebar - Modes
    'mode.speedMode': 'Speed Mode',
    'mode.deepThinking': 'Deep Thinking',
    'mode.webSearch': 'Web Search',

    // Right Sidebar - Upload
    'upload.maxImages': 'Maximum 5 images',
    'upload.analyzing': 'Analyzing...',
    'upload.markedArea': 'Marked Area',
    'upload.customize': 'Customize',



    // Left Toolbar
    'toolbar.select': 'Seleziona',
    'toolbar.hand': 'Sposta Canvas',
    'toolbar.mark': 'Segna',
    'toolbar.new': 'Nuovo',
    'toolbar.uploadImage': 'Carica Immagine',
    'toolbar.uploadVideo': 'Carica Video',
    'toolbar.smartCanvas': 'Canvas Intelligente',
    'toolbar.rectangle': 'Rettangolo',
    'toolbar.circle': 'Cerchio',
    'toolbar.triangle': 'Triangolo',
    'toolbar.star': 'Stella',
    'toolbar.bubble': 'Fumetto',
    'toolbar.leftArrow': 'Freccia Sinistra',
    'toolbar.rightArrow': 'Freccia Destra',
    'toolbar.pencil': 'Matita',
    'toolbar.pen': 'Penna',
    'toolbar.text': 'Testo',
    'toolbar.imageGenerator': 'Generatore Immagini',
    'toolbar.videoGenerator': 'Generatore Video',
    'toolbar.shape': 'Forma',
    'toolbar.shapeText': 'Testo Forma',
    'toolbar.uploadedImage': 'Immagine Caricata',
    'toolbar.uploadedVideo': 'Video Caricato',

    // Model Descriptions
    'model.geminiFlashImageDesc': 'Google Gemini 3 Pro - Generazione di immagini di alta qualità',
    'model.nanoBananaDesc': 'Generazione di immagini della massima qualità, supporta dettagli fini 4K - Zaiwen AI',
    'model.seedreamDesc': 'Seedream 4.0 Pro ultima versione - Effetti visivi cinematografici - Zaiwen AI',
    'model.fluxDesc': 'Modello top della serie FLUX - Realismo e composizione definitivi - Zaiwen AI',
    'model.qwenImageMaxDesc': 'Il modello di design più professionale di Alibaba',
    'model.doubaoSeedreamDesc': 'Doubao-Seedream 5.0 ultima versione - Disegno Volcengine',
    'model.klingImageO1Desc': 'Kling Omni-Image (O1) - Generazione intelligente multimodale',
    'model.klingMultiRefDesc': 'Riferimento multi-immagine Kling - Fino a 4 immagini soggetto',
    'model.klingV21Desc': 'Kling V2.1 - Ultima versione',
    'model.klingV2Desc': 'Kling V2 - Generazione di alta qualità',
    'model.klingV15Desc': 'Kling V1.5 - Supporta riferimento personaggio',
    'model.klingVideoO1Desc': 'Kling Omni-Video (O1) - Generazione video multimodale',
    'model.doubaoVideoDesc': 'Doubao-Seedance 1.5 Pro ultima versione - Video con audio',
    'model.veo31Desc': 'Ultimo modello video Google Veo 3.1 - Zaiwen AI',
    'model.sora2ProDesc': 'Ultimo modello video OpenAI Sora 2 - Zaiwen AI',
    'model.veo31FastDesc': 'Versione veloce di Google Veo 3.1 - Zaiwen AI',
    'model.doubaoVideo2Desc': 'Ultimo modello video ByteDance',
    'model.klingV26Desc': 'Kling V2.6 - Testo a video (con audio)',
    'model.klingV25TurboDesc': 'Kling V2.5 Turbo - Testo a video veloce',
    'model.klingV21MasterDesc': 'Kling V2.1 Master - Testo a video di alta qualità',
    'model.doubao3dDesc': 'Doubao-Seed3D 1.0 ultima versione - Immagine a 3D',

    // Message Bubble Actions & Status
    'message.copy': 'Copia',
    'message.copyContent': 'Copia contenuto',
    'message.downloadImage': 'Scarica immagine',
    'message.downloadVideo': 'Scarica video',
    'message.downloadModel': 'Scarica modello',
    'message.conversationId': 'ID conversazione',
    'message.copyId': 'Copia ID conversazione',
    'message.modelGenerated': 'Modello 3D generato',
    'message.analyzing': 'Analisi della richiesta...',
    'message.imageGenerating': 'Generazione immagine',
    'message.videoGenerating': 'Generazione video',
    'message.modelGenerating': 'Generazione modello 3D',
    'message.usingModel': 'Usando',
    'message.generatingVideo': 'generazione video...',
    'message.generating3d': 'generazione modello 3D...',
    'message.resend': 'Riprova',
    'message.copied': 'Copiato',
    'message.thinking': 'Thinking...',
    'message.stopped': 'Generation stopped',
    'message.error': 'An error occurred during processing, please try again.',
    'message.retry': 'Retry',
    'message.generationStopped': 'Generation stopped',

    // Right Sidebar - Confirm
    'confirm.clearChat': 'Are you sure you want to clear the current conversation? This action cannot be undone.',
    'confirm.clearChatDesc': 'Clear conversation',
  },
}
