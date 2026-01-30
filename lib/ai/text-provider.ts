/**
 * Unified Text AI Provider
 * Priority: Gemini (via Newcoin) -> Volcengine Doubao -> Alibaba Qwen
 */

interface TextGenerationOptions {
    model?: string
    temperature?: number
    maxTokens?: number
    systemPrompt?: string
}

interface TextGenerationResult {
    content: string
    model: string
    provider: string
    usage?: {
        promptTokens: number
        completionTokens: number
        totalTokens: number
    }
}

export class TextAIProvider {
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

    async generate(prompt: string, options: TextGenerationOptions = {}): Promise<TextGenerationResult> {
        const { systemPrompt, temperature = 0.7, maxTokens = 2000 } = options

        // Try Gemini first
        if (this.geminiApiKey) {
            try {
                console.log('[TextAIProvider] Trying Gemini...')
                return await this.generateWithGemini(prompt, systemPrompt, temperature, maxTokens)
            } catch (error: any) {
                console.warn('[TextAIProvider] Gemini failed:', error.message)
            }
        }

        // Fallback to Volcengine
        if (this.volcengineApiKey) {
            try {
                console.log('[TextAIProvider] Trying Volcengine Doubao...')
                return await this.generateWithVolcengine(prompt, systemPrompt, temperature, maxTokens)
            } catch (error: any) {
                console.warn('[TextAIProvider] Volcengine failed:', error.message)
            }
        }

        // Final fallback to Alibaba
        if (this.alibabaApiKey) {
            try {
                console.log('[TextAIProvider] Trying Alibaba Qwen...')
                return await this.generateWithAlibaba(prompt, systemPrompt, temperature, maxTokens)
            } catch (error: any) {
                console.error('[TextAIProvider] Alibaba failed:', error.message)
                throw new Error('All AI providers failed')
            }
        }

        throw new Error('No AI provider configured')
    }

    private async generateWithGemini(
        prompt: string,
        systemPrompt?: string,
        temperature?: number,
        maxTokens?: number
    ): Promise<TextGenerationResult> {
        const messages: any[] = []

        if (systemPrompt) {
            messages.push({
                role: 'system',
                content: systemPrompt
            })
        }

        messages.push({
            role: 'user',
            content: prompt
        })

        const response = await fetch(`${this.geminiBaseUrl}/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.geminiApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.NEWCOIN_TEXT_MODEL || 'gemini-1.5-flash',
                messages,
                temperature,
                max_tokens: maxTokens
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Gemini API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        const content = result.choices?.[0]?.message?.content

        if (!content) {
            throw new Error('No content in Gemini response')
        }

        return {
            content,
            model: process.env.NEWCOIN_TEXT_MODEL || 'gemini-1.5-flash',
            provider: 'Gemini (Newcoin)',
            usage: result.usage
        }
    }

    private async generateWithVolcengine(
        prompt: string,
        systemPrompt?: string,
        temperature?: number,
        maxTokens?: number
    ): Promise<TextGenerationResult> {
        const messages: any[] = []

        if (systemPrompt) {
            messages.push({
                role: 'system',
                content: systemPrompt
            })
        }

        messages.push({
            role: 'user',
            content: prompt
        })

        const response = await fetch(`${this.volcengineBaseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.volcengineApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.VOLCENGINE_TEXT_MODEL || 'doubao-pro-32k',
                messages,
                temperature,
                max_tokens: maxTokens
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Volcengine API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        const content = result.choices?.[0]?.message?.content

        if (!content) {
            throw new Error('No content in Volcengine response')
        }

        return {
            content,
            model: process.env.VOLCENGINE_TEXT_MODEL || 'doubao-pro-32k',
            provider: 'Volcengine Doubao',
            usage: result.usage
        }
    }

    private async generateWithAlibaba(
        prompt: string,
        systemPrompt?: string,
        temperature?: number,
        maxTokens?: number
    ): Promise<TextGenerationResult> {
        const messages: any[] = []

        if (systemPrompt) {
            messages.push({
                role: 'system',
                content: systemPrompt
            })
        }

        messages.push({
            role: 'user',
            content: prompt
        })

        const response = await fetch(`${this.alibabaBaseUrl}/api/v1/services/aigc/text-generation/generation`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.alibabaApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_TEXT_MODEL || 'qwen-turbo',
                input: {
                    messages
                },
                parameters: {
                    result_format: 'message',
                    temperature,
                    max_tokens: maxTokens
                }
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Alibaba API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        const content = result.output?.choices?.[0]?.message?.content

        if (!content) {
            throw new Error('No content in Alibaba response')
        }

        return {
            content,
            model: process.env.ALIBABA_TEXT_MODEL || 'qwen-turbo',
            provider: 'Alibaba Qwen',
            usage: result.usage
        }
    }
}

// Singleton instance
export const textAI = new TextAIProvider()

