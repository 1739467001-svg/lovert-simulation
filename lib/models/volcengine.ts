import { ModelProvider, GenerationOptions, GenerationResult, Message } from './types'
import crypto from 'crypto'
import { createCanvas, loadImage } from 'canvas'

export interface ResponseMessage {
    role: 'user' | 'assistant' | 'system'
    content: any[]
}

export interface ResponseTool {
    type: string
    max_keyword?: number
    limit?: number
    sources?: string[]
    user_location?: {
        type: string
        country: string
        region: string
        city: string
    }
}

export interface ResponseChoice {
    message: {
        role: string
        content: any[]
    }
    finish_reason: string
}

export class VolcengineProvider implements ModelProvider {
    name = 'Volcano Engine'
    private apiKey: string
    private visualApiKey: string
    private accessKeyId: string
    private secretAccessKey: string

    constructor(apiKey?: string) {
        this.apiKey = apiKey || process.env.ARK_API_KEY || ''
        this.visualApiKey = process.env.VOLCENGINE_VISUAL_API_KEY || this.apiKey
        this.accessKeyId = process.env.VOLCENGINE_ACCESS_KEY_ID || ''
        this.secretAccessKey = process.env.VOLCENGINE_SECRET_ACCESS_KEY || ''
    }

    /**
     * Volcengine Ark Responses API (Streaming)
     * Supports web_search tool
     */
    async chatStream(
        messages: Message[],
        options: {
            model?: string
            tools?: ResponseTool[]
            stream?: boolean
            onDelta?: (chunk: any) => void
        } = {}
    ) {
        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        const model = options.model || process.env.VOLCENGINE_TEXT_MODEL || 'doubao-seed-1-6-250615'
        const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'

        // Format messages for Responses API
        const formattedMessages = messages.map(msg => ({
            role: msg.role === 'agent' ? 'assistant' : msg.role,
            content: [
                {
                    type: 'input_text',
                    text: msg.content
                }
            ]
        }))

        const body = {
            model,
            input: formattedMessages,
            tools: options.tools || [
                {
                    type: 'web_search',
                    max_keyword: 3,
                    sources: ['douyin', 'moji', 'toutiao']
                }
            ],
            stream: options.stream !== false
        }

        const response = await fetch(`${baseUrl}/responses`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Volcengine Responses API error: ${response.status} - ${errorText}`)
        }

        if (options.stream === false) {
            const result = await response.json()
            return result
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('Failed to get stream reader')

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6)
                    if (data === '[DONE]') continue
                    try {
                        const parsed = JSON.parse(data)
                        options.onDelta?.(parsed)
                    } catch (e) {
                        console.error('Failed to parse SSE data:', data, e)
                    }
                }
            }
        }
    }

    // 生成火山引擎签名
    private generateSignature(
        method: string,
        path: string,
        query: string,
        headers: Record<string, string>,
        body: string,
        timestamp: string
    ): string {
        // 1. 构建 Canonical Request
        const canonicalHeaders = Object.keys(headers)
            .sort()
            .map(key => `${key.toLowerCase()}:${headers[key].trim()}`)
            .join('\n')

        const signedHeaders = Object.keys(headers)
            .sort()
            .map(key => key.toLowerCase())
            .join(';')

        const hashedPayload = crypto.createHash('sha256').update(body).digest('hex')

        const canonicalRequest = [
            method,
            path,
            query,
            canonicalHeaders,
            '',
            signedHeaders,
            hashedPayload
        ].join('\n')

        // 2. 构建 String to Sign
        const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex')
        const shortDate = timestamp.split('T')[0]
        const credentialScope = `${shortDate}/cn-north-1/cv/request`

        const stringToSign = [
            'HMAC-SHA256',
            timestamp,
            credentialScope,
            hashedCanonicalRequest
        ].join('\n')

        // 3. 计算签名
        const kDate = crypto.createHmac('sha256', this.secretAccessKey).update(shortDate).digest()
        const kRegion = crypto.createHmac('sha256', kDate).update('cn-north-1').digest()
        const kService = crypto.createHmac('sha256', kRegion).update('cv').digest()
        const kSigning = crypto.createHmac('sha256', kService).update('request').digest()
        const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex')

        return signature
    }

    // 构建授权头
    private buildAuthorizationHeader(
        method: string,
        path: string,
        query: string,
        headers: Record<string, string>,
        body: string,
        timestamp: string
    ): string {
        const signature = this.generateSignature(method, path, query, headers, body, timestamp)
        const shortDate = timestamp.split('T')[0]
        const signedHeaders = Object.keys(headers)
            .sort()
            .map(key => key.toLowerCase())
            .join(';')

        return `HMAC-SHA256 Credential=${this.accessKeyId}/${shortDate}/cn-north-1/cv/request, SignedHeaders=${signedHeaders}, Signature=${signature}`
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        const { width = 2048, height = 2048 } = options

        // Default to the model specified by user request: doubao-seedream-5-0-250128 (最新版本)
        const model = process.env.VOLCENGINE_MODEL_IMAGE || 'doubao-seedream-5-0-250128'

        try {
            console.log(`[VolcengineProvider] Generating image with model: ${model}`)
            console.log(`[VolcengineProvider] Prompt: ${prompt}`)

            // Doubao 4.5/4.0 requires min 3,686,400 pixels (approx 2K)
            // If requested size is small (e.g. 1024x1024), default to "2K"
            let sizeParam = "2K"
            const pixelCount = width * height
            if (pixelCount >= 3686400) {
                if (width === 4096 && height === 4096) sizeParam = "4K"
                else sizeParam = `${width}x${height}`
            }

            const requestBody: any = {
                model: model,
                prompt: prompt,
                sequential_image_generation: 'disabled',
                response_format: 'url',
                size: sizeParam,
                stream: false,
                watermark: false  // 关闭水印
            }

            // Add reference image if provided (for image-to-image)
            if (options.referenceImage) {
                requestBody.image = options.referenceImage
            }

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const response = await fetch(`${baseUrl}/images/generations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine/Doubao API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] Response:', JSON.stringify(result, null, 2))

            // Extract image URL
            // Based on user request response_format: 'url'
            // Standard OpenAI-like response structure usually has data[0].url
            const imageUrl = result.data?.[0]?.url

            if (!imageUrl) {
                throw new Error('No image URL in Volcengine response')
            }

            return {
                imageUrl,
                model: model,
                provider: 'Volcano Engine',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt // API might not return revised prompt
            }

        } catch (error: any) {
            console.error('[VolcengineProvider] Error:', error)
            throw new Error(`Volcengine generation failed: ${error.message}`)
        }
    }
    /**
     * 删除或取消视频/3D生成任务
     */
    async deleteTask(taskId: string): Promise<{
        success: boolean
        message: string
    }> {
        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        try {
            console.log(`[VolcengineProvider] Deleting task: ${taskId}`)

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const response = await fetch(`${baseUrl}/contents/generations/tasks/${taskId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                }
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Volcengine delete task API error: ${errorText}`)
            }

            const result = await response.json()
            console.log(`[VolcengineProvider] Task deleted successfully`)

            return {
                success: true,
                message: 'Task deleted successfully'
            }

        } catch (error: any) {
            console.error('[VolcengineProvider] Delete task error:', error)
            throw new Error(`Volcengine delete task failed: ${error.message}`)
        }
    }

    /**
     * 查询视频生成任务列表
     */
    async listVideoTasks(params: {
        pageNum?: number // 1-500
        pageSize?: number // 1-500
        status?: 'queued' | 'running' | 'cancelled' | 'succeeded' | 'failed'
        taskIds?: string[] // 任务ID列表
        model?: string // 模型ID
        serviceTier?: 'default' | 'flex'
    } = {}): Promise<{
        total: number
        items: Array<{
            id: string
            model: string
            status: string
            content?: {
                video_url: string
                last_frame_url?: string
            }
            error?: {
                code: string
                message: string
            }
            created_at: number
            updated_at: number
            seed: number
            resolution: string
            ratio: string
            duration?: number
            frames?: number
            framespersecond: number
            generate_audio?: boolean
            draft?: boolean
            draft_task_id?: string
            service_tier: string
            execution_expires_after: number
            usage: {
                completion_tokens: number
                total_tokens: number
            }
        }>
    }> {
        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        try {
            // 构建查询参数
            const queryParams = new URLSearchParams()

            if (params.pageNum) {
                queryParams.append('page_num', params.pageNum.toString())
            }
            if (params.pageSize) {
                queryParams.append('page_size', params.pageSize.toString())
            }
            if (params.status) {
                queryParams.append('filter.status', params.status)
            }
            if (params.taskIds && params.taskIds.length > 0) {
                params.taskIds.forEach(id => {
                    queryParams.append('filter.task_ids', id)
                })
            }
            if (params.model) {
                queryParams.append('filter.model', params.model)
            }
            if (params.serviceTier) {
                queryParams.append('filter.service_tier', params.serviceTier)
            }

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const url = `${baseUrl}/contents/generations/tasks?${queryParams.toString()}`

            console.log('[VolcengineProvider] Listing video tasks:', url)

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                }
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Volcengine list video tasks API error: ${errorText}`)
            }

            const result = await response.json()
            console.log(`[VolcengineProvider] Found ${result.total} tasks`)

            return result

        } catch (error: any) {
            console.error('[VolcengineProvider] List video tasks error:', error)
            throw new Error(`Volcengine list video tasks failed: ${error.message}`)
        }
    }

    async generateVideo(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        // 默认使用最新的 Seedance 1.5 pro
        const model = process.env.VOLCENGINE_MODEL_VIDEO || 'doubao-seedance-1-5-pro-251215'

        try {
            console.log(`[VolcengineProvider] Generating video with model: ${model}`)

            // Construct content array
            const content: any[] = [
                {
                    type: "text",
                    text: prompt
                }
            ]

            // 支持图生视频的多种模式
            if (options.referenceImages && options.referenceImages.length > 0) {
                // 首尾帧模式：2张图片
                if (options.referenceImages.length === 2) {
                    content.push({
                        type: "image_url",
                        image_url: {
                            url: options.referenceImages[0]
                        },
                        role: "first_frame"
                    })
                    content.push({
                        type: "image_url",
                        image_url: {
                            url: options.referenceImages[1]
                        },
                        role: "last_frame"
                    })
                }
                // 参考图模式：1-4张图片（仅 Seedance 1.0 lite i2v 支持）
                else if (options.referenceImages.length > 2) {
                    options.referenceImages.forEach(imgUrl => {
                        content.push({
                            type: "image_url",
                            image_url: {
                                url: imgUrl
                            },
                            role: "reference_image"
                        })
                    })
                }
                // 首帧模式：1张图片
                else {
                    content.push({
                        type: "image_url",
                        image_url: {
                            url: options.referenceImages[0]
                        },
                        role: "first_frame"
                    })
                }
            } else if (options.referenceImage) {
                // 兼容旧的单图片参数
                content.push({
                    type: "image_url",
                    image_url: {
                        url: options.referenceImage
                    },
                    role: "first_frame"
                })
            }

            // 构建请求体
            const requestBody: any = {
                model: model,
                content: content
            }

            // 添加视频参数（新方式，直接在 request body 中传入）
            if (options.resolution) {
                requestBody.resolution = options.resolution // 480p, 720p, 1080p
            }
            if (options.ratio) {
                requestBody.ratio = options.ratio // 16:9, 4:3, 1:1, 3:4, 9:16, 21:9, adaptive
            }
            if (options.duration) {
                requestBody.duration = options.duration // 2-12秒，或 -1 表示自动选择
            }
            if (options.seed !== undefined) {
                requestBody.seed = options.seed // -1 或 [0, 2^32-1]
            }
            if (options.cameraFixed !== undefined) {
                requestBody.camera_fixed = options.cameraFixed // true/false
            }
            if (options.watermark !== undefined) {
                requestBody.watermark = options.watermark // true/false
            } else {
                requestBody.watermark = false // 默认不加水印
            }

            // Seedance 1.5 pro 特有参数
            if (options.generateAudio !== undefined) {
                requestBody.generate_audio = options.generateAudio // true/false，是否生成音频
            }
            if (options.draft !== undefined) {
                requestBody.draft = options.draft // true/false，是否生成样片
            }
            if (options.returnLastFrame !== undefined) {
                requestBody.return_last_frame = options.returnLastFrame // true/false，是否返回尾帧
            }

            // 服务等级和超时设置
            if (options.serviceTier) {
                requestBody.service_tier = options.serviceTier // default 或 flex
            }
            if (options.executionExpiresAfter) {
                requestBody.execution_expires_after = options.executionExpiresAfter // 3600-259200秒
            }

            // 回调地址
            if (options.callbackUrl) {
                requestBody.callback_url = options.callbackUrl
            }

            console.log('[VolcengineProvider] Request body:', JSON.stringify(requestBody, null, 2))

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const response = await fetch(`${baseUrl}/contents/generations/tasks`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Volcengine/Doubao Video API error: ${errorText}`)
            }

            const result = await response.json()

            if (!result.id) {
                throw new Error('No task ID in Volcengine video response')
            }

            console.log(`[VolcengineProvider] Video task created: ${result.id}`)

            // Poll for result
            const taskResult = await this.pollVideoTaskResult(result.id)

            return {
                videoUrl: taskResult.videoUrl,
                lastFrameUrl: taskResult.lastFrameUrl,
                duration: taskResult.duration,
                ratio: taskResult.ratio,
                resolution: taskResult.resolution,
                model: model,
                provider: 'Volcano Engine',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }

        } catch (error: any) {
            console.error('[VolcengineProvider] Video error:', error)
            throw new Error(`Volcengine video generation failed: ${error.message}`)
        }
    }

    async generate3D(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        // 默认使用最新的 Seed3D 1.0
        const model = process.env.VOLCENGINE_MODEL_3D || 'doubao-seed3d-1-0-250928'

        try {
            console.log(`[VolcengineProvider] Generating 3D with model: ${model}`)

            if (!options.referenceImage) {
                throw new Error('Reference image is required for 3D generation')
            }

            // 构建文本参数
            // 默认参数：中等面数（100000面）+ glb 格式
            let textParams = prompt || '--subdivisionlevel medium --fileformat glb'

            // 如果用户没有指定参数，使用默认值
            if (!textParams.includes('--subdivisionlevel')) {
                textParams += ' --subdivisionlevel medium'
            }
            if (!textParams.includes('--fileformat')) {
                textParams += ' --fileformat glb'
            }

            // Construct content array
            const content: any[] = [
                {
                    type: "text",
                    text: textParams
                },
                {
                    type: "image_url",
                    image_url: {
                        url: options.referenceImage
                    }
                }
            ]

            const requestBody: any = {
                model: model,
                content: content
            }

            // 回调地址
            if (options.callbackUrl) {
                requestBody.callback_url = options.callbackUrl
            }

            console.log('[VolcengineProvider] 3D Request body:', JSON.stringify(requestBody, null, 2))

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const response = await fetch(`${baseUrl}/contents/generations/tasks`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Volcengine/Doubao 3D API error: ${errorText}`)
            }

            const result = await response.json()

            if (!result.id) {
                throw new Error('No task ID in Volcengine 3D response')
            }

            console.log(`[VolcengineProvider] 3D task created: ${result.id}`)

            // Poll for result (3D 生成耗时较长，需要更长的轮询时间)
            const taskResult = await this.poll3DTaskResult(result.id)

            return {
                modelUrl: taskResult.modelUrl,
                model: model,
                provider: 'Volcano Engine',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt,
                metadata: {
                    usage: taskResult.usage
                }
            }

        } catch (error: any) {
            console.error('[VolcengineProvider] 3D error:', error)
            throw new Error(`Volcengine 3D generation failed: ${error.message}`)
        }
    }

    private async poll3DTaskResult(taskId: string, maxAttempts = 180): Promise<{
        modelUrl: string
        usage?: {
            completion_tokens: number
            total_tokens: number
        }
    }> {
        // 3D 生成耗时较长（5-15分钟），增加轮询次数
        // 180次 × 10秒 = 1800秒 = 30分钟
        const pollInterval = 10000 // 10秒

        for (let i = 0; i < maxAttempts; i++) {
            await new Promise(resolve => setTimeout(resolve, pollInterval))

            try {
                const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
                const response = await fetch(`${baseUrl}/contents/generations/tasks/${taskId}`, {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.apiKey}`
                    }
                })

                if (!response.ok) {
                    console.warn(`[VolcengineProvider] Poll failed: ${response.status}`)
                    continue
                }

                const result = await response.json()
                const status = result.status

                // 每分钟打印一次进度（避免日志过多）
                if (i % 6 === 0 || status === 'succeeded' || status === 'failed') {
                    const elapsedMinutes = Math.floor((i * pollInterval) / 60000)
                    const elapsedSeconds = Math.floor(((i * pollInterval) % 60000) / 1000)
                    console.log(`[VolcengineProvider] 3D Task ${taskId} status: ${status} (${elapsedMinutes}m ${elapsedSeconds}s elapsed)`)
                }

                if (status === 'succeeded') {
                    // 检查 3D 模型 URL（根据文档，应该在 content.video_url 字段）
                    let modelUrl = result.content?.video_url

                    // 尝试其他可能的字段
                    if (!modelUrl) {
                        modelUrl = result.content?.binary_data_url ||
                            result.content?.[0]?.binary_data_url ||
                            result.model_url ||
                            result.url
                    }

                    if (!modelUrl) {
                        console.log('3D Result Structure:', JSON.stringify(result, null, 2))
                        throw new Error('No 3D model URL in succeeded task result')
                    }

                    const totalTime = Math.floor((i * pollInterval) / 1000)
                    console.log(`[VolcengineProvider] 3D generation succeeded after ${totalTime}s!`)
                    console.log('[VolcengineProvider] 3D Model URL:', modelUrl)

                    return {
                        modelUrl: modelUrl,
                        usage: result.usage
                    }
                } else if (status === 'failed' || status === 'cancelled') {
                    const errorMsg = result.error?.message || 'Unknown error'
                    console.error(`[VolcengineProvider] 3D task ${status}:`, errorMsg)
                    throw new Error(`3D task ${status}: ${errorMsg}`)
                } else if (status === 'expired') {
                    throw new Error('3D task expired (timeout)')
                }

                // If queued/running, continue loop
                // 不需要每次都打印，避免日志过多

            } catch (e: any) {
                if (e.message.includes('failed') || e.message.includes('expired') || e.message.includes('No 3D model URL')) {
                    throw e
                }
                console.error('[VolcengineProvider] Poll error:', e)
                // 继续轮询，不要因为单次失败就放弃
            }
        }

        const totalMinutes = Math.floor((maxAttempts * pollInterval) / 60000)
        throw new Error(`3D generation timed out after ${totalMinutes} minutes. Task ID: ${taskId}. Please check the task status manually using the listVideoTasks API.`)
    }

    private async pollVideoTaskResult(taskId: string, maxAttempts = 200): Promise<{
        videoUrl: string
        lastFrameUrl?: string
        duration?: number
        ratio?: string
        resolution?: string
    }> {
        // Doubao Seedance 视频生成通常需要 5-10 分钟
        // 增加轮询次数到 200 次，每次 5 秒，总共最多等待 16.6 分钟
        const pollInterval = 5000 // 5秒间隔

        for (let i = 0; i < maxAttempts; i++) {
            await new Promise(resolve => setTimeout(resolve, pollInterval))

            try {
                const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
                const response = await fetch(`${baseUrl}/contents/generations/tasks/${taskId}`, {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.apiKey}`
                    }
                })

                if (!response.ok) {
                    console.warn(`[VolcengineProvider] Poll failed: ${response.status}`)
                    continue
                }

                const result = await response.json()
                const status = result.status

                // 每30秒打印一次进度（避免日志过多）
                if (i % 6 === 0 || status === 'succeeded' || status === 'failed') {
                    const elapsedMinutes = Math.floor((i * pollInterval) / 60000)
                    const elapsedSeconds = Math.floor(((i * pollInterval) % 60000) / 1000)
                    console.log(`[VolcengineProvider] Task ${taskId} status: ${status} (${elapsedMinutes}m ${elapsedSeconds}s elapsed)`)
                }

                if (status === 'succeeded') {
                    // 提取视频 URL
                    const videoUrl = result.content?.video_url
                    if (!videoUrl) {
                        console.error('[VolcengineProvider] Task result:', JSON.stringify(result, null, 2))
                        throw new Error('No video URL in succeeded task result')
                    }

                    const totalTime = Math.floor((i * pollInterval) / 1000)
                    console.log(`[VolcengineProvider] Video generation succeeded after ${totalTime}s!`)
                    console.log('[VolcengineProvider] Video URL:', videoUrl)

                    // 返回完整的任务结果
                    return {
                        videoUrl: videoUrl,
                        lastFrameUrl: result.content?.last_frame_url,
                        duration: result.duration,
                        ratio: result.ratio,
                        resolution: result.resolution
                    }
                } else if (status === 'failed' || status === 'cancelled') {
                    const errorMsg = result.error?.message || 'Unknown error'
                    console.error(`[VolcengineProvider] Task ${status}:`, errorMsg)
                    throw new Error(`Video task ${status}: ${errorMsg}`)
                } else if (status === 'expired') {
                    throw new Error('Video task expired (timeout)')
                }

                // If queued/running, continue loop
                // 不需要每次都打印，避免日志过多

            } catch (e: any) {
                if (e.message.includes('failed') || e.message.includes('expired') || e.message.includes('No video URL')) {
                    throw e
                }
                console.error('[VolcengineProvider] Poll error:', e)
                // 继续轮询，不要因为单次失败就放弃
            }
        }

        const totalMinutes = Math.floor((maxAttempts * pollInterval) / 60000)
        throw new Error(`Video generation timed out after ${totalMinutes} minutes. Task ID: ${taskId}. Please check the task status manually using the listVideoTasks API.`)
    }

    private async pollTaskResult(taskId: string, maxAttempts = 60): Promise<string> {
        const result = await this.pollVideoTaskResult(taskId, maxAttempts)
        return result.videoUrl
    }

    // 智能分割 - 移除背景
    async removeBackground(imageUrl: string): Promise<string> {
        console.log('[VolcengineProvider] Removing background using entity_seg')

        try {
            const result = await this.entitySegmentation(imageUrl, {
                return_format: 1, // 返回最大实体
                max_entity: 1,
                refine_mask: 1 // 精细化mask
            })

            if (result.image_urls && result.image_urls.length > 0) {
                return result.image_urls[0]
            }

            throw new Error('No foreground image returned from entity_seg')
        } catch (error: any) {
            console.error('[VolcengineProvider] Remove background error:', error)
            throw new Error(`Volcengine remove background failed: ${error.message}`)
        }
    }

    // 智能分割 - 分解图层
    async explodeImage(imageUrl: string): Promise<{ success: boolean; layers: any[] }> {
        console.log('[VolcengineProvider] Exploding image using entity_seg + OCR')

        try {
            const layers: any[] = []

            // Step 1: 智能分割获取实体
            const segResult = await this.entitySegmentation(imageUrl, {
                return_format: 1, // 返回所有实体
                max_entity: 20,
                refine_mask: 1
            })

            // 添加背景层（原图）
            layers.push({
                name: 'background',
                url: imageUrl,
                type: 'background',
                editable: true
            })

            // 添加分割出的实体层
            if (segResult.image_urls && segResult.image_urls.length > 0) {
                segResult.image_urls.forEach((url: string, index: number) => {
                    layers.push({
                        name: `entity_${index + 1}`,
                        url: url,
                        type: index === 0 ? 'subject' : 'entity',
                        editable: true,
                        score: segResult.seg_score?.[index] || 0
                    })
                })
            }

            // Step 2: OCR 提取文字并进行抠图处理
            try {
                console.log('[VolcengineProvider] Extracting text with OCR...')
                const textData = await this.extractTextOCR(imageUrl)
                if (textData.length > 0) {
                    // Process text into Smart Image Layers (Cropped & Segmented)
                    console.log('[VolcengineProvider] Processing text layers into smart images...')
                    const processedTextLayers = await this.processTextLayers(imageUrl, textData)
                    layers.push(...processedTextLayers)
                    console.log(`[VolcengineProvider] Added ${processedTextLayers.length} text layers`)
                }
            } catch (ocrError: any) {
                console.warn('[VolcengineProvider] OCR extraction failed (non-critical):', ocrError.message)
                // OCR 失败不影响主流程，继续返回分割结果
            }

            // Step 3: Clean Background (Remove extracted text regions)
            if (layers.length > 1) { // If we have more than just background
                const rectsToRemove: any[] = []

                layers.forEach(l => {
                    // Collect text-image regions
                    if (l.subtype === 'text-image' && typeof l.x === 'number' && typeof l.width === 'number') {
                        rectsToRemove.push({ x: l.x, y: l.y, width: l.width, height: l.height })
                    }
                })

                if (rectsToRemove.length > 0) {
                    console.log(`[VolcengineProvider] Cleaning background: removing ${rectsToRemove.length} regions...`)
                    try {
                        const cleanBgUrl = await this.cleanBackground(imageUrl, rectsToRemove)

                        // Update background layer
                        const bgLayer = layers.find(l => l.type === 'background')
                        if (bgLayer) {
                            bgLayer.url = cleanBgUrl
                            console.log('[VolcengineProvider] Background cleaned and updated.')
                        }
                    } catch (bgError: any) {
                        console.warn('[VolcengineProvider] Background cleaning failed:', bgError.message)
                    }
                }
            }

            return {
                success: true,
                layers: layers
            }
        } catch (error: any) {
            console.error('[VolcengineProvider] Explode image error:', error)
            throw new Error(`Volcengine explode image failed: ${error.message}`)
        }
    }

    // Process text layers with segmentation
    private async processTextLayers(imageUrl: string, textLayers: any[]): Promise<any[]> {
        const results: any[] = []

        console.log(`[VolcengineProvider] Processing ${textLayers.length} text layers into smart images...`)

        for (const item of textLayers) {
            try {
                // Calculate area to check size
                const totalPixels = item.width * item.height

                // Allow smaller text, rely on padding to reach 128x128
                // Skip only if extremely small (e.g. noise < 100px)
                if (totalPixels < 100) {
                    console.warn(`[VolcengineProvider] Text too small (${Math.round(item.width)}×${Math.round(item.height)}), skipping`)
                    results.push(item)
                    continue
                }

                console.log(`[VolcengineProvider] Processing text: "${item.text.slice(0, 20)}..." (${Math.round(item.width)}×${Math.round(item.height)})`)

                // Generate crop URL with padding to ensure minimum size 128x128 (16384 px)
                // paddingScale = sqrt(TargetArea / CurrentArea)
                const targetArea = 20000 // Aim slightly higher than 128x128
                const paddingScale = Math.max(1.5, Math.sqrt(targetArea / totalPixels))

                const cropUrl = this.generateCropUrl(imageUrl, item.rect, paddingScale)
                console.log(`[VolcengineProvider] Crop URL (padding ${paddingScale.toFixed(2)}):`, cropUrl)

                // Add a small delay
                if (results.length > 0) {
                    await new Promise(resolve => setTimeout(resolve, 800))
                }

                // Use entity_seg API
                const segResult = await this.entitySegmentation(cropUrl, {
                    return_format: 1, // Return entity layers
                    max_entity: 1,
                    refine_mask: 1
                })

                // Handle both image_urls and binary_data_base64
                let finalUrl: string | undefined = undefined

                if (segResult.image_urls && segResult.image_urls.length > 0) {
                    finalUrl = segResult.image_urls[0]
                } else if (segResult.binary_data_base64 && segResult.binary_data_base64.length > 0) {
                    // Convert base64 to data URL
                    finalUrl = `data:image/png;base64,${segResult.binary_data_base64[0]}`
                }

                if (finalUrl) {
                    console.log(`[VolcengineProvider] ✅ Segmentation successful for "${item.text.slice(0, 10)}..."`)

                    results.push({
                        name: `text_img_${item.name}`,
                        type: 'image',
                        subtype: 'text-image',
                        url: finalUrl,
                        x: item.x, // We use original coordinates; Frontend places them correctly relative to original image
                        y: item.y,
                        width: item.width,
                        height: item.height,
                        editable: true,
                        ocrText: item.text,
                        ocrRotation: item.rotation,
                        ocrStyle: item.style || 'body'
                    })
                } else {
                    console.warn(`[VolcengineProvider] ❌ Segmentation returned no images for "${item.text}"`)
                    results.push(item)
                }

            } catch (e: any) {
                console.warn(`[VolcengineProvider] ❌ Failed to segment text "${item.text}"`, e.message)
                results.push(item)
            }
        }

        console.log(`[VolcengineProvider] Processed ${results.length} layers (${results.filter(r => r.subtype === 'text-image').length} images, ${results.filter(r => r.type === 'text').length} text)`)
        return results
    }



    // Clean background by removing regions using inpainting
    private async cleanBackground(imageUrl: string, rects: { x: number, y: number, width: number, height: number }[]): Promise<string> {
        console.log(`[VolcengineProvider] cleanBackground: removing ${rects.length} regions...`)
        try {
            // Load image to get dimensions
            const image = await loadImage(imageUrl)
            const width = image.width
            const height = image.height

            // Create mask canvas
            const canvas = createCanvas(width, height)
            const ctx = canvas.getContext('2d')

            // Fill black (keep)
            ctx.fillStyle = '#000000'
            ctx.fillRect(0, 0, width, height)

            // Draw white rects (remove)
            ctx.fillStyle = '#FFFFFF'

            // Add slight dilation to cover edges
            const dilation = 5

            rects.forEach(r => {
                ctx.fillRect(
                    Math.max(0, r.x - dilation),
                    Math.max(0, r.y - dilation),
                    Math.min(width, r.width + dilation * 2),
                    Math.min(height, r.height + dilation * 2)
                )
            })

            // Convert to base64 (remove 'data:image/png;base64,' prefix for raw buffer if needed, 
            // but inpaint method handles data url or raw base64. 
            // Here canvas.toDataURL() returns full data url.
            const maskDataUrl = canvas.toDataURL()

            console.log('[VolcengineProvider] Mask generated, calling inpaint...')

            // Call inpaint
            return await this.inpaint(imageUrl, maskDataUrl, 'clean background')

        } catch (error: any) {
            console.error('[VolcengineProvider] cleanBackground error:', error)
            throw error
        }
    }

    // Generate crop URL for text region (similar to Alibaba implementation)
    private generateCropUrl(imageUrl: string, rect: number[][], paddingScale: number = 1.5): string {
        // Calculate AABB (Axis-Aligned Bounding Box)
        const xs = rect.map(p => p[0])
        const ys = rect.map(p => p[1])
        const minX = Math.min(...xs)
        const minY = Math.min(...ys)
        const maxX = Math.max(...xs)
        const maxY = Math.max(...ys)
        const width = maxX - minX
        const height = maxY - minY

        // Add padding
        const paddedWidth = width * paddingScale
        const paddedHeight = height * paddingScale
        const centerX = (minX + maxX) / 2
        const centerY = (minY + maxY) / 2
        const paddedMinX = Math.max(0, Math.round(centerX - paddedWidth / 2))
        const paddedMinY = Math.max(0, Math.round(centerY - paddedHeight / 2))
        const paddedW = Math.round(paddedWidth)
        const paddedH = Math.round(paddedHeight)

        // Generate OSS crop URL (assuming imageUrl is from OSS)
        if (imageUrl.includes('aliyuncs.com') || imageUrl.includes('oss-')) {
            return `${imageUrl}?x-oss-process=image/crop,x_${paddedMinX},y_${paddedMinY},w_${paddedW},h_${paddedH}`
        } else if (imageUrl.includes('volcengineapi.com') || imageUrl.includes('volces.com')) {
            // Volcengine TOS crop format
            return `${imageUrl}?x-tos-process=image/crop,x_${paddedMinX},y_${paddedMinY},w_${paddedW},h_${paddedH}`
        } else {
            // Fallback: return original URL (segmentation will work on full image)
            console.warn('[VolcengineProvider] Cannot generate crop URL for non-OSS/TOS image, using full image')
            return imageUrl
        }
    }


    // 智能分割核心 API
    private async entitySegmentation(imageUrl: string, options: {
        return_format?: number
        max_entity?: number
        refine_mask?: number
    } = {}): Promise<any> {
        // 优先使用 Access Key 签名鉴权
        if (this.accessKeyId && this.secretAccessKey) {
            return this.entitySegmentationWithSignature(imageUrl, options)
        }

        // 降级到 Bearer Token
        if (!this.visualApiKey) {
            throw new Error('Volcengine Visual API Key or Access Key not configured')
        }

        const {
            return_format = 1,
            max_entity = 20,
            refine_mask = 1
        } = options

        console.log('[VolcengineProvider] Calling entity_seg API with Bearer Token')
        console.log('[VolcengineProvider] Image URL:', imageUrl)

        const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'

        const requestBody = {
            image_urls: [imageUrl],
            req_key: 'entity_seg',
            return_url: true,
            max_entity: max_entity,
            return_format: return_format,
            refine_mask: refine_mask
        }

        console.log('[VolcengineProvider] Request body:', JSON.stringify(requestBody, null, 2))

        const response = await fetch(`${baseUrl}?Action=CVProcess&Version=2022-08-31`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.visualApiKey}`
            },
            body: JSON.stringify(requestBody)
        })

        if (!response.ok) {
            const errorText = await response.text()
            let errorJson
            try {
                errorJson = JSON.parse(errorText)
            } catch (e) {
                errorJson = { message: errorText }
            }
            throw new Error(`Volcengine entity_seg API error: ${JSON.stringify(errorJson)}`)
        }

        const result = await response.json()
        console.log('[VolcengineProvider] entity_seg response:', JSON.stringify(result, null, 2))

        // 检查返回状态
        if (result.code !== 10000 && result.status !== 10000) {
            throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
        }

        return result.data || result
    }

    // 使用签名鉴权的智能分割
    private async entitySegmentationWithSignature(imageUrl: string, options: {
        return_format?: number
        max_entity?: number
        refine_mask?: number
    } = {}): Promise<any> {
        const {
            return_format = 1,
            max_entity = 20,
            refine_mask = 1
        } = options

        console.log('[VolcengineProvider] Calling entity_seg API with Signature Auth')
        // console.log('[VolcengineProvider] Image URL:', imageUrl)

        const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'
        const path = '/'
        const query = 'Action=CVProcess&Version=2022-08-31'

        const requestBody = {
            image_urls: [imageUrl],
            req_key: 'entity_seg',
            return_url: true,
            max_entity: max_entity,
            return_format: return_format,
            refine_mask: refine_mask
        }

        const body = JSON.stringify(requestBody)
        const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z'

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Host': 'visual.volcengineapi.com',
            'X-Date': timestamp
        }

        const authorization = this.buildAuthorizationHeader('POST', path, query, headers, body, timestamp)
        headers['Authorization'] = authorization

        // console.log('[VolcengineProvider] Request headers:', headers)
        // console.log('[VolcengineProvider] Request body:', JSON.stringify(requestBody, null, 2))

        const response = await fetch(`${baseUrl}?${query}`, {
            method: 'POST',
            headers: headers,
            body: body
        })

        if (!response.ok) {
            const errorText = await response.text()
            let errorJson
            try {
                errorJson = JSON.parse(errorText)
            } catch (e) {
                errorJson = { message: errorText }
            }
            throw new Error(`Volcengine entity_seg API error: ${JSON.stringify(errorJson)}`)
        }

        const result = await response.json()
        // console.log('[VolcengineProvider] entity_seg response:', JSON.stringify(result, null, 2))

        // 检查返回状态
        if (result.code !== 10000 && result.status !== 10000) {
            throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
        }
        return result.data || result
    }

    // Inpainting - 擦除功能（使用 i2i_inpainting）
    async inpaint(imageUrl: string, maskData: string, prompt: string = 'clean background, remove text, high resolution, seamless texture'): Promise<string> {
        console.log('[VolcengineProvider] Using i2i_inpainting for image inpainting')

        // 优先使用签名鉴权
        if (this.accessKeyId && this.secretAccessKey) {
            return this.inpaintWithSignature(imageUrl, maskData, prompt)
        }

        // 降级到 Bearer Token
        if (!this.visualApiKey) {
            throw new Error('Volcengine Visual API Key or Access Key not configured')
        }

        console.log('[VolcengineProvider] Calling i2i_inpainting API with Bearer Token (fallback)')

        try {
            // 准备图片数据
            let imageBase64: string
            let maskBase64: string

            // 如果 imageUrl 是 base64，直接使用
            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                // 如果是 URL，需要下载并转换为 base64
                const imageResponse = await fetch(imageUrl)
                const imageBuffer = await imageResponse.arrayBuffer()
                imageBase64 = Buffer.from(imageBuffer).toString('base64')
            }

            // 处理 mask 数据
            if (maskData.startsWith('data:')) {
                maskBase64 = maskData.split(',')[1]
            } else {
                // 如果是 URL，下载并转换
                const maskResponse = await fetch(maskData)
                const maskBuffer = await maskResponse.arrayBuffer()
                maskBase64 = Buffer.from(maskBuffer).toString('base64')
            }

            const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'

            const requestBody = {
                req_key: 'i2i_inpainting',
                binary_data_base64: [imageBase64, maskBase64],
                prompt: prompt || 'background', // 关键修改：添加 prompt 参数
                return_url: true,
                steps: 30,
                strength: 0.8,
                seed: 0,
                dilate_size: 15,
                quality: 'M',
                logo_info: {
                    add_logo: false  // 不添加水印
                }
            }

            const response = await fetch(`${baseUrl}?Action=CVProcess&Version=2022-08-31`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.visualApiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine i2i_inpainting API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] i2i_inpainting response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                if (result.code === 201304) {
                    throw new Error('AI生成异常（鬼脸问题），请重试或使用其他图片')
                }
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            const resultUrl = result.data?.image_urls?.[0]
            if (resultUrl) {
                console.log('[VolcengineProvider] Inpainting success:', resultUrl)
                return resultUrl
            }

            const resultBase64 = result.data?.binary_data_base64?.[0]
            if (resultBase64) {
                return `data:image/jpeg;base64,${resultBase64}`
            }

            throw new Error('No image in inpainting response')
        } catch (error: any) {
            console.error('[VolcengineProvider] Inpainting error:', error)
            throw new Error(`Volcengine inpainting failed: ${error.message}`)
        }
    }
    // 使用签名鉴权的擦除功能
    private async inpaintWithSignature(imageUrl: string, maskData: string, prompt: string = ''): Promise<string> {
        console.log('[VolcengineProvider] Calling i2i_inpainting API with Signature Auth')

        try {
            // 准备图片数据
            let imageBase64: string
            let maskBase64: string

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                const imageResponse = await fetch(imageUrl)
                const imageBuffer = await imageResponse.arrayBuffer()
                imageBase64 = Buffer.from(imageBuffer).toString('base64')
            }

            if (maskData.startsWith('data:')) {
                maskBase64 = maskData.split(',')[1]
            } else {
                const maskResponse = await fetch(maskData)
                const maskBuffer = await maskResponse.arrayBuffer()
                maskBase64 = Buffer.from(maskBuffer).toString('base64')
            }

            const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'
            const path = '/'
            const query = 'Action=CVProcess&Version=2022-08-31'

            const requestBody = {
                req_key: 'i2i_inpainting',
                binary_data_base64: [imageBase64, maskBase64],
                return_url: true,
                steps: 30,
                strength: 0.8,
                seed: 0,
                dilate_size: 15,
                quality: 'M'
            }

            const body = JSON.stringify(requestBody)
            const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z'

            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                'Host': 'visual.volcengineapi.com',
                'X-Date': timestamp
            }

            const authorization = this.buildAuthorizationHeader('POST', path, query, headers, body, timestamp)
            headers['Authorization'] = authorization

            console.log('[VolcengineProvider] Request headers:', headers)

            const response = await fetch(`${baseUrl}?${query}`, {
                method: 'POST',
                headers: headers,
                body: body
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine i2i_inpainting API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] i2i_inpainting response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                if (result.code === 201304) {
                    throw new Error('AI生成异常（鬼脸问题），请重试或使用其他图片')
                }
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            const resultUrl = result.data?.image_urls?.[0]
            if (resultUrl) {
                console.log('[VolcengineProvider] Inpainting success:', resultUrl)
                return resultUrl
            }

            const resultBase64 = result.data?.binary_data_base64?.[0]
            if (resultBase64) {
                return `data:image/jpeg;base64,${resultBase64}`
            }

            throw new Error('No image in inpainting response')
        } catch (error: any) {
            console.error('[VolcengineProvider] Inpainting with signature error:', error)
            throw error
        }
    }

    // 图像编辑 - 用于 Mockup 等场景
    async editImage(imageUrls: string[], prompt: string): Promise<string> {
        console.log('[VolcengineProvider] Editing image with prompt:', prompt)

        // 使用图生图功能
        if (imageUrls.length === 0) {
            throw new Error('No image URLs provided')
        }

        try {
            const result = await this.generate(prompt, {
                referenceImage: imageUrls[0]
            })

            return result.imageUrl || ''
        } catch (error: any) {
            console.error('[VolcengineProvider] Edit image error:', error)
            throw new Error(`Volcengine edit image failed: ${error.message}`)
        }
    }

    // OCR 文字识别 - 多语种支持
    async extractTextOCR(imageUrl: string): Promise<any[]> {
        console.log('[VolcengineProvider] Extracting text with MultiLanguageOCR')

        // 优先使用签名鉴权
        if (this.accessKeyId && this.secretAccessKey) {
            return this.extractTextOCRWithSignature(imageUrl)
        }

        // 降级到 Bearer Token
        if (!this.visualApiKey) {
            throw new Error('Volcengine Visual API Key or Access Key not configured')
        }

        console.log('[VolcengineProvider] Calling MultiLanguageOCR API with Bearer Token (fallback)')

        try {
            // 准备图片数据
            let imageBase64: string

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                const imageResponse = await fetch(imageUrl)
                const imageBuffer = await imageResponse.arrayBuffer()
                imageBase64 = Buffer.from(imageBuffer).toString('base64')
            }

            const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'

            const formData = new URLSearchParams({
                image_base64: imageBase64,
                mode: 'default',
                filter_thresh: '80'
            })

            const response = await fetch(`${baseUrl}?Action=MultiLanguageOCR&Version=2022-08-31`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Authorization': `Bearer ${this.visualApiKey}`
                },
                body: formData.toString()
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine OCR API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] OCR response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            return this.parseOCRResult(result)
        } catch (error: any) {
            console.error('[VolcengineProvider] OCR error:', error)
            throw new Error(`Volcengine OCR failed: ${error.message}`)
        }
    }

    // 使用签名鉴权的 OCR
    private async extractTextOCRWithSignature(imageUrl: string): Promise<any[]> {
        console.log('[VolcengineProvider] Calling MultiLanguageOCR API with Signature Auth')

        try {
            // 准备图片数据
            let imageBase64: string = ''

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                // 如果是 URL，需要下载并转换为 base64
                let imageResponse = null
                let retries = 3
                while (retries > 0) {
                    try {
                        const controller = new AbortController()
                        const timeoutId = setTimeout(() => controller.abort(), 20000) // Increase timeout to 20s
                        imageResponse = await fetch(imageUrl, { signal: controller.signal })
                        clearTimeout(timeoutId)
                        if (imageResponse && imageResponse.ok) break
                    } catch (e) {
                        console.warn(`[VolcengineProvider] Image fetch failed, retrying (${retries} left)...`, e)
                    }
                    retries--
                    if (retries > 0) await new Promise(r => setTimeout(r, 1000))
                }

                if (!imageResponse || !imageResponse.ok) {
                    throw new Error(`Failed to fetch image from URL: ${imageUrl}`)
                }

                const imageBuffer = await imageResponse.arrayBuffer()
                imageBase64 = Buffer.from(imageBuffer).toString('base64')
            }

            const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'
            const path = '/'
            const query = 'Action=MultiLanguageOCR&Version=2022-08-31'

            const formData = new URLSearchParams({
                image_base64: imageBase64,
                mode: 'default',
                filter_thresh: '80'
            })

            const body = formData.toString()
            const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z'

            const headers: Record<string, string> = {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Host': 'visual.volcengineapi.com',
                'X-Date': timestamp
            }

            const authorization = this.buildAuthorizationHeader('POST', path, query, headers, body, timestamp)
            headers['Authorization'] = authorization

            console.log('[VolcengineProvider] Request headers:', headers)

            const response = await fetch(`${baseUrl}?${query}`, {
                method: 'POST',
                headers: headers,
                body: body
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine OCR API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] OCR response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            return this.parseOCRResult(result)
        } catch (error: any) {
            console.error('[VolcengineProvider] OCR with signature error:', error)
            throw error
        }
    }

    // 解析 OCR 结果的通用方法
    private parseOCRResult(result: any): any[] {
        const ocrInfos = result.data?.ocr_infos || []
        const textLayers: any[] = []

        ocrInfos.forEach((item: any, index: number) => {
            const rect = item.rect || []
            if (rect.length < 4) return

            const xs = rect.map((p: number[]) => p[0])
            const ys = rect.map((p: number[]) => p[1])
            const x = Math.min(...xs)
            const y = Math.min(...ys)
            const width = Math.max(...xs) - x
            const height = Math.max(...ys) - y

            const angle = Math.atan2(rect[1][1] - rect[0][1], rect[1][0] - rect[0][0]) * (180 / Math.PI)

            textLayers.push({
                name: `text_${index + 1}`,
                type: 'text',
                text: item.text || '',
                x,
                y,
                width,
                height,
                rotation: angle,
                fill: '#333333',
                fontSize: Math.max(12, height * 0.8),
                editable: true,
                lang: item.lang || 'unknown',
                prob: parseFloat(item.prob || '0'),
                rect: rect
            })
        })

        console.log(`[VolcengineProvider] Extracted ${textLayers.length} text items`)
        return textLayers
    }

    // 画质增强 - 超分辨率/去模糊
    async upscaleImage(imageUrl: string, scale: number = 2): Promise<string> {
        console.log('[VolcengineProvider] Upscaling image with lens_lqir')
        console.log('[VolcengineProvider] Scale:', scale)

        // 优先使用签名鉴权
        if (this.accessKeyId && this.secretAccessKey) {
            return this.upscaleImageWithSignature(imageUrl, scale)
        }

        // 降级到 Bearer Token
        if (!this.visualApiKey) {
            throw new Error('Volcengine Visual API Key or Access Key not configured')
        }

        console.log('[VolcengineProvider] Calling lens_lqir API with Bearer Token (fallback)')

        try {
            // 准备图片数据
            let imageBase64: string

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                const imageResponse = await fetch(imageUrl)
                const imageBuffer = await imageResponse.arrayBuffer()
                imageBase64 = Buffer.from(imageBuffer).toString('base64')
            }

            const resolutionBoundary = scale >= 4 ? '360p' : '720p'

            const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'

            const requestBody: any = {
                req_key: 'lens_lqir',
                binary_data_base64: [imageBase64],
                resolution_boundary: resolutionBoundary,
                enable_hdr: false,
                enable_wb: false,
                result_format: 1,
                jpg_quality: 95,
                return_url: true,
                logo_info: {
                    add_logo: false  // 不添加水印
                }
            }

            const response = await fetch(`${baseUrl}?Action=CVProcess&Version=2022-08-31`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.visualApiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine lens_lqir API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] lens_lqir response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            let resultUrl = result.data?.image_urls?.[0]

            if (resultUrl) {
                console.log('[VolcengineProvider] Upscale success (2x):', resultUrl)

                if (scale >= 4) {
                    console.log('[VolcengineProvider] Applying second upscale for 4x...')
                    return await this.upscaleImage(resultUrl, 2)
                }

                return resultUrl
            }

            const resultBase64 = result.data?.binary_data_base64?.[0]
            if (resultBase64) {
                return `data:image/jpeg;base64,${resultBase64}`
            }

            throw new Error('No image in upscale response')
        } catch (error: any) {
            console.error('[VolcengineProvider] Upscale error:', error)
            throw new Error(`Volcengine upscale failed: ${error.message}`)
        }
    }

    // 使用签名鉴权的画质增强
    private async upscaleImageWithSignature(imageUrl: string, scale: number = 2): Promise<string> {
        console.log('[VolcengineProvider] Calling lens_lqir API with Signature Auth')
        console.log('[VolcengineProvider] Scale:', scale)

        try {
            // 准备图片数据
            let imageBase64: string

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                const imageResponse = await fetch(imageUrl)
                const imageBuffer = await imageResponse.arrayBuffer()
                imageBase64 = Buffer.from(imageBuffer).toString('base64')
            }

            const resolutionBoundary = scale >= 4 ? '360p' : '720p'

            const baseUrl = process.env.VOLCENGINE_VISUAL_API_URL || 'https://visual.volcengineapi.com'
            const path = '/'
            const query = 'Action=CVProcess&Version=2022-08-31'

            const requestBody = {
                req_key: 'lens_lqir',
                binary_data_base64: [imageBase64],
                resolution_boundary: resolutionBoundary,
                enable_hdr: false,
                enable_wb: false,
                result_format: 1,
                jpg_quality: 95,
                return_url: true,
                logo_info: {
                    add_logo: false  // 不添加水印
                }
            }

            const body = JSON.stringify(requestBody)
            const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z'

            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                'Host': 'visual.volcengineapi.com',
                'X-Date': timestamp
            }

            const authorization = this.buildAuthorizationHeader('POST', path, query, headers, body, timestamp)
            headers['Authorization'] = authorization

            console.log('[VolcengineProvider] Request headers:', headers)
            console.log('[VolcengineProvider] Resolution boundary:', resolutionBoundary)

            const response = await fetch(`${baseUrl}?${query}`, {
                method: 'POST',
                headers: headers,
                body: body
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorJson
                try {
                    errorJson = JSON.parse(errorText)
                } catch (e) {
                    errorJson = { message: errorText }
                }
                throw new Error(`Volcengine lens_lqir API error: ${JSON.stringify(errorJson)}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] lens_lqir response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            let resultUrl = result.data?.image_urls?.[0]

            if (resultUrl) {
                console.log('[VolcengineProvider] Upscale success (2x):', resultUrl)

                if (scale >= 4) {
                    console.log('[VolcengineProvider] Applying second upscale for 4x...')
                    return await this.upscaleImage(resultUrl, 2)
                }

                return resultUrl
            }

            const resultBase64 = result.data?.binary_data_base64?.[0]
            if (resultBase64) {
                return `data:image/jpeg;base64,${resultBase64}`
            }

            throw new Error('No image in upscale response')
        } catch (error: any) {
            console.error('[VolcengineProvider] Upscale with signature error:', error)
            throw error
        }
    }

    // 画质增强 - x2 超分辨率 (NNSR 算法)
    async upscaleImageNNSR(imageUrl: string): Promise<string> {
        console.log('[VolcengineProvider] Upscaling image with lens_nnsr2_pic_common')

        try {
            // 准备图片数据
            let imageBase64: string = ''

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                const response = await fetch(imageUrl)
                const buffer = await response.arrayBuffer()
                imageBase64 = Buffer.from(buffer).toString('base64')
            }

            const baseUrl = 'https://visual.volcengineapi.com'
            const path = '/'
            const query = 'Action=CVProcess&Version=2022-08-31'

            const requestBody = {
                req_key: 'lens_nnsr2_pic_common',
                binary_data_base64: [imageBase64],
                model_quality: 'MQ',
                result_format: 0, // png
                jpg_quality: 95,
                return_url: true,
                logo_info: {
                    add_logo: false
                }
            }

            const body = JSON.stringify(requestBody)
            const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z'

            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                'Host': 'visual.volcengineapi.com',
                'X-Date': timestamp
            }

            const authorization = this.buildAuthorizationHeader('POST', path, query, headers, body, timestamp)
            headers['Authorization'] = authorization

            const response = await fetch(`${baseUrl}?${query}`, {
                method: 'POST',
                headers: headers,
                body: body
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`Volcengine NNSR API error: ${errorText}`)
            }

            const result = await response.json()
            console.log('[VolcengineProvider] NNSR response:', JSON.stringify(result, null, 2))

            if (result.code !== 10000 && result.status !== 10000) {
                throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
            }

            const resultUrl = result.data?.image_urls?.[0] || result.data?.image_url
            if (resultUrl) return resultUrl

            const resultBase64 = result.data?.binary_data_base64?.[0]
            if (resultBase64) return `data:image/png;base64,${resultBase64}`

            throw new Error('No image in NNSR response')
        } catch (error: any) {
            console.error('[VolcengineProvider] NNSR error:', error)
            throw error
        }
    }
}
