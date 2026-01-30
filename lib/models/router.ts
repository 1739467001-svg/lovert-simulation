import { ModelType, GenerationOptions, GenerationResult, MODEL_CONFIG } from './types'
import { ReplicateProvider } from './replicate'
import { OpenAIProvider } from './openai'
import { AlibabaProvider } from './alibaba'
import { OpenAICompatibleProvider } from './openai-compatible'
import { VolcengineProvider } from './volcengine'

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
        // Newcoin (OpenAI Compatible) provider
        if (process.env.NEWCOIN_API_KEY) {
            this.providers.set('newcoin', new OpenAICompatibleProvider({
                baseUrl: process.env.NEWCOIN_API_URL || 'https://api.newcoin.tech',
                apiKey: process.env.NEWCOIN_API_KEY,
                modelId: process.env.NEWCOIN_MODEL_ID || 'gemini-1.5-flash',
                providerName: 'Newcoin (Gemini)'
            }))
        }
        this.providers.set('dashscope', new OpenAICompatibleProvider({
            baseUrl: process.env.DASHSCOPE_API_URL ? `${process.env.DASHSCOPE_API_URL}/compatible-mode` : 'https://dashscope.aliyuncs.com/compatible-mode',
            apiKey: process.env.DASHSCOPE_API_KEY || '',
            modelId: process.env.ALIBABA_MODEL_OCR || 'qwen-vl-ocr-latest',
            providerName: 'Aliyun DashScope (Qwen)'
        }))

        // Volcengine
        if (process.env.ARK_API_KEY) {
            this.providers.set('volcengine', new VolcengineProvider())
        }
    }

    async generate(
        prompt: string,
        modelType: ModelType = ModelType.NEWCOIN_GEMINI,
        options: GenerationOptions = {}
    ): Promise<GenerationResult> {

        console.log(`[ModelRouter] Generating with model: ${modelType}`)
        console.log(`[ModelRouter] Prompt: ${prompt}`)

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
                if (!this.providers.has('alibaba')) {
                    throw new Error('Alibaba Cloud credentials not configured. Please add ALIBABA_CLOUD_ACCESS_KEY_ID to .env.local')
                }
                const alibabaOptions = { ...options, model: modelType === ModelType.ALIBABA_QWEN_MAX ? (process.env.ALIBABA_MODEL_IMAGE_QWEN || 'qwen-image-max') : (process.env.ALIBABA_MODEL_IMAGE_WANX || 'wanx-v1') }

                return await this.providers.get('alibaba').generate(prompt, alibabaOptions)

            case ModelType.NEWCOIN_GEMINI:
                if (!this.providers.has('newcoin')) {
                    throw new Error('Newcoin API key not configured. Please add NEWCOIN_API_KEY to .env.local')
                }
                return await this.providers.get('newcoin').generate(prompt, options)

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
            available.push(ModelType.ALIBABA_TONGYI, ModelType.ALIBABA_QWEN_MAX)
        }
        if (this.providers.has('newcoin')) {
            available.push(ModelType.NEWCOIN_GEMINI)
        }
        if (this.providers.has('volcengine')) {
            available.push(ModelType.VOLCENGINE_DOUBAO)
            available.push(ModelType.VOLCENGINE_DOUBAO_VIDEO)
            available.push(ModelType.VOLCENGINE_DOUBAO_3D)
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
