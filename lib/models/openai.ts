import { ModelProvider, GenerationOptions, GenerationResult } from './types'

export class OpenAIProvider implements ModelProvider {
    name = 'OpenAI'
    private apiKey: string

    constructor(apiKey?: string) {
        this.apiKey = apiKey || process.env.OPENAI_API_KEY || ''
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('OpenAI API key not configured')
        }

        try {
            const OpenAI = (await import('openai')).default
            const openai = new OpenAI({ apiKey: this.apiKey })

            const { width = 1024, height = 1024, quality = 'hd' } = options

            // DALL-E 3 only supports specific sizes
            let size: "1024x1024" | "1792x1024" | "1024x1792" = "1024x1024"
            if (width > height && width >= 1792) {
                size = "1792x1024"
            } else if (height > width && height >= 1792) {
                size = "1024x1792"
            }

            // 使用最新的 GPT Image 1.5 模型
            const response = await openai.images.generate({
                model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1.5",  // 最新模型
                prompt: prompt,
                n: 1,
                size: size,
                quality: quality === 'ultra' ? 'hd' : 'standard',
                response_format: 'url'
            })

            if (!response.data || !response.data[0]) {
                throw new Error('No image generated')
            }

            return {
                imageUrl: response.data[0].url,
                revisedPrompt: response.data[0].revised_prompt,
                model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1.5',
                provider: 'OpenAI',
                generationTime: Date.now() - startTime
            }
        } catch (error: any) {
            console.error('[OpenAIProvider] Error:', error)
            throw new Error(`OpenAI generation failed: ${error.message}`)
        }
    }
}
