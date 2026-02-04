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
                (process.env.REPLICATE_IMAGE_MODEL || "black-forest-labs/flux-1.1-pro-ultra") as `${string}/${string}`,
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
                model: process.env.REPLICATE_IMAGE_MODEL?.split('/').pop() || 'flux-1.1-pro-ultra',
                provider: 'Replicate',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }
        } catch (error: any) {
            console.error('[ReplicateProvider] Error:', error)
            throw new Error(`Replicate generation failed: ${error.message}`)
        }
    }

    async explodeImage(imageUrl: string): Promise<{ success: boolean; layers: any[] }> {
        console.log('[ReplicateProvider] Exploding image using Qwen-Image-Layered')
        const startTime = Date.now()

        if (!this.apiToken) {
            throw new Error('Replicate API token not configured')
        }

        try {
            const Replicate = (await import('replicate')).default
            const replicate = new Replicate({ auth: this.apiToken })

            // Model: qwen/qwen-image-layered
            // https://replicate.com/qwen/qwen-image-layered
            // Note: Version is hidden, so we use the model owner/name format directly.
            // Explicitly cast to any because type definition might expect a version hash.
            const output = await replicate.run(
                (process.env.REPLICATE_EXPLODE_MODEL || "qwen/qwen-image-layered") as any,
                {
                    input: {
                        image: imageUrl
                    }
                }
            ) as any

            // Output is typically an array of image URLs (layers)
            // [layer1_url, layer2_url, ...]
            console.log('[ReplicateProvider] Qwen-Image-Layered output type:', typeof output)
            console.log('[ReplicateProvider] Qwen-Image-Layered output isArray:', Array.isArray(output))
            console.log('[ReplicateProvider] Qwen-Image-Layered output raw:', JSON.stringify(output, null, 2))

            if (!Array.isArray(output) || output.length === 0) {
                throw new Error('Invalid output from Qwen-Image-Layered')
            }

            const layers = output.map((layerUrl: any, index: number) => ({
                name: `Layer ${index + 1}`,
                url: String(layerUrl),
                type: index === 0 ? 'background' : 'subject', // First layer is usually bg? No, actually Qwen usually separates BG and subjects. Let's assume generic type.
                // Actually, Qwen output might just be layers. Let's inspect usually.
                // Typically strictly layered. Let's just treat them all as layers.
                // But app expects 'background' vs 'subject' for some logic?
                // Let's stick to generic keys for now, but index 0 as 'background' is a safe fallback for stacking order.
                editable: true,
                index: index
            }))

            console.log(`[ReplicateProvider] Generated ${layers.length} layers in ${(Date.now() - startTime) / 1000}s`)

            return {
                success: true,
                layers: layers
            }

        } catch (error: any) {
            console.error('[ReplicateProvider] Explode error:', error)
            throw new Error(`Replicate explode failed: ${error.message}`)
        }
    }
}
