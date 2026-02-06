import { ModelProvider, GenerationOptions, GenerationResult } from './types'

export interface OpenAICompatibleConfig {
    baseUrl: string
    apiKey: string
    modelId: string
    providerName?: string
    // 端点配置
    generateEndpoint?: string  // 默认: /v1/images/generations (标准OpenAI), Zaiwen用 /images/generations
    chatEndpoint?: string      // 默认: /v1/chat/completions (标准OpenAI), Zaiwen用 /chat/completions
    // 异步轮询支持
    async?: boolean
    pollEndpoint?: string  // 默认: /images/fetch
    pollInterval?: number  // 默认: 3000ms
    maxPollAttempts?: number  // 默认: 60
    // 模型映射 (用户友好名 -> API名)
    modelMapping?: Record<string, string>
}

export class OpenAICompatibleProvider implements ModelProvider {
    name: string
    private baseUrl: string
    private apiKey: string
    private modelId: string
    private generateEndpoint: string
    private chatEndpoint: string
    private async: boolean
    private pollEndpoint: string
    private pollInterval: number
    private maxPollAttempts: number
    private modelMapping: Record<string, string>

    constructor(config: OpenAICompatibleConfig) {
        this.baseUrl = config.baseUrl.replace(/\/$/, '')
        this.apiKey = config.apiKey
        this.modelId = config.modelId
        this.name = config.providerName || 'OpenAI Compatible'
        this.generateEndpoint = config.generateEndpoint || '/v1/images/generations'
        this.chatEndpoint = config.chatEndpoint || '/v1/chat/completions'
        this.async = config.async || false
        this.pollEndpoint = config.pollEndpoint || '/images/fetch'
        this.pollInterval = config.pollInterval || 3000
        this.maxPollAttempts = config.maxPollAttempts || 60
        this.modelMapping = config.modelMapping || {}
    }

    /**
     * 解析模型名称 (应用映射)
     */
    private resolveModel(style?: string): string {
        if (style && this.modelMapping[style]) {
            return this.modelMapping[style]
        }
        return style || this.modelId
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error(`${this.name} API key not configured`)
        }

        const model = this.resolveModel(options.style)

