import { ModelProvider, GenerationOptions, GenerationResult } from './types'

export class ZaiwenProvider implements ModelProvider {
    name = 'Zaiwen AI'
    private apiKey: string
    private baseUrl: string

    constructor(apiKey?: string, baseUrl?: string) {
        this.apiKey = apiKey || process.env.ZAIWEN_API_KEY || ''
        this.baseUrl = baseUrl || process.env.ZAIWEN_API_URL || 'https://back.zaiwenai.com/api/v1/ai'
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('Zaiwen AI API Key not configured')
        }

        // 映射模型名称
        let model = options.style || 'Seedream-4.0'
        if (model === 'zaiwen-nano-banana') model = 'Nano-Banana'
        if (model === 'zaiwen-seedream') model = 'Seedream-4.0'
        if (model === 'zaiwen-flux') model = 'Flux-2-Pro'

        try {
            console.log(`[ZaiwenProvider] Generating image with model: ${model}`)

            const requestBody: any = {
                model: model,
                prompt: prompt,
                ratio: options.aspectRatio || '1:1',
                translate: false
            }

            if (options.referenceImage) {
                requestBody.image_url = [options.referenceImage]
            } else if (options.referenceImages && options.referenceImages.length > 0) {
                requestBody.image_url = options.referenceImages
            }

            const response = await fetch(`${this.baseUrl}/images/generations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Zaiwen API error: ${response.status} ${errorText}`)
            }

            const result = await response.json()
            const taskId = result.task_id

            if (!taskId) {
                throw new Error('No task_id returned from Zaiwen API')
            }

            console.log(`[ZaiwenProvider] Task created: ${taskId}, polling for result...`)

            // 轮询结果
            const imageUrl = await this.pollTaskResult(taskId)

            return {
                imageUrl,
                model: model,
                provider: 'Zaiwen AI',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }

        } catch (error: any) {
            console.error('[ZaiwenProvider] Error:', error)
            throw new Error(`Zaiwen generation failed: ${error.message}`)
        }
    }

    async generateVideo(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('Zaiwen AI API Key not configured')
        }

        // 映射视频模型名称
        let model = options.style || 'Seedream-4.0'
        if (model === 'veo-3.1') model = 'veo3.1'
        if (model === 'sora-2-pro') model = 'Sora-2'
        if (model === 'veo-3.1-fast') model = 'Veo3.1-Fast'

        try {
            console.log(`[ZaiwenProvider] Generating video with model: ${model}`)

            const requestBody: any = {
                model: model,
                prompt: prompt,
                ratio: options.aspectRatio || '16:9',
                translate: false,
                type: 'video' // 假设通过 type 区分视频生成
            }

            if (options.referenceImage) {
                requestBody.image_url = [options.referenceImage]
            } else if (options.referenceImages && options.referenceImages.length > 0) {
                requestBody.image_url = options.referenceImages
            }

            // 假设视频生成使用相同的 endpoint 或者类似的 pattern
            // 如果后续发现 endpoint 不对，我们将进行调整
            const response = await fetch(`${this.baseUrl}/images/generations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Zaiwen API error: ${response.status} ${errorText}`)
            }

            const result = await response.json()
            const taskId = result.task_id

            if (!taskId) {
                throw new Error('No task_id returned from Zaiwen API')
            }

            console.log(`[ZaiwenProvider] Video task created: ${taskId}, polling for result...`)

            // 轮询结果 (视频生成可能更慢，可以复用 polling 逻辑)
            const videoUrl = await this.pollTaskResult(taskId, 120) // 给予更多时间

            return {
                videoUrl,
                model: model,
                provider: 'Zaiwen AI',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }

        } catch (error: any) {
            console.error('[ZaiwenProvider] Video Error:', error)
            throw new Error(`Zaiwen video generation failed: ${error.message}`)
        }
    }

    private async pollTaskResult(taskId: string, maxAttempts = 60): Promise<string> {
        const pollInterval = 3000 // 3秒

        for (let i = 0; i < maxAttempts; i++) {
            await new Promise(resolve => setTimeout(resolve, pollInterval))

            try {
                const response = await fetch(`${this.baseUrl}/images/fetch`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.apiKey}`
                    },
                    body: JSON.stringify({ task_id: taskId })
                })

                if (!response.ok) {
                    console.warn(`[ZaiwenProvider] Poll failed: ${response.status}`)
                    continue
                }

                const result = await response.json()
                // 常见的状态：IN_PROGRESS、SUCCESS、FAILURE
                const status = result.info?.status || result.status

                if (status === 'SUCCESS') {
                    const imageUrl = result.info?.imageUrl?.[0] || result.imageUrl
                    if (!imageUrl) {
                        throw new Error('No imageUrl in SUCCESS response')
                    }
                    console.log(`[ZaiwenProvider] Generation succeeded! URL: ${imageUrl}`)
                    return imageUrl
                } else if (status === 'FAILURE') {
                    const msg = result.info?.msg || result.msg || 'Unknown error'
                    throw new Error(`Task failed: ${msg}`)
                }

                console.log(`[ZaiwenProvider] Task ${taskId} status: ${status} (attempt ${i + 1}/${maxAttempts})`)

            } catch (e: any) {
                if (e.message.includes('Task failed') || e.message.includes('No imageUrl')) {
                    throw e
                }
                console.error('[ZaiwenProvider] Poll error:', e)
            }
        }

        throw new Error(`Zaiwen generation timed out after ${maxAttempts * pollInterval / 1000} seconds`)
    }
}
