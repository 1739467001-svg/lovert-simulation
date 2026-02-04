import { ModelType, GenerationOptions, GenerationResult, MODEL_CONFIG } from './types'
import { ReplicateProvider } from './replicate'
import { OpenAIProvider } from './openai'
import { AlibabaProvider } from './alibaba'
import { OpenAICompatibleProvider } from './openai-compatible'
import { VolcengineProvider } from './volcengine'
import { GoogleGeminiProvider } from './google-gemini'
import { ZaiwenProvider } from './zaiwen'

export class ModelRouter {
    private providers: Map<string, any> = new Map()

    constructor() {
        // Initialize available providers based on env vars
        if (process.env.REPLICATE_API_TOKEN) {
            this.providers.set('replicate', new ReplicateProvider())
        }
        if (process.env.OPENAI_API_KEY) {
            this.providers.set('openai', new OpenAIProvider())
        }
        if (process.env.ALIBABA_CLOUD_ACCESS_KEY_ID) {
            this.providers.set('alibaba', new AlibabaProvider())
        }

        // Google Gemini 3 Pro Image (Nano Banana Pro) - 优先使用
        if (process.env.GOOGLE_GEMINI_API_KEY) {
            this.providers.set('google-gemini', new GoogleGeminiProvider())
        }

        // Newcoin (OpenAI Compatible) provider - 备用
        if (process.env.NEWCOIN_API_KEY) {
            this.providers.set('newcoin', new OpenAICompatibleProvider({
                baseUrl: process.env.NEWCOIN_API_URL || 'https://api.newcoin.tech',
                apiKey: process.env.NEWCOIN_API_KEY,
                modelId: process.env.NEWCOIN_MODEL_ID || 'gemini-3-pro-image-preview',
                providerName: 'Newcoin (Gemini 3)'
            }))
        }

        this.providers.set('dashscope', new OpenAICompatibleProvider({
            baseUrl: process.env.DASHSCOPE_API_URL ? `${process.env.DASHSCOPE_API_URL}/compatible-mode` : 'https://dashscope.aliyuncs.com/compatible-mode',
            apiKey: process.env.DASHSCOPE_API_KEY || '',
            modelId: process.env.ALIBABA_MODEL_OCR || 'qwen-vl-ocr-latest',
            providerName: 'Aliyun DashScope (Qwen)'
        }))

        if (process.env.ARK_API_KEY) {
            this.providers.set('volcengine', new VolcengineProvider())
        }

        if (process.env.ZAIWEN_API_KEY) {
            this.providers.set('zaiwen', new ZaiwenProvider())
        }

        console.log('[ModelRouter] Initialized providers:', Array.from(this.providers.keys()))
    }

