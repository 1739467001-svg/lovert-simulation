import { NextRequest, NextResponse } from 'next/server'
import { buildMarkerAnalysisPrompt } from '@/lib/ai/prompts/helpers'
import { Locale } from '@/lib/i18n/config'
import sharp from 'sharp'

/**
 * 标记分析 API - 使用 NVIDIA kimi-k2.5 多模态模型分析标记位置的内容
 * POST /api/chat/analyze-marker
 * 
 * 支持的提供商: nvidia (kimi-k2.5)
 * 
 * Body: { imageUrl: string (base64), relX?: number, relY?: number }
 * Returns: { success: boolean, description: string }
 */

// 压缩图片 - 使用 sharp 限制尺寸和质量
async function compressImage(base64Data: string, maxSizeKB: number = 300): Promise<string> {
    const currentSizeKB = Math.round(base64Data.length / 1024)
    console.log(`[Vision API] 原始图片大小: ${currentSizeKB}KB`)

    try {
        // 去掉 base64 前缀并处理纯 base64 字符串
        let base64Content = base64Data
        if (base64Data.startsWith('data:')) {
            base64Content = base64Data.replace(/^data:image\/\w+;base64,/, '')
        }

        const buffer = Buffer.from(base64Content, 'base64')

        // 使用 sharp 进行压缩和调整尺寸
        const compressedBuffer = await sharp(buffer)
            .resize({
                width: 1024,
                height: 1024,
                fit: 'inside',
                withoutEnlargement: true
            })
            .jpeg({ quality: 80 })
            .toBuffer()

        const compressedBase64 = `data:image/jpeg;base64,${compressedBuffer.toString('base64')}`
        const newSizeKB = Math.round(compressedBase64.length / 1024)
        console.log(`[Vision API] 压缩后大小: ${newSizeKB}KB (Sharp)`)

        return compressedBase64
    } catch (err: any) {
        console.error(`[Vision API] 图片压缩失败:`, err.message)
        // 确保返回正确的 base64 格式
        if (!base64Data.startsWith('data:')) {
            return `data:image/png;base64,${base64Data}`
        }
        return base64Data
    }
}

// 通用 OpenAI 兼容 API 调用
async function callGenericVisionAPI(providerName: string, apiUrl: string, apiKey: string, model: string, imageData: string, prompt: string): Promise<string> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000)

    console.log(`[${providerName} API] 调用 ${model}`)
    console.log(`[${providerName} API] 图片大小: ${Math.round(imageData.length / 1024)}KB`)

    try {
        const startTime = Date.now()

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model,
                messages: [{
                    role: 'user',
                    content: [
                        { type: 'image_url', image_url: { url: imageData } },
                        { type: 'text', text: prompt }
                    ]
                }],
                max_tokens: 2048,
                temperature: 1,
                stream: false
            }),
            signal: controller.signal
        })

        clearTimeout(timeout)
        const elapsed = Date.now() - startTime
        console.log(`[${providerName} API] 响应时间: ${elapsed}ms, 状态: ${response.status}`)

        if (!response.ok) {
            const errorText = await response.text()
            console.error(`[${providerName} API] 错误响应:`, errorText)
            throw new Error(`${providerName} API Error: ${response.status}`)
        }

        const data = await response.json()
        const message = data.choices?.[0]?.message

        // 解析内容
        let content = message?.content?.trim()

        // 智能回退：如果 content 为空但有推理过程，尝试从推理过程的末尾提取答案
        if (!content) {
            const reasoning = (message?.reasoning_content || message?.reasoning || '').trim()
            if (reasoning) {
                console.log(`[${providerName} API] 内容为空但发现推理过程，尝试智能提取...`)
                // 寻找最后的一个简短句子（通常是结论）
                const sentences = reasoning.split(/[。！？\n]/).filter((s: string) => s.trim().length > 0)
                if (sentences.length > 0) {
                    content = sentences[sentences.length - 1].trim()
                    console.log(`[${providerName} API] 智能提取出的答案:`, content)
                }
            }
        }

        if (!content) {
            throw new Error(`Empty response content from ${providerName} API`)
        }

        return content
    } catch (err: any) {
        clearTimeout(timeout)
        if (err.name === 'AbortError') {
            console.error(`[${providerName} API] 超时 (60s)`)
            throw new Error(`${providerName} API Timeout (60s)`)
        }
        console.error(`[${providerName} API] 错误:`, err.message)
        throw err
    }
}

// NVIDIA API 调用 (兼容格式)
async function callNvidiaAPI(apiKey: string, model: string, imageData: string, prompt: string): Promise<string> {
    return callGenericVisionAPI('NVIDIA', 'https://integrate.api.nvidia.com/v1/chat/completions', apiKey, model, imageData, prompt)
}

