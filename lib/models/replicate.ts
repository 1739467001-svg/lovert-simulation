import { ModelProvider, GenerationOptions, GenerationResult } from './types'

export class ReplicateProvider implements ModelProvider {
    name = 'Replicate'
    private apiToken: string

    constructor(apiToken?: string) {
        this.apiToken = apiToken || process.env.REPLICATE_API_TOKEN || ''
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiToken) {
            throw new Error('Replicate API token not configured')
        }

        try {
            // Use Replicate SDK
            const Replicate = (await import('replicate')).default
            const replicate = new Replicate({ auth: this.apiToken })

            const { width = 1024, height = 1024, steps = 28, seed } = options

            // Use latest Flux model - Flux 1.1 Pro Ultra (最新版本)
            // 可选模型:
            // - "black-forest-labs/flux-1.1-pro-ultra" (最新最强)
            // - "black-forest-labs/flux-pro" (稳定版)
            // - "black-forest-labs/flux-dev" (开发版)
            // - "black-forest-labs/flux-schnell" (快速版)
            const output = await replicate.run(
                "black-forest-labs/flux-1.1-pro-ultra",
                {
                    input: {
                        prompt: prompt,
                        width: width,
                        height: height,
                        num_inference_steps: steps,
                        guidance_scale: 3.5,
                        output_format: "webp",
                        output_quality: 90,
                        aspect_ratio: `${width}:${height}`,
                        ...(seed && { seed })
                    }
                }
            ) as any

            const imageUrl = Array.isArray(output) ? output[0] : output

            return {
                imageUrl: imageUrl,
                model: 'flux-1.1-pro-ultra',
                provider: 'Replicate',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }
        } catch (error: any) {
            console.error('[ReplicateProvider] Error:', error)
            throw new Error(`Replicate generation failed: ${error.message}`)
        }
    }
}
