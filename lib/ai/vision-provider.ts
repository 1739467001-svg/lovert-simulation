/**
 * Vision AI Provider for Image Analysis
 * Priority: Gemini Vision -> Volcengine -> Alibaba Qwen-VL
 */

interface VisionAnalysisOptions {
    images: string[]
    prompt: string
    systemPrompt?: string
    maxTokens?: number
}

interface VisionAnalysisResult {
    content: string
    model: string
    provider: string
}

export class VisionAIProvider {
    private geminiApiKey: string
    private geminiBaseUrl: string
    private volcengineApiKey: string
    private volcengineBaseUrl: string
    private alibabaApiKey: string
    private alibabaBaseUrl: string

    constructor() {
        this.geminiApiKey = process.env.NEWCOIN_API_KEY || ''
        this.geminiBaseUrl = process.env.NEWCOIN_API_URL || 'https://api.newcoin.tech'
        this.volcengineApiKey = process.env.ARK_API_KEY || ''
        this.volcengineBaseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
        this.alibabaApiKey = process.env.ALIBABA_CLOUD_ACCESS_KEY_ID || ''
        this.alibabaBaseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
    }

    async analyze(options: VisionAnalysisOptions): Promise<VisionAnalysisResult> {
        const { images, prompt, systemPrompt, maxTokens = 1500 } = options

        // Try Gemini Vision first
        if (this.geminiApiKey) {
            try {
                console.log('[VisionAIProvider] Trying Gemini Vision...')
                return await this.analyzeWithGemini(images, prompt, systemPrompt, maxTokens)
            } catch (error: any) {
                console.warn('[VisionAIProvider] Gemini Vision failed:', error.message)
            }
        }

        // Fallback to Volcengine
        if (this.volcengineApiKey) {
            try {
                console.log('[VisionAIProvider] Trying Volcengine Vision...')
                return await this.analyzeWithVolcengine(images, prompt, systemPrompt, maxTokens)
            } catch (error: any) {
                console.warn('[VisionAIProvider] Volcengine Vision failed:', error.message)
            }
        }

        // Final fallback to Alibaba Qwen-VL
        if (this.alibabaApiKey) {
            try {
                console.log('[VisionAIProvider] Trying Alibaba Qwen-VL...')
                return await this.analyzeWithAlibaba(images, prompt, systemPrompt, maxTokens)
            } catch (error: any) {
                console.error('[VisionAIProvider] Alibaba Qwen-VL failed:', error.message)
                throw new Error('All vision AI providers failed')
            }
        }

        throw new Error('No vision AI provider configured')
    }

    private async analyzeWithGemini(
        images: string[],
        prompt: string,
        systemPrompt?: string,
        maxTokens?: number
    ): Promise<VisionAnalysisResult> {
        const content: any[] = []

        // Add images
        for (const imageUrl of images.slice(0, 3)) {
            content.push({
                type: 'image_url',
                image_url: { url: imageUrl }
            })
        }

        // Add text prompt
        content.push({
            type: 'text',
            text: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt
        })

        const response = await fetch(`${this.geminiBaseUrl}/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.geminiApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.NEWCOIN_VISION_MODEL || 'gemini-1.5-flash',
                messages: [
                    {
                        role: 'user',
                        content
                    }
                ],
                max_tokens: maxTokens
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Gemini Vision API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        const responseContent = result.choices?.[0]?.message?.content

        if (!responseContent) {
            throw new Error('No content in Gemini Vision response')
        }

        return {
            content: responseContent,
            model: process.env.NEWCOIN_VISION_MODEL || 'gemini-1.5-flash',
            provider: 'Gemini Vision (Newcoin)'
        }
    }

    private async analyzeWithVolcengine(
        images: string[],
        prompt: string,
        systemPrompt?: string,
        maxTokens?: number
    ): Promise<VisionAnalysisResult> {
        const content: any[] = []

        // Add images
        for (const imageUrl of images.slice(0, 3)) {
            content.push({
                type: 'image_url',
                image_url: { url: imageUrl }
            })
        }

        // Add text prompt
        content.push({
            type: 'text',
            text: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt
        })

        const response = await fetch(`${this.volcengineBaseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.volcengineApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.VOLCENGINE_VISION_MODEL || 'doubao-vision-pro-32k',
                messages: [
                    {
                        role: 'user',
                        content
                    }
                ],
                max_tokens: maxTokens
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Volcengine Vision API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        const responseContent = result.choices?.[0]?.message?.content

        if (!responseContent) {
            throw new Error('No content in Volcengine Vision response')
        }

        return {
            content: responseContent,
            model: process.env.VOLCENGINE_VISION_MODEL || 'doubao-vision-pro-32k',
            provider: 'Volcengine Vision'
        }
    }

    private async analyzeWithAlibaba(
        images: string[],
        prompt: string,
        systemPrompt?: string,
        maxTokens?: number
    ): Promise<VisionAnalysisResult> {
        const content: any[] = []

        // Add images
        for (const imageUrl of images.slice(0, 3)) {
            content.push({
                type: 'image_url',
                image_url: { url: imageUrl }
            })
        }

        // Add text prompt
        content.push({
            type: 'text',
            text: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt
        })

        const response = await fetch(`${this.alibabaBaseUrl}/compatible-mode/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.alibabaApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
                messages: [
                    {
                        role: 'user',
                        content
                    }
                ],
                max_tokens: maxTokens
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Alibaba Qwen-VL API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        const responseContent = result.choices?.[0]?.message?.content

        if (!responseContent) {
            throw new Error('No content in Alibaba Qwen-VL response')
        }

        return {
            content: responseContent,
            model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
            provider: 'Alibaba Qwen-VL'
        }
    }
}

// Singleton instance
export const visionAI = new VisionAIProvider()

