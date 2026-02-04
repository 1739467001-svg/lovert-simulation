// Model Provider Interface
export interface ModelProvider {
    name: string
    generate(prompt: string, options?: GenerationOptions): Promise<GenerationResult>
    supportsStreaming?: boolean
}

export interface Message {
    role: 'user' | 'agent' | 'system'
    content: string
}

export interface GenerationOptions {
    width?: number
    height?: number
    aspectRatio?: string
    quality?: 'standard' | 'hd' | 'ultra'
    style?: string
    negativePrompt?: string
    seed?: number
    steps?: number

    // Video options
    duration?: number // 视频时长（秒），2-12秒，或 -1 表示自动选择
    fps?: number
    referenceImage?: string // For Image-to-Video (单张图片)
    referenceImages?: string[] // For Image-to-Video (多张图片：首尾帧、参考图)

    // Volcengine 视频参数
    resolution?: '480p' | '720p' | '1080p' // 视频分辨率
    ratio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16' | '21:9' | 'adaptive' // 宽高比
    cameraFixed?: boolean // 是否固定摄像头
    watermark?: boolean // 是否添加水印
    generateAudio?: boolean // 是否生成音频（Seedance 1.5 pro）
    draft?: boolean // 是否生成样片（Seedance 1.5 pro）
    returnLastFrame?: boolean // 是否返回尾帧图像
    serviceTier?: 'default' | 'flex' // 服务等级
    executionExpiresAfter?: number // 任务超时阈值（秒）
    callbackUrl?: string // 回调地址
}

export interface GenerationResult {
    imageUrl?: string
    videoUrl?: string
    modelUrl?: string
    imageBase64?: string
    revisedPrompt?: string
    model: string
    provider: string
    generationTime: number

    // 视频生成额外信息
    lastFrameUrl?: string // 视频尾帧图像 URL
    duration?: number // 实际生成的视频时长
    ratio?: string // 实际生成的视频宽高比
    resolution?: string // 实际生成的视频分辨率

    // Gemini 3 Thought Signature（用于对话式编辑）
    metadata?: {
        thoughtSignature?: string // 用于多轮对话编辑的签名
        [key: string]: any
    }
}

export enum ModelType {
    REPLICATE_FLUX_PRO = 'replicate-flux-pro',
    REPLICATE_FLUX_SCHNELL = 'replicate-flux-schnell',
    OPENAI_DALLE3 = 'openai-dalle3',
    GOOGLE_IMAGEN = 'google-imagen',
    ALIBABA_TONGYI = 'alibaba-tongyi',
    ALIBABA_QWEN_MAX = 'alibaba-qwen-max',
    ALIBABA_QWEN_EDIT = 'alibaba-qwen-edit',
    NEWCOIN_GEMINI = 'gemini-3-pro-image-preview',  // Gemini 3 Pro Image (Nano Banana Pro)
    VOLCENGINE_DOUBAO = 'volcengine-doubao',
    VOLCENGINE_DOUBAO_VIDEO = 'volcengine-doubao-video',
    VOLCENGINE_DOUBAO_3D = 'volcengine-doubao-3d',
    ZAIWEN_NANO_BANANA = 'zaiwen-nano-banana',
    ZAIWEN_SEEDREAM = 'zaiwen-seedream',
    ZAIWEN_FLUX = 'zaiwen-flux',
    VEO_3_1 = 'veo-3.1',
    SORA_2 = 'sora-2-pro',
    VEO_3_FAST = 'veo-3.1-fast'
}