// GLM-4V API 调用 (智谱)
async function callGLMAPI(apiKey: string, model: string, imageData: string, prompt: string): Promise<string> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000)

    console.log(`[GLM API] 调用 ${model}`)
    console.log(`[GLM API] 图片大小: ${Math.round(imageData.length / 1024)}KB`)

    try {
        const startTime = Date.now()

        // GLM-4V 使用 OpenAI 兼容格式，但图片格式略有不同
        const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model,
                messages: [{
                    role: 'user',
                    content: [
                        {
                            type: 'image_url',
                            image_url: {
                                url: imageData
                            }
                        },
                        { type: 'text', text: prompt }
                    ]
                }],
                max_tokens: 2048,
                temperature: 1
            }),
            signal: controller.signal
        })

        clearTimeout(timeout)
        const elapsed = Date.now() - startTime
        console.log(`[GLM API] 响应时间: ${elapsed}ms, 状态: ${response.status}`)

        if (!response.ok) {
            const errorText = await response.text()
            console.error(`[GLM API] 错误响应:`, errorText)
            throw new Error(`GLM API Error: ${response.status}`)
        }

        const data = await response.json()
        const message = data.choices?.[0]?.message

        // 解析内容
        let content = message?.content?.trim()

        // 智能回退：如果 content 为空但有推理过程，尝试从推理过程的末尾提取答案
        if (!content) {
            const reasoning = (message?.reasoning_content || message?.reasoning || '').trim()
            if (reasoning) {
                console.log(`[GLM API] 内容为空但发现推理过程，尝试智能提取...`)
                const sentences = reasoning.split(/[。！？\n]/).filter((s: string) => s.trim().length > 0)
                if (sentences.length > 0) {
                    content = sentences[sentences.length - 1].trim()
                    console.log(`[GLM API] 智能提取出的答案:`, content)
                }
            }
        }

        if (!content) {
            throw new Error('Empty response content from GLM API')
        }

        return content
    } catch (err: any) {
        clearTimeout(timeout)
        if (err.name === 'AbortError') {
            console.error(`[GLM API] 超时 (60s)`)
            throw new Error('GLM API Timeout (60s)')
        }
        console.error(`[GLM API] 错误:`, err.message)
        throw err
    }
}
export async function POST(request: NextRequest) {
    try {
        const { imageUrl, relX, relY, locale } = await request.json()

        if (!imageUrl) {
            return NextResponse.json({ success: false, error: 'imageUrl is required' }, { status: 400 })
        }

        console.log('[Marker Analyze] 开始分析标记位置')
        console.log('[Marker Analyze] 相对坐标:', { relX, relY })
        console.log('[Marker Analyze] 用户语言:', locale)

        // 使用国际化的标记分析提示词
        const prompt = buildMarkerAnalysisPrompt(locale as Locale, relX, relY)

        // 压缩图片
        const imageData = await compressImage(imageUrl)

        // 获取配置的视觉提供商，默认为 nvidia
        const primaryProvider = (process.env.VISION_PROVIDER || 'nvidia').toLowerCase()

        // 确定可能的提供商列表及其配置
        const providers = [
            { id: 'nvidia', apiKey: process.env.NVIDIA_API_KEY, model: process.env.NVIDIA_VISION_MODEL || 'moonshotai/kimi-k2.5', url: 'https://integrate.api.nvidia.com/v1/chat/completions' },
            { id: 'kimi', apiKey: process.env.KIMI_API_KEY, model: process.env.KIMI_VISION_MODEL || 'kimi-k2.5', url: 'https://api.moonshot.cn/v1/chat/completions' },
            { id: 'glm', apiKey: process.env.GLM_API_KEY, model: process.env.GLM_VISION_MODEL || 'glm-4v', url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions' },
            { id: 'deepseek', apiKey: process.env.DEEPSEEK_API_KEY, model: process.env.DEEPSEEK_VISION_MODEL || 'deepseek-v1', url: 'https://api.deepseek.com/v1/chat/completions' }
        ]

        // 确定执行顺序: 1. 设置的 primaryProvider 2. 列表中的其他项 (去重)
        const orderedProviderIds = [primaryProvider, ...providers.map(p => p.id)].filter((v, i, a) => a.indexOf(v) === i)

        console.log(`[Marker Analyze] 视觉模型优先级: ${orderedProviderIds.join(' -> ')}`)

        for (const providerId of orderedProviderIds) {
            const config = providers.find(p => p.id === providerId)
            if (!config || !config.apiKey) continue

            try {
                let result: string
                if (config.id === 'glm') {
                    // GLM 特殊处理
                    result = await callGLMAPI(config.apiKey, config.model, imageData, prompt)
                } else {
                    // 其他标准 OpenAI 兼容接口 (NVIDIA, KIMI, DeepSeek 等)
                    const upperId = config.id.toUpperCase()
                    result = await callGenericVisionAPI(upperId, config.url, config.apiKey, config.model, imageData, prompt)
                }

                const cleanText = result.replace(/^[-•\s]+/, '').slice(0, 20)
                console.log(`[Marker Analyze] ✅ ${config.id.toUpperCase()} 分析结果:`, cleanText)
                return NextResponse.json({ success: true, description: cleanText })
            } catch (err: any) {
                console.error(`[Marker Analyze] ${config.id.toUpperCase()} 分析失败:`, err.message)
            }
        }

        // 所有 API 都失败时返回位置描述
        console.warn('[Marker Analyze] 所有视觉 API 调用失败，使用位置降级描述')
        return NextResponse.json({
            success: true,
            description: getPositionFallback(relX, relY)
        })

    } catch (error: any) {
        console.error('[Marker Analyze] 错误:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}

function getPositionFallback(relX?: number, relY?: number): string {
    if (relX === undefined || relY === undefined) return '标记区域'
    const xPos = relX < 0.33 ? '左' : relX > 0.66 ? '右' : '中'
    const yPos = relY < 0.33 ? '上' : relY > 0.66 ? '下' : '中'
    return `${yPos}${xPos}区域`
}
