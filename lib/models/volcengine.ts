import { ModelProvider, GenerationOptions, GenerationResult } from './types'
import crypto from 'crypto'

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

        // Default to the model specified by user request: doubao-seedream-4-5-251128
        const model = process.env.VOLCENGINE_MODEL_IMAGE || 'doubao-seedream-4-5-251128'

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
    async generateVideo(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('Volcengine ARK API Key not configured')
        }

        const model = process.env.VOLCENGINE_MODEL_VIDEO || 'doubao-seedance-1-0-pro-250528'

        try {
            console.log(`[VolcengineProvider] Generating video with model: ${model}`)

            // Construct content array based on whether we have a reference image
            const content: any[] = [
                {
                    type: "text",
                    text: prompt
                }
            ]

            if (options.referenceImage) {
                content.push({
                    type: "image_url",
                    image_url: {
                        url: options.referenceImage
                    }
                })
            }

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const response = await fetch(`${baseUrl}/contents/generations/tasks`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: model,
                    content: content
                })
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
            const videoUrl = await this.pollTaskResult(result.id)

            return {
                videoUrl,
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

        const model = process.env.VOLCENGINE_MODEL_3D || 'doubao-seed3d-1-0-250928'

        try {
            console.log(`[VolcengineProvider] Generating 3D with model: ${model}`)

            if (!options.referenceImage) {
                throw new Error('Reference image is required for 3D generation')
            }

            // Construct content array
            const content: any[] = [
                {
                    type: "text",
                    text: prompt || "--subdivisionlevel medium --fileformat glb"
                },
                {
                    type: "image_url",
                    image_url: {
                        url: options.referenceImage
                    }
                }
            ]

            const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
            const response = await fetch(`${baseUrl}/contents/generations/tasks`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: model,
                    content: content
                })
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

            // Poll for result
            const modelUrl = await this.pollTaskResult(result.id)

            return {
                modelUrl,
                model: model,
                provider: 'Volcano Engine',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }

        } catch (error: any) {
            console.error('[VolcengineProvider] 3D error:', error)
            throw new Error(`Volcengine 3D generation failed: ${error.message}`)
        }
    }

    private async pollTaskResult(taskId: string, maxAttempts = 60): Promise<string> {
        for (let i = 0; i < maxAttempts; i++) {
            await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2s between checks

            try {
                const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
                const response = await fetch(`${baseUrl}/contents/generations/tasks/${taskId}`, {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`
                    }
                })

                if (!response.ok) {
                    console.warn(`[VolcengineProvider] Poll failed: ${response.status}`)
                    continue
                }

                const result = await response.json()
                const status = result.status

                if (status === 'Succeeded') {
                    // Check content for video url or 3D url

                    // 1. Check for video
                    if (result.content?.video_source?.url) return result.content.video_source.url
                    if (result.content?.[0]?.video_source?.url) return result.content[0].video_source.url

                    // 2. Check for binary_data_url (3D model)
                    if (result.content?.binary_data_url) return result.content.binary_data_url
                    if (result.content?.[0]?.binary_data_url) return result.content[0].binary_data_url

                    // 3. Fallback generic check
                    if (result.video_url) return result.video_url
                    if (result.model_url) return result.model_url
                    if (result.url) return result.url

                    console.log('Video/3D Result Structure:', JSON.stringify(result))

                    // If we are here, we succeeded but didn't find the URL in expected places.
                    // Try to return ANY url found in content
                    if (result.content) {
                        const contentStr = JSON.stringify(result.content)
                        const urlMatch = contentStr.match(/"url":"([^"]+)"/)
                        if (urlMatch) return urlMatch[1]
                    }

                    return ''
                } else if (status === 'Failed' || status === 'Cancelled') {
                    throw new Error(`Video task failed: ${status} - ${JSON.stringify(result.error)}`)
                }

                // If Running/Queued, continue loop

            } catch (e) {
                console.error('[VolcengineProvider] Poll error:', e)
            }
        }

        throw new Error('Video generation timed out')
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

            // Step 2: OCR 提取文字（可选，如果失败不影响主流程）
            try {
                console.log('[VolcengineProvider] Extracting text with OCR...')
                const textLayers = await this.extractTextOCR(imageUrl)
                if (textLayers.length > 0) {
                    layers.push(...textLayers)
                    console.log(`[VolcengineProvider] Added ${textLayers.length} text layers`)
                }
            } catch (ocrError: any) {
                console.warn('[VolcengineProvider] OCR extraction failed (non-critical):', ocrError.message)
                // OCR 失败不影响主流程，继续返回分割结果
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
        console.log('[VolcengineProvider] Image URL:', imageUrl)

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

        console.log('[VolcengineProvider] Request headers:', headers)
        console.log('[VolcengineProvider] Request body:', JSON.stringify(requestBody, null, 2))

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
        console.log('[VolcengineProvider] entity_seg response:', JSON.stringify(result, null, 2))

        // 检查返回状态
        if (result.code !== 10000 && result.status !== 10000) {
            throw new Error(`API returned error: ${result.message || 'Unknown error'}`)
        }

        return result.data || result
    }

    // Inpainting - 擦除功能（使用 i2i_inpainting）
    async inpaint(imageUrl: string, maskData: string, prompt: string = ''): Promise<string> {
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

            return result.imageUrl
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
            let imageBase64: string

            if (imageUrl.startsWith('data:')) {
                imageBase64 = imageUrl.split(',')[1]
            } else {
                const imageResponse = await fetch(imageUrl)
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
}