// Model Configuration
export const MODEL_CONFIG = {
    [ModelType.REPLICATE_FLUX_PRO]: {
        displayName: 'Flux 1.1 Pro Ultra',
        provider: 'Replicate',
        description: '最新最强版本 - 超高质量图像生成',
        maxWidth: 1440,
        maxHeight: 1440,
        estimatedTime: '20-30s'
    },
    [ModelType.REPLICATE_FLUX_SCHNELL]: {
        displayName: 'Flux Schnell',
        provider: 'Replicate',
        description: '快速生成，优质效果',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '5-10s'
    },
    [ModelType.OPENAI_DALLE3]: {
        displayName: 'GPT Image 1.5',
        provider: 'OpenAI',
        description: '最新版本 - 创意细节丰富',
        maxWidth: 1792,
        maxHeight: 1024,
        estimatedTime: '10-15s'
    },
    [ModelType.GOOGLE_IMAGEN]: {
        displayName: 'Google Imagen',
        provider: 'Google Cloud',
        description: '照片级真实感',
        maxWidth: 1536,
        maxHeight: 1536,
        estimatedTime: '15-20s'
    },
    [ModelType.ALIBABA_TONGYI]: {
        displayName: 'Tongyi Wanxiang v2',
        provider: 'Alibaba Cloud',
        description: '通义万相 v2 - 最新版本，中文优化',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '10-15s'
    },
    [ModelType.ALIBABA_QWEN_MAX]: {
        displayName: 'Qwen Image Max 0201',
        provider: 'Alibaba Cloud',
        description: 'Qwen-Image-Max 最新版 - 专业级生成',
        maxWidth: 1664,
        maxHeight: 1024,
        estimatedTime: '10-20s'
    },
    [ModelType.ALIBABA_QWEN_EDIT]: {
        displayName: 'Qwen Image Edit Max',
        provider: 'Alibaba Cloud',
        description: 'Qwen-Image-Edit - 专业图像编辑与多图融合',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '10-20s'
    },
    [ModelType.NEWCOIN_GEMINI]: {
        displayName: 'Gemini 3 Pro Image',
        provider: 'Google Gemini',
        description: 'Nano Banana Pro - 最高质量图像生成，支持4K，先进推理能力',
        maxWidth: 4096,
        maxHeight: 4096,
        estimatedTime: '15-30s'
    },
    [ModelType.VOLCENGINE_DOUBAO]: {
        displayName: 'Doubao Seedream 5.0',
        provider: 'Volcano Engine',
        description: 'Doubao-Seedream 5.0 最新版 - 火山引擎绘图',
        maxWidth: 2048,
        maxHeight: 2048,
        estimatedTime: '10-20s'
    },
    [ModelType.VOLCENGINE_DOUBAO_VIDEO]: {
        displayName: 'Doubao Seedance 2.0',
        provider: 'Volcano Engine',
        description: 'Doubao-Seedance 2.0 最新版 - AI视频生成',
        maxWidth: 1920,
        maxHeight: 1080,
        estimatedTime: '30-60s'
    },
    [ModelType.VOLCENGINE_DOUBAO_3D]: {
        displayName: 'Doubao Seed3D 2.0',
        provider: 'Volcano Engine',
        description: 'Doubao-Seed3D 2.0 最新版 - 图片转3D模型',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '30-60s'
    },
    [ModelType.ZAIWEN_NANO_BANANA]: {
        displayName: 'Nano Banana Pro 4K',
        provider: 'Zaiwen AI',
        description: '最高质量图像生成，支持4K精细画质',
        maxWidth: 4096,
        maxHeight: 4096,
        estimatedTime: '20-40s'
    },
    [ModelType.ZAIWEN_SEEDREAM]: {
        displayName: 'Seedream 4.0 Pro',
        provider: 'Zaiwen AI',
        description: 'Seedream 4.0 最新版 - 电影级视觉效果',
        maxWidth: 2048,
        maxHeight: 2048,
        estimatedTime: '15-30s'
    },
    [ModelType.ZAIWEN_FLUX]: {
        displayName: 'FLUX.2 Pro',
        provider: 'Zaiwen AI',
        description: 'FLUX 系列顶级模型 - 极致写实与构图',
        maxWidth: 2048,
        maxHeight: 2048,
        estimatedTime: '20-40s'
    },
    [ModelType.VEO_3_1]: {
        displayName: 'Veo 3.1',
        provider: 'Zaiwen AI',
        description: 'Google 最新 Veo 3.1 视频模型',
        maxWidth: 1920,
        maxHeight: 1080,
        estimatedTime: '60-120s'
    },
    [ModelType.SORA_2]: {
        displayName: 'Sora 2',
        provider: 'Zaiwen AI',
        description: 'OpenAI 最新 Sora 2 视频模型',
        maxWidth: 1920,
        maxHeight: 1080,
        estimatedTime: '60-120s'
    },
    [ModelType.VEO_3_FAST]: {
        displayName: 'Veo 3.1 Fast',
        provider: 'Zaiwen AI',
        description: 'Google Veo 3.1 极速版',
        maxWidth: 1920,
        maxHeight: 1080,
        estimatedTime: '30-60s'
    }
}