        try {
            const { width = 1024, height = 1024, quality = 'hd' } = options
            const size = `${width}x${height}`

            const requestBody: any = {
                model: model,
                prompt: prompt,
                n: 1,
                size: size,
                quality: quality === 'ultra' ? 'hd' : quality,
                response_format: 'url'
            }

            // 支持 ratio 参数 (Zaiwen 风格)
            if (options.aspectRatio) {
                requestBody.ratio = options.aspectRatio
            }

            // 支持参考图片
            if (options.referenceImage) {
                requestBody.image_url = [options.referenceImage]
            } else if (options.referenceImages && options.referenceImages.length > 0) {
                requestBody.image_url = options.referenceImages
            }

            console.log(`[${this.name}] Generating image with model: ${model}`)

            const response = await fetch(`${this.baseUrl}${this.generateEndpoint}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(`API error: ${response.status} - ${JSON.stringify(errorData)}`)
            }

            const result = await response.json()
            console.log(`[${this.name}] API response:`, JSON.stringify(result).substring(0, 300))

            // 异步模式: 需要轮询 (Zaiwen 返回 {info: {task_id: ...}})
            const taskId = result.info?.task_id || result.task_id
            if (this.async && taskId) {
                console.log(`[${this.name}] Task created: ${taskId}, polling...`)
                const imageUrl = await this.pollTaskResult(taskId)
                return {
                    imageUrl,
                    model: model,
                    provider: this.name,
                    generationTime: Date.now() - startTime,
                    revisedPrompt: prompt
                }
            }

            // 同步模式: 直接返回
            const imageUrl = result.data?.[0]?.url || result.info?.imageUrl?.[0]
            if (!imageUrl) {
                throw new Error(`No image generated. Response: ${JSON.stringify(result).substring(0, 200)}`)
            }

            return {
                imageUrl: imageUrl,
                imageBase64: result.data?.[0]?.b64_json,
                revisedPrompt: result.data?.[0]?.revised_prompt || prompt,
                model: model,
                provider: this.name,
                generationTime: Date.now() - startTime
            }
        } catch (error: any) {
            console.error(`[${this.name}] Error:`, error)
            throw new Error(`${this.name} generation failed: ${error.message}`)
        }
    }

    /**
     * 视频生成 (异步模式)
     */
    async generateVideo(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error(`${this.name} API key not configured`)
        }

        const model = this.resolveModel(options.style)

        try {
            console.log(`[${this.name}] Generating video with model: ${model}`)

            const requestBody: any = {
                model: model,
                prompt: prompt,
                ratio: options.aspectRatio || '16:9',
                translate: false,
                type: 'video'
            }

            if (options.referenceImage) {
                requestBody.image_url = [options.referenceImage]
            } else if (options.referenceImages && options.referenceImages.length > 0) {
                requestBody.image_url = options.referenceImages
            }

            const response = await fetch(`${this.baseUrl}${this.generateEndpoint}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(`API error: ${response.status} - ${JSON.stringify(errorData)}`)
            }

            const result = await response.json()
            console.log(`[${this.name}] Video API response:`, JSON.stringify(result).substring(0, 500))

            // 尝试多种方式提取 task_id (Zaiwen 返回格式: {info: {task_id: ...}})
            const taskId = result.info?.task_id || result.task_id || result.taskId || result.id || result.data?.task_id

            if (!taskId) {
                // 如果没有 task_id，可能是同步返回结果
                const videoUrl = result.data?.[0]?.url || result.url || result.video_url || result.videoUrl
                if (videoUrl) {
                    console.log(`[${this.name}] Video generated synchronously: ${videoUrl}`)
                    return {
                        videoUrl,
                        model: model,
                        provider: this.name,
                        generationTime: Date.now() - startTime,
                        revisedPrompt: prompt
                    }
                }
                throw new Error(`No task_id returned. Response: ${JSON.stringify(result).substring(0, 200)}`)
            }

            console.log(`[${this.name}] Video task created: ${taskId}, polling...`)

            // 视频需要更长时间
            const videoUrl = await this.pollTaskResult(taskId, this.maxPollAttempts * 2)

            return {
                videoUrl,
                model: model,
                provider: this.name,
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }
        } catch (error: any) {
            console.error(`[${this.name}] Video Error:`, error)
            throw new Error(`${this.name} video generation failed: ${error.message}`)
        }
    }

    /**
     * 异步任务轮询
     */
    private async pollTaskResult(taskId: string, maxAttempts?: number): Promise<string> {
        const attempts = maxAttempts || this.maxPollAttempts

        for (let i = 0; i < attempts; i++) {
            await new Promise(resolve => setTimeout(resolve, this.pollInterval))

            try {
                const response = await fetch(`${this.baseUrl}${this.pollEndpoint}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.apiKey}`
                    },
                    body: JSON.stringify({ task_id: taskId })
                })

                if (!response.ok) {
                    console.warn(`[${this.name}] Poll failed: ${response.status}`)
                    continue
                }

                const result = await response.json()
                const status = result.info?.status || result.status

                if (status === 'SUCCESS') {
                    const url = result.info?.imageUrl?.[0] || result.imageUrl || result.info?.videoUrl?.[0] || result.videoUrl
                    if (!url) {
                        throw new Error('No URL in SUCCESS response')
                    }
                    console.log(`[${this.name}] Generation succeeded: ${url}`)
                    return url
                } else if (status === 'FAILURE' || status === 'FAILED') {
                    console.error(`[${this.name}] Task failed, full response:`, JSON.stringify(result))

                    // Comprehensive error message parsing
                    const errorMsg = result.info?.msg ||
                        result.info?.message ||
                        result.status?.msg ||
                        result.status?.message ||
                        result.msg ||
                        result.message ||
                        result.error ||
                        (result.status?.code !== undefined ? `Error Code: ${result.status.code}` : 'Unknown error')

                    throw new Error(`Task failed: ${errorMsg}`)
                }

                console.log(`[${this.name}] Task ${taskId} status: ${status} (${i + 1}/${attempts})`)

            } catch (e: any) {
                if (e.message.includes('Task failed') || e.message.includes('No URL')) {
                    throw e
                }
                console.error(`[${this.name}] Poll error:`, e)
            }
        }

        throw new Error(`Generation timed out after ${attempts * this.pollInterval / 1000} seconds`)
    }

    // Chat completion method for models that support it (like Gemini)
    async chat(messages: Array<{ role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }>, options: { stream?: boolean; model?: string } = {}): Promise<any> {
        if (!this.apiKey) {
            throw new Error('OpenAI Compatible API key not configured')
        }

        try {
            const response = await fetch(`${this.baseUrl}${this.chatEndpoint}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: options.model || this.modelId,
                    messages: messages,
                    stream: options.stream || false
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(`API error: ${response.status} - ${JSON.stringify(errorData)}`)
            }

            if (options.stream) {
                return response.body
            }

            return await response.json()
        } catch (error: any) {
            console.error(`[${this.name}] Chat Error:`, error)
            throw new Error(`${this.name} chat failed: ${error.message}`)
        }
    }

    private async resolveImage(imageUrl: string): Promise<string> {
        // Handle both relative and absolute local URLs
        const isLocalUpload = imageUrl.startsWith('/uploads/') || imageUrl.includes('localhost:3000/uploads/');

        if (isLocalUpload) {
            try {
                const fs = await import('fs');
                const path = await import('path');

                // Extract the relative path part
                const relativePath = imageUrl.includes('/uploads/')
                    ? imageUrl.substring(imageUrl.indexOf('/uploads/'))
                    : imageUrl;

                const filePath = path.join(process.cwd(), 'public', relativePath);

                if (fs.existsSync(filePath)) {
                    const fileBuffer = fs.readFileSync(filePath);
                    const ext = path.extname(filePath).toLowerCase();
                    const mimeType = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');

                    try {
                        const { ossStorage } = await import('@/lib/storage/oss');
                        // Use a consistent name or a new one
                        const ossPath = relativePath.startsWith('/') ? relativePath.substring(1) : relativePath;
                        const publicUrl = await ossStorage.upload(ossPath, fileBuffer, mimeType);
                        console.log(`[${this.name}] Resolved local image to OSS: ${publicUrl}`);
                        return publicUrl;
                    } catch (ossError) {
                        console.error(`[${this.name}] OSS resolving failed, falling back to Base64:`, ossError);
                        // Fallback to Base64 if OSS fails
                        const base64Data = fileBuffer.toString('base64');
                        return `data:${mimeType};base64,${base64Data}`;
                    }
                }
            } catch (err) {
                console.error(`[${this.name}] Failed to resolve local image:`, err);
            }
        }
        return imageUrl;
    }

    async removeBackground(imageUrl: string): Promise<string> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const resolvedUrl = await this.resolveImage(imageUrl);
            const response = await fetch(`${this.baseUrl}/v1/images/remove-background`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    image: encodeURI(resolvedUrl),
                    parameters: {
                        quality: "high",
                        mode: "content-aware",
                        reconstruction: true
                    }
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                // If the specialized endpoint is missing (404), fall back to prompt-based editing (In-painting)
                if (response.status === 404) {
                    console.warn(`[${this.name}] Background removal endpoint not found (404), falling back to prompt-based editing...`)
                    return await this.editImage([imageUrl], "remove background")
                }
                throw new Error(`Gemini BG Removal Error: ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            return result.data?.[0]?.url || result.url
        } catch (error: any) {
            console.error(`[${this.name}] BG Removal Error:`, error)
            throw error
        }
    }

    async explodeImage(imageUrl: string): Promise<any> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const resolvedUrl = await this.resolveImage(imageUrl);
            console.log(`[${this.name}] OmniPSD Explosion for: ${imageUrl}`)
            const response = await fetch(`${this.baseUrl}/v1/images/explode`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    image: encodeURI(resolvedUrl),
                    parameters: {
                        omni_psd: true,
                        segmentation: ["subject", "background", "text"],
                        reconstruction: true
                    }
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                // Fallback for explode: if missing, try to generate a transparent subject via edit
                if (response.status === 404) {
                    console.warn(`[${this.name}] Explode endpoint not found (404), falling back to pseudo-explosion...`)
                    const subjectUrl = await this.editImage([imageUrl], "extract main subject with transparent background")
                    return {
                        layers: [
                            { name: "subject", url: subjectUrl, type: "subject" },
                            { name: "background", url: imageUrl, type: "background" } // fallback to original as background
                        ]
                    }
                }
                throw new Error(`OmniPSD Explosion Error: ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            return {
                success: true,
                layers: result.data || result.layers || []
            }
        } catch (error: any) {
            console.error(`[${this.name}] OmniPSD Explosion Error:`, error)
            throw error
        }
    }

    async editImage(imageUrls: string[], prompt: string): Promise<string> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const baseImage = imageUrls[0];
            const resolvedUrl = await this.resolveImage(baseImage);

            console.log(`[${this.name}] Image Edit attempt: ${prompt}`);

            // Try v1/images/generations as primary for prompt + image tasks in some providers
            const response = await fetch(`${this.baseUrl}/v1/images/generations`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    prompt: `${prompt}. Source image: ${encodeURI(resolvedUrl)}`,
                    n: 1,
                    size: "1024x1024",
                    response_format: 'url'
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                throw new Error(`Gemini Image Edit Error: ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            return result.data?.[0]?.url || result.url
        } catch (error: any) {
            console.error(`[${this.name}] Image Edit Error:`, error)
            throw error
        }
    }
    async inpaint(imageUrl: string, mask: string, prompt: string): Promise<string> {
        console.log(`[${this.name}] Inpainting with prompt: ${prompt}`)
        if (!this.apiKey) throw new Error('API key not configured')
        // Basic fallback: Use editImage instructions
        return this.editImage([imageUrl], `Inpaint this area: ${prompt}. Use the provided mask internally if supported or infer from context.`)
    }

    async outpaint(imageUrl: string, direction: string, ratio: number, prompt: string): Promise<string> {
        console.log(`[${this.name}] Outpainting ${direction}`)
        return this.editImage([imageUrl], `Outpaint ${direction} with ratio ${ratio}. ${prompt}`)
    }

    async upscaleImage(imageUrl: string, scale: number): Promise<string> {
        console.log(`[${this.name}] Upscaling ${scale}x`)
        return this.editImage([imageUrl], `Upscale this image by ${scale}x, ensuring high details and clarity.`)
    }

    /**
     * Tries to repair malformed JSON strings common with LLMs
     */
    private repairJson(jsonStr: string): string {
        let repaired = jsonStr.trim()

        // 1. Fix unclosed arrays/objects at the end
        // Simple heuristic: count braces/brackets
        const openBraces = (repaired.match(/{/g) || []).length
        const closeBraces = (repaired.match(/}/g) || []).length
        const openBrackets = (repaired.match(/\[/g) || []).length
        const closeBrackets = (repaired.match(/\]/g) || []).length

        if (openBraces > closeBraces) {
            repaired += '}'.repeat(openBraces - closeBraces)
        }
        if (openBrackets > closeBrackets) {
            repaired += ']'.repeat(openBrackets - closeBrackets)
        }

        // 2. Fix nested box arrays [[...]] -> [...]
        // This is a regex replacement for the specific case where box is [[1,2,3,4]]
        // Look for: "box":\s*\[\s*\[([^\]]+)\]\s*\]
        repaired = repaired.replace(/"box"\s*:\s*\[\s*\[\s*([0-9,\s]+)\s*\]\s*\]/g, '"box": [$1]')

        // 3. Fix missing closing ] for box if it was truncated inside a number
        // Not easy to do safely with regex, relying on bracket counting above for now

        // 4. Fix trailing commas before closing braces/brackets
        repaired = repaired.replace(/,\s*([\]}])/g, '$1')

        return repaired
    }

    async detectText(imageUrl: string): Promise<Array<{ text: string, box: number[] }>> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const resolvedUrl = await this.resolveImage(imageUrl);

            const prompt = `Detect all visible text in this image and return their positions.

IMPORTANT: Return ONLY valid JSON in this exact format:
{"blocks": [{"text": "detected text", "box": [y_min, x_min, y_max, x_max]}]}

Rules:
- Each "box" MUST be a flat array of exactly 4 numbers: [y_min, x_min, y_max, x_max]
- DO NOT use nested arrays for box like [[y,x,y,x]]. It must be single level [y,x,y,x].
- Coordinates are normalized 0-1000 (top-left is 0,0; bottom-right is 1000,1000)
- Do NOT add trailing commas
- Return raw JSON only, no markdown formatting

Example output:
{"blocks": [{"text": "Hello", "box": [100, 150, 200, 400]}, {"text": "World", "box": [250, 150, 350, 400]}]}`

            const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    messages: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: prompt },
                                {
                                    type: "image_url",
                                    image_url: { url: resolvedUrl },
                                    ...(this.modelId.includes('qwen') ? {
                                        min_pixels: 32 * 32 * 3,
                                        max_pixels: 32 * 32 * 8192
                                    } : {})
                                } as any
                            ]
                        }
                    ],
                    max_tokens: 2048, // Increased tokens to avoid truncation
                    temperature: 0.1
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                throw new Error(`OCR Error (${response.status} ${response.statusText}): ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            const content = result.choices?.[0]?.message?.content

            if (!content) return []

            // Parse JSON from content (handle potential markdown blocks)
            let jsonStr = content.replace(/```json\n?|\n?```/g, '').trim()
            // Sometimes models return text before/after JSON
            const firstBrace = jsonStr.indexOf('{')
            const lastBrace = jsonStr.lastIndexOf('}')
            if (firstBrace !== -1 && lastBrace !== -1) {
                jsonStr = jsonStr.substring(firstBrace, lastBrace + 1)
            }

            // Attempt to repair JSON before parsing
            jsonStr = this.repairJson(jsonStr)

            let blocks: any[] = []
            try {
                const parsed = JSON.parse(jsonStr)
                blocks = parsed.blocks || []
            } catch (e: any) {
                console.warn(`[${this.name}] JSON.parse failed, attempting regex extraction. Error: ${e.message}`)
                console.warn(`[${this.name}] Malformed JSON:`, jsonStr)

                // Fallback: Regex extraction for robust parsing of malformed LLM output
                // Matches patterns like: { "text": "...", "box": [...] }
                // Handles potentially broken closing brackets
                const blockRegex = /"text"\s*:\s*"((?:[^"\\]|\\.)*)"[\s\S]*?"box"\s*:\s*(\[[\s\S]*?\])/g
                let match

                while ((match = blockRegex.exec(jsonStr)) !== null) {
                    try {
                        const text = match[1]
                        // Try to parse the box array. If it's malformed like [ [1,2,3] }, clean it
                        let boxStr = match[2]

                        // Heuristic: keep only numbers, commas, and brackets
                        // boxStr might be like "[ [1,2,3,4] }"

                        // Extract just numbers
                        const numbers = boxStr.match(/-?\d+(\.\d+)?/g)?.map(Number)

                        if (numbers && numbers.length >= 4) {
                            // Take first 4 numbers as box
                            blocks.push({
                                text: text,
                                box: numbers.slice(0, 4)
                            })
                        }
                    } catch (err) {
                        // Ignore individual block parse errors
                        console.warn('Failed to extract block from match', match[0])
                    }
                }
            }

            // Validate and transform blocks
            return blocks.map((block: any) => {
                if (!block.text || typeof block.text !== 'string') return null

                // If regex path was used, box is already [y,x,y,x] numbers
                // If JSON path was used, need validation

                let box: any[] = block.box
                if (!box) return null

                // Fix nested arrays: if [[y,x,y,x]]
                if (Array.isArray(box) && box.length === 1 && Array.isArray(box[0])) {
                    box = box[0]
                }

                // If we have a flat array from regex or json
                if (!Array.isArray(box) && !Array.isArray(block.box)) return null
                // Note: regex extraction above ensures block.box is number[]

                // Re-validate final, primarily for the JSON.parse path
                if (box.length >= 5) {
                    box = box.slice(0, 4)
                } else if (box.length < 4) {
                    return null
                }

                if (!box.every((n: any) => typeof n === 'number')) return null

                return { text: block.text, box }
            }).filter(Boolean) as Array<{ text: string, box: number[] }>

        } catch (error: any) {
            console.error(`[${this.name}] OCR Failed:`, error)
            return [] // Fail gracefully
        }
    }
}

// ============================================
// 预定义 Provider 工厂函数
// ============================================

/**
 * 创建 Newcoin Provider (Gemini 代理)
 */
export const createNewcoinProvider = () => {
    return new OpenAICompatibleProvider({
        baseUrl: process.env.NEWCOIN_API_URL || 'https://api.newcoin.tech',
        apiKey: process.env.NEWCOIN_API_KEY || '',
        modelId: process.env.NEWCOIN_MODEL_ID || 'gemini-1.5-flash',
        providerName: 'Newcoin (Gemini)'
    })
}

/**
 * 创建 Zaiwen Provider (异步轮询模式)
 */
export const createZaiwenProvider = () => {
    return new OpenAICompatibleProvider({
        baseUrl: process.env.ZAIWEN_API_URL || 'https://back.zaiwenai.com/api/v1/ai',
        apiKey: process.env.ZAIWEN_API_KEY || '',
        modelId: process.env.ZAIWEN_MODEL_ID || 'Seedream-4.0',
        providerName: 'Zaiwen AI',
        generateEndpoint: '/images/generations',  // Zaiwen 的 baseUrl 已包含 /api/v1/ai
        chatEndpoint: '/chat/completions',
        async: true,
        pollEndpoint: '/images/fetch',
        modelMapping: {
            'zaiwen-nano-banana': 'Nano-Banana',
            'zaiwen-nano-banana-pro': 'Nano-Banana-Pro',
            'zaiwen-seedream': 'Seedream-4.0',
            'zaiwen-flux': 'Flux-2-Pro',
            'zaiwen-flux-turbo': 'Flux-2-Turbo',
            'veo-3.1': 'veo3.1',
            'sora-2-pro': 'Sora-2',
            'veo-3.1-fast': 'Veo3.1-Fast',
            'midjourney': 'midjourney'
        }
    })
}

/**
 * 创建 DashScope Provider (阿里云)
 */
export const createDashScopeProvider = () => {
    return new OpenAICompatibleProvider({
        baseUrl: process.env.DASHSCOPE_API_URL
            ? `${process.env.DASHSCOPE_API_URL}/compatible-mode`
            : 'https://dashscope.aliyuncs.com/compatible-mode',
        apiKey: process.env.DASHSCOPE_API_KEY || '',
        modelId: process.env.ALIBABA_MODEL_OCR || 'qwen-vl-ocr-latest',
        providerName: 'Aliyun DashScope (Qwen)'
    })
}
