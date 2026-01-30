// Model Provider Interface
export interface ModelProvider {
    name: string
    generate(prompt: string, options?: GenerationOptions): Promise<GenerationResult>
    supportsStreaming?: boolean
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
    duration?: number
    fps?: number
    referenceImage?: string // For Image-to-Video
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
}

export enum ModelType {
    REPLICATE_FLUX_PRO = 'replicate-flux-pro',
    REPLICATE_FLUX_SCHNELL = 'replicate-flux-schnell',
    OPENAI_DALLE3 = 'openai-dalle3',
    GOOGLE_IMAGEN = 'google-imagen',
    ALIBABA_TONGYI = 'alibaba-tongyi',
    ALIBABA_QWEN_MAX = 'alibaba-qwen-max',
    NEWCOIN_GEMINI = 'gemini-3-pro-image-preview',
    VOLCENGINE_DOUBAO = 'volcengine-doubao',
    VOLCENGINE_DOUBAO_VIDEO = 'volcengine-doubao-video',
    VOLCENGINE_DOUBAO_3D = 'volcengine-doubao-3d'
}

// Model Configuration
export const MODEL_CONFIG = {
    [ModelType.REPLICATE_FLUX_PRO]: {
        displayName: 'Nano Banana Pro',
        provider: 'Replicate',
        description: 'Highest quality, slower generation',
        maxWidth: 1440,
        maxHeight: 1440,
        estimatedTime: '20-30s'
    },
    [ModelType.REPLICATE_FLUX_SCHNELL]: {
        displayName: 'Flux Schnell',
        provider: 'Replicate',
        description: 'Fast generation, good quality',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '5-10s'
    },
    [ModelType.OPENAI_DALLE3]: {
        displayName: 'GPT Image 1.5',
        provider: 'OpenAI',
        description: 'Creative and detailed',
        maxWidth: 1792,
        maxHeight: 1024,
        estimatedTime: '10-15s'
    },
    [ModelType.GOOGLE_IMAGEN]: {
        displayName: 'Google Imagen',
        provider: 'Google Cloud',
        description: 'Photorealistic results',
        maxWidth: 1536,
        maxHeight: 1536,
        estimatedTime: '15-20s'
    },
    [ModelType.ALIBABA_TONGYI]: {
        displayName: 'Tongyi Wanxiang',
        provider: 'Alibaba Cloud',
        description: '通义万相 - 中文优化',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '10-15s'
    },
    [ModelType.ALIBABA_QWEN_MAX]: {
        displayName: 'Qwen Image Max',
        provider: 'Alibaba Cloud',
        description: 'Qwen-Image-Max - 专业级生成',
        maxWidth: 1664,
        maxHeight: 1024,
        estimatedTime: '10-20s'
    },
    [ModelType.NEWCOIN_GEMINI]: {
        displayName: 'Gemini 3 Pro Image',
        provider: 'Newcoin',
        description: 'Gemini 3 Pro - 高质量图像生成',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '15-30s'
    },
    [ModelType.VOLCENGINE_DOUBAO]: {
        displayName: 'Doubao Seedream',
        provider: 'Volcano Engine',
        description: 'Doubao-Seedream - 火山引擎绘图',
        maxWidth: 2048,
        maxHeight: 2048,
        estimatedTime: '10-20s'
    },
    [ModelType.VOLCENGINE_DOUBAO_VIDEO]: {
        displayName: 'Doubao Seedance',
        provider: 'Volcano Engine',
        description: 'Doubao-Seedance - AI视频生成',
        maxWidth: 1920,
        maxHeight: 1080,
        estimatedTime: '30-60s'
    },
    [ModelType.VOLCENGINE_DOUBAO_3D]: {
        displayName: 'Doubao Seed3D',
        provider: 'Volcano Engine',
        description: 'Doubao-Seed3D - 图片转3D模型',
        maxWidth: 1024,
        maxHeight: 1024,
        estimatedTime: '30-60s'
    }
}
