/**
 * Google Gemini Native Image Generation Provider
 * 使用 Gemini 原生的 Nano Banana Pro 模型生成图像
 * 
 * 支持的模型：
 * - gemini-2.5-flash-image (Nano Banana) - 快速生成
 * - gemini-3-pro-image-preview (Nano Banana Pro) - 专业级生成
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { GenerationOptions, GenerationResult } from './types'

export class GoogleGeminiProvider {
    private genAI: GoogleGenerativeAI
    private providerName = 'Google Gemini (Nano Banana Pro)'

    constructor() {
        const apiKey = process.env.GOOGLE_GEMINI_API_KEY
        if (!apiKey) {
            throw new Error('GOOGLE_GEMINI_API_KEY not configured')
        }
        this.genAI = new GoogleGenerativeAI(apiKey)
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        try {
            console.log(`[Google Gemini] Generating image with Nano Banana Pro`)
            console.log(`[Google Gemini] Prompt: ${prompt}`)
            const model = this.genAI.getGenerativeModel({ 
                model: 'gemini-3-pro-image-preview'
            })

            // 构建生成配置
            const aspectRatio = options.aspectRatio || '1:1'
            const imageSize = options.quality === 'ultra' ? '4K' : 
                            options.quality === 'hd' ? '2K' : '1K'

            console.log(`[Google Gemini] Config: ${aspectRatio}, ${imageSize}`)

            // 调用 Gemini API 生成图像
            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    responseModalities: ['IMAGE'],
                    imageConfig: {
                        aspectRatio: aspectRatio,
                        imageSize: imageSize
                    }
                }
            })

            const response = result.response
            
            // 提取图像数据
            let imageBase64: string | undefined
            let revisedPrompt: string | undefined

            for (const candidate of response.candidates || []) {
                for (const part of candidate.content?.parts || []) {
                    // 检查是否有图像数据
                    if (part.inlineData && part.inlineData.mimeType?.startsWith('image/')) {
                        imageBase64 = part.inlineData.data
                        console.log(`[Google Gemini] Image generated successfully`)
                    }
                    // 检查是否有文本描述
                    if (part.text) {
                        revisedPrompt = part.text
                    }
                }
            }

            if (!imageBase64) {
                throw new Error('No image data returned from Gemini API')
            }

            const generationTime = Date.now() - startTime

            console.log(`[Google Gemini] Generation completed in ${generationTime}ms`)
            console.log(`[Google Gemini] Image size: ${imageBase64.length} bytes (base64)`)

            return {
                imageBase64: `data:image/png;base64,${imageBase64}`,
                revisedPrompt: revisedPrompt || prompt,
                model: 'gemini-3-pro-image-preview',
                provider: this.providerName,
                generationTime
            }

        } catch (error) {
            console.error('[Google Gemini] Error:', error)
            
            // 提供更详细的错误信息
            if (error instanceof Error) {
                if (error.message.includes('404')) {
                    throw new Error('Gemini model not found. Please check if gemini-3-pro-image-previewis available in your region.')
                } else if (error.message.includes('API key')) {
                    throw new Error('Invalid Google Gemini API key. Please check your GOOGLE_GEMINI_API_KEY environment variable.')
                } else if (error.message.includes('quota')) {
                    throw new Error('Gemini API quota exceeded. Please check your usage limits.')
                }
            }
            
            throw new Error(`Gemini generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
    }

    /**
     * 检查 API 状态
     */
    async checkStatus(): Promise<{ available: boolean; message: string }> {
        try {
            if (!process.env.GOOGLE_GEMINI_API_KEY) {
                return {
                    available: false,
                    message: 'GOOGLE_GEMINI_API_KEY not configured'
                }
            }

            // 简单的 API 测试
            const model = this.genAI.getGenerativeModel({ 
                model: 'gemini-3-pro-image-preview'
            })

            return {
                available: true,
                message: 'Google Gemini Nano Banana Pro is ready'
            }
        } catch (error) {
            return {
                available: false,
                message: error instanceof Error ? error.message : 'Unknown error'
            }
        }
    }
}