    async generate(
        prompt: string,
        modelType: ModelType = ModelType.NEWCOIN_GEMINI,  // 默认使用 Gemini 3 Pro Image (Nano Banana Pro)
        options: GenerationOptions = {}
    ): Promise<GenerationResult> {

        console.log(`[ModelRouter] Generating with model: ${modelType}`)
        console.log(`[ModelRouter] Prompt: ${prompt}`)

        // 如果 Newcoin 不可用，自动降级到其他可用模型
        if (modelType === ModelType.NEWCOIN_GEMINI && !this.providers.has('newcoin')) {
            console.warn('[ModelRouter] Newcoin not available, falling back to Alibaba Tongyi')
            modelType = ModelType.ALIBABA_TONGYI
        }

        // Route to appropriate provider
        switch (modelType) {
            case ModelType.REPLICATE_FLUX_PRO:
            case ModelType.REPLICATE_FLUX_SCHNELL:
                if (!this.providers.has('replicate')) {
                    throw new Error('Replicate API token not configured. Please add REPLICATE_API_TOKEN to .env.local')
                }
                return await this.providers.get('replicate').generate(prompt, options)

            case ModelType.OPENAI_DALLE3:
                if (!this.providers.has('openai')) {
                    throw new Error('OpenAI API key not configured. Please add OPENAI_API_KEY to .env.local')
                }
                return await this.providers.get('openai').generate(prompt, options)

            case ModelType.GOOGLE_IMAGEN:
                throw new Error('Google Imagen not yet implemented. Please use Replicate or OpenAI.')

            case ModelType.ALIBABA_TONGYI:

            case ModelType.ALIBABA_QWEN_MAX:
            case ModelType.ALIBABA_QWEN_EDIT:
                if (!this.providers.has('alibaba')) {
                    throw new Error('Alibaba Cloud credentials not configured. Please add ALIBABA_CLOUD_ACCESS_KEY_ID to .env.local')
                }

                let aliModel = process.env.ALIBABA_MODEL_IMAGE_WANX || 'wanx-v1'
                if (modelType === ModelType.ALIBABA_QWEN_MAX) {
                    aliModel = process.env.ALIBABA_MODEL_IMAGE_QWEN || 'qwen-image-max'
                } else if (modelType === ModelType.ALIBABA_QWEN_EDIT) {
                    aliModel = 'qwen-image-edit-max'
                }

                const alibabaOptions = { ...options, model: aliModel }

                return await this.providers.get('alibaba').generate(prompt, alibabaOptions)

            case ModelType.NEWCOIN_GEMINI:
                // 优先使用 Google Gemini 3 Pro Image 原生 API
                if (this.providers.has('google-gemini')) {
                    console.log('[ModelRouter] Using Google Gemini 3 Pro Image (Nano Banana Pro)')
                    return await this.providers.get('google-gemini').generate(prompt, options)
                }
                // 降级到 Newcoin
                if (this.providers.has('newcoin')) {
                    console.log('[ModelRouter] Falling back to Newcoin API')
                    return await this.providers.get('newcoin').generate(prompt, options)
                }
                throw new Error('Google Gemini API key not configured. Please add GOOGLE_GEMINI_API_KEY to .env.local')

            case ModelType.VOLCENGINE_DOUBAO:
                if (!this.providers.has('volcengine')) {
                    throw new Error('Volcengine ARK API Key not configured. Please add ARK_API_KEY to .env.local')
                }
                return await this.providers.get('volcengine').generate(prompt, options)

            case ModelType.VOLCENGINE_DOUBAO_VIDEO:
                if (!this.providers.has('volcengine')) {
                    throw new Error('Volcengine ARK API Key not configured')
                }
                const volcProviderVideo = this.providers.get('volcengine') as any
                if (!volcProviderVideo.generateVideo) {
                    throw new Error('Volcengine provider does not support video generation')
                }
                return await volcProviderVideo.generateVideo(prompt, options)

            case ModelType.VOLCENGINE_DOUBAO_3D:
                if (!this.providers.has('volcengine')) {
                    throw new Error('Volcengine ARK API Key not configured')
                }
                const volcProvider3D = this.providers.get('volcengine') as any
                if (!volcProvider3D.generate3D) {
                    throw new Error('Volcengine provider does not support 3D generation')
                }
                return await volcProvider3D.generate3D(prompt, options)

            case ModelType.ZAIWEN_NANO_BANANA:
            case ModelType.ZAIWEN_SEEDREAM:
            case ModelType.ZAIWEN_FLUX:
                if (!this.providers.has('zaiwen')) {
                    throw new Error('Zaiwen AI API key not configured. Please add ZAIWEN_API_KEY to .env.local')
                }
                const zaiwenOptions = { ...options, style: modelType }
                return await this.providers.get('zaiwen').generate(prompt, zaiwenOptions)

            case ModelType.VEO_3_1:
            case ModelType.SORA_2:
            case ModelType.VEO_3_FAST:
                if (!this.providers.has('zaiwen')) {
                    throw new Error('Zaiwen AI API key not configured. Please add ZAIWEN_API_KEY to .env.local')
                }
                const zaiwenVideoProvider = this.providers.get('zaiwen') as any
                const zaiwenVideoOptions = { ...options, style: modelType }
                return await zaiwenVideoProvider.generateVideo(prompt, zaiwenVideoOptions)

            default:
                throw new Error(`Unknown model type: ${modelType}`)
        }
    }

    getAvailableModels(): ModelType[] {
        const available: ModelType[] = []

        if (this.providers.has('replicate')) {
            available.push(ModelType.REPLICATE_FLUX_PRO, ModelType.REPLICATE_FLUX_SCHNELL)
        }
        if (this.providers.has('openai')) {
            available.push(ModelType.OPENAI_DALLE3)
        }
        if (this.providers.has('alibaba')) {
            available.push(ModelType.ALIBABA_TONGYI, ModelType.ALIBABA_QWEN_MAX, ModelType.ALIBABA_QWEN_EDIT)
        }
        if (this.providers.has('google-gemini') || this.providers.has('newcoin')) {
            available.push(ModelType.NEWCOIN_GEMINI)
        }
        if (this.providers.has('volcengine')) {
            available.push(ModelType.VOLCENGINE_DOUBAO)
            available.push(ModelType.VOLCENGINE_DOUBAO_VIDEO)
            available.push(ModelType.VOLCENGINE_DOUBAO_3D)
        }

        if (this.providers.has('zaiwen')) {
            available.push(
                ModelType.ZAIWEN_NANO_BANANA,
                ModelType.ZAIWEN_SEEDREAM,
                ModelType.ZAIWEN_FLUX,
                ModelType.VEO_3_1,
                ModelType.SORA_2,
                ModelType.VEO_3_FAST
            )
        }

        return available
    }

    getModelConfig(modelType: ModelType) {
        return MODEL_CONFIG[modelType]
    }

    getProvider(name: string): any {
        return this.providers.get(name)
    }
}

// Singleton instance
export const modelRouter = new ModelRouter()
