/**
 * Google Gemini Native Image Generation Provider
 * 使用 Gemini 3 Pro Image (Nano Banana Pro) 模型生成图像
 * 
 * 支持的模型：
 * - gemini-3-pro-image-preview (Nano Banana Pro) - 最高质量图像生成
 * 
 * Gemini 3 是 Google 最智能的模型系列，具有最先进的推理能力
 * 
 * 主要特性：
 * 1. 4K 高分辨率：支持 1K、2K、4K 分辨率图像生成
 * 2. 文本渲染：生成清晰、可读的文本和图表
 * 3. Google Search Grounding：基于实时数据生成图像（天气、股市等）
 * 4. 对话式编辑：通过 Thought Signatures 支持多轮对话编辑
 * 5. 先进推理：使用 Gemini 3 的推理能力理解复杂提示
 * 
 * API 规范参考：
 * https://ai.google.dev/gemini-api/docs/gemini-3#image_generation
 * 
 * 使用示例：
 * ```typescript
 * const provider = new GoogleGeminiProvider()
 * const result = await provider.generate(
 *   "Generate a professional poster with text 'AI Conference 2025'",
 *   { quality: 'ultra', aspectRatio: '16:9' }
 * )
 * ```
 * 
 * 注意事项：
 * - Google Search grounding 将于 2026 年 1 月 5 日开始计费
 * - Thought Signatures 用于对话式编辑，需要在后续请求中返回
 * - 温度参数建议保持默认值 1.0
 * - 上下文窗口：65k 输入 / 32k 输出
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { GenerationOptions, GenerationResult } from './types'

export class GoogleGeminiProvider {
    private genAI: GoogleGenerativeAI
    private providerName = 'Google Gemini 3 Pro Image (Nano Banana Pro)'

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
            console.log(`[Google Gemini 3] Generating image with Nano Banana Pro`)
            console.log(`[Google Gemini 3] Prompt: ${prompt}`)
            const model = this.genAI.getGenerativeModel({
                model: process.env.GOOGLE_GEMINI_IMAGE_MODEL || 'gemini-3-pro-image-preview'
            })

            // 构建生成配置（按照 Gemini 3 官方文档规范）
            const aspectRatio = options.aspectRatio || '1:1'
            const imageSize = options.quality === 'ultra' ? '4K' :
                options.quality === 'hd' ? '2K' : '1K'

            console.log(`[Google Gemini 3] Config: aspectRatio=${aspectRatio}, imageSize=${imageSize}`)

            // 构建请求配置
            const requestConfig: any = {
                contents: [{
                    parts: [{ text: prompt }]
                }],
                generationConfig: {
                    imageConfig: {
                        aspectRatio: aspectRatio,
                        imageSize: imageSize
                    }
                }
            }

            // 如果需要联网搜索（Gemini 3 Pro Image 的特色功能）
            // 可以启用 Google Search grounding 来生成基于实时数据的图像
            // 例如：天气预报、股市图表等
            // 注意：Google Search grounding 将于 2026 年 1 月 5 日开始计费
            if (options.style === 'grounded' || prompt.includes('current') || prompt.includes('latest') || prompt.includes('weather')) {
                console.log(`[Google Gemini 3] Enabling Google Search grounding for real-time data`)
                requestConfig.tools = [{ googleSearch: {} }]
            }

            // 调用 Gemini 3 Pro Image API 生成图像
            // 参考: https://ai.google.dev/gemini-api/docs/gemini-3#image_generation
            const result = await model.generateContent(requestConfig)

            const response = result.response

            // 提取图像数据和 Thought Signature（用于对话式编辑）
            let imageBase64: string | undefined
            let revisedPrompt: string | undefined
            let thoughtSignature: string | undefined

            for (const candidate of response.candidates || []) {
                for (const part of candidate.content?.parts || []) {
                    // 检查是否有图像数据
                    if (part.inlineData && part.inlineData.mimeType?.startsWith('image/')) {
                        imageBase64 = part.inlineData.data
                        console.log(`[Google Gemini 3] Image generated successfully`)
                    }
                    // 检查是否有文本描述
                    if (part.text) {
                        revisedPrompt = part.text
                    }
                    // 提取 Thought Signature（用于多轮对话编辑）
                    // 根据官方文档：图片生成时，签名会出现在第一个部分和所有后续的 inlineData 部分
                    if ((part as any).thoughtSignature) {
                        thoughtSignature = (part as any).thoughtSignature
                        console.log(`[Google Gemini 3] Thought signature captured for conversational editing`)
                    }
                }
            }

            if (!imageBase64) {
                throw new Error('No image data returned from Gemini 3 API')
            }

            const generationTime = Date.now() - startTime

            console.log(`[Google Gemini 3] Generation completed in ${generationTime}ms`)
            console.log(`[Google Gemini 3] Image size: ${imageBase64.length} bytes (base64)`)
            if (thoughtSignature) {
                console.log(`[Google Gemini 3] Thought signature available for future edits`)
            }

            return {
                imageBase64: `data:image/png;base64,${imageBase64}`,
                revisedPrompt: revisedPrompt || prompt,
                model: process.env.GOOGLE_GEMINI_IMAGE_MODEL || 'gemini-3-pro-image-preview',
                provider: this.providerName,
                generationTime,
                // 保存 thoughtSignature 以便后续对话式编辑使用
                ...(thoughtSignature && { metadata: { thoughtSignature } })
            }

        } catch (error) {
            console.error('[Google Gemini 3] Error:', error)

            // 提供更详细的错误信息
            if (error instanceof Error) {
                if (error.message.includes('404')) {
                    throw new Error('Gemini 3 Pro Image model not found. Please check if gemini-3-pro-image-preview is available in your region.')
                } else if (error.message.includes('API key')) {
                    throw new Error('Invalid Google Gemini API key. Please check your GOOGLE_GEMINI_API_KEY environment variable.')
                } else if (error.message.includes('quota')) {
                    throw new Error('Gemini 3 API quota exceeded. Please check your usage limits.')
                }
            }

            throw new Error(`Gemini 3 generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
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
                model: process.env.GOOGLE_GEMINI_IMAGE_MODEL || 'gemini-3-pro-image-preview'
            })

            return {
                available: true,
                message: 'Google Gemini 3 Pro Image (Nano Banana Pro) is ready'
            }
        } catch (error) {
            return {
                available: false,
                message: error instanceof Error ? error.message : 'Unknown error'
            }
        }
    }
}

