import { NextRequest, NextResponse } from 'next/server'

/**
 * 标记分析 API - 使用 NVIDIA kimi-k2.5 多模态模型分析标记位置的内容
 * POST /api/chat/analyze-marker
 * 
 * 支持的提供商: nvidia (kimi-k2.5)
 * 
 * Body: { imageUrl: string (base64), relX?: number, relY?: number }
 * Returns: { success: boolean, description: string }
 */

// 压缩图片 - 限制最大尺寸和质量
function compressImage(base64Data: string, maxSizeKB: number = 300): Promise<string> {
    return new Promise((resolve) => {
        // 如果已经小于限制，直接返回
        const currentSizeKB = Math.round(base64Data.length / 1024)
        if (currentSizeKB <= maxSizeKB) {
            console.log(`[Vision API] 图片大小 ${currentSizeKB}KB，无需压缩`)
            resolve(base64Data)
            return
        }

        console.log(`[Vision API] 图片 ${currentSizeKB}KB 太大，需要压缩到 ${maxSizeKB}KB 以下`)

        // 在服务端无法使用 Canvas，返回原图并添加警告
        // 实际压缩应该在前端进行
        console.warn(`[Vision API] 服务端无法压缩图片，建议在前端压缩`)
        resolve(base64Data)
    })
}

// NVIDIA API 调用
async function callNvidiaAPI(apiKey: string, model: string, imageData: string, prompt: string): Promise<string> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000)

    const imageSizeKB = Math.round(imageData.length / 1024)
    console.log(`[NVIDIA API] 调用 ${model}`)
    console.log(`[NVIDIA API] 图片大小: ${imageSizeKB}KB`)

    try {
        const startTime = Date.now()

        const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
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
                max_tokens: 100,
                temperature: 0.3,
                stream: false
            }),
            signal: controller.signal
        })

        clearTimeout(timeout)
        const elapsed = Date.now() - startTime
        console.log(`[NVIDIA API] 响应时间: ${elapsed}ms, 状态: ${response.status}`)

        if (!response.ok) {
            const errorText = await response.text()
            console.error(`[NVIDIA API] 错误响应:`, errorText)
            throw new Error(`NVIDIA API Error: ${response.status}`)
        }

        const data = await response.json()
        console.log(`[NVIDIA API] 响应数据:`, JSON.stringify(data).slice(0, 500))

        const content = data.choices?.[0]?.message?.content?.trim()
        if (!content) {
            throw new Error('Empty response from NVIDIA API')
        }

        return content
    } catch (err: any) {
        clearTimeout(timeout)
        if (err.name === 'AbortError') {
            console.error(`[NVIDIA API] 超时 (60s)`)
            throw new Error('NVIDIA API Timeout (60s)')
        }
        console.error(`[NVIDIA API] 错误:`, err.message)
        throw err
    }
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
                max_tokens: 100,
                temperature: 0.3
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
        console.log(`[GLM API] 响应数据:`, JSON.stringify(data).slice(0, 500))

        const content = data.choices?.[0]?.message?.content?.trim()
        if (!content) {
            throw new Error('Empty response from GLM API')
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
        const { imageUrl, relX, relY } = await request.json()

        if (!imageUrl) {
            return NextResponse.json({ success: false, error: 'imageUrl is required' }, { status: 400 })
        }

        console.log('[Marker Analyze] 开始分析标记位置')
        console.log('[Marker Analyze] 相对坐标:', { relX, relY })

        // 构建位置描述提示
        let positionHint = ''
        if (relX !== undefined && relY !== undefined) {
            const xPos = relX < 0.33 ? '左侧' : relX > 0.66 ? '右侧' : '中间'
            const yPos = relY < 0.33 ? '上方' : relY > 0.66 ? '下方' : '中间'
            positionHint = `用户标记了图片的${yPos}${xPos}区域（约${Math.round(relX * 100)}%, ${Math.round(relY * 100)}%位置）。`
        }

        const prompt = `${positionHint}请用简短的中文（最多6个字）描述用户标记位置附近的主要视觉元素。只返回描述词，不要解释。例如：二维码、人物、红色按钮、文字"购买"、装饰图案`

        // 确保图片格式正确
        let imageData = imageUrl
        if (!imageUrl.startsWith('data:')) {
            imageData = `data:image/png;base64,${imageUrl}`
        }

        // 尝试调用 NVIDIA API
        const nvidiaApiKey = process.env.NVIDIA_API_KEY
        if (nvidiaApiKey) {
            const model = process.env.NVIDIA_VISION_MODEL || 'moonshotai/kimi-k2.5'
            try {
                const result = await callNvidiaAPI(nvidiaApiKey, model, imageData, prompt)
                const cleanText = result.replace(/^[-•\s]+/, '').slice(0, 20)
                console.log(`[Marker Analyze] ✅ NVIDIA 分析结果:`, cleanText)
                return NextResponse.json({ success: true, description: cleanText })
            } catch (err: any) {
                console.error('[Marker Analyze] NVIDIA 分析失败:', err.message)
            }
        }

        // 降级: 尝试 GLM-4V
        const glmApiKey = process.env.GLM_API_KEY
        if (glmApiKey) {
            const model = process.env.GLM_VISION_MODEL || 'glm-4v'
            try {
                const result = await callGLMAPI(glmApiKey, model, imageData, prompt)
                const cleanText = result.replace(/^[-•\s]+/, '').slice(0, 20)
                console.log(`[Marker Analyze] ✅ GLM 分析结果:`, cleanText)
                return NextResponse.json({ success: true, description: cleanText })
            } catch (err: any) {
                console.error('[Marker Analyze] GLM 分析失败:', err.message)
            }
        }

        // 所有 API 都失败时返回位置描述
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
