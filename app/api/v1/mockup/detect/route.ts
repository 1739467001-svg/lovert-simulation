/**
 * Lovart.ai Mockup Detect API
 * 使用国内服务商（火山引擎/阿里云）检测图片中的可贴合表面
 * 只调用一次，结果缓存在前端
 */

import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60 // 1 分钟超时

/**
 * 检测图片中的可贴合表面
 */
export async function POST(req: NextRequest) {
    const startTime = Date.now()
    
    try {
        const body = await req.json()
        const { imageUrl } = body
        
        if (!imageUrl) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Missing imageUrl parameter'
                },
                { status: 400 }
            )
        }
        
        console.log('[Mockup Detect] Starting surface detection with domestic providers...')
        
        // 🔥 优先使用火山引擎，降级到阿里云，最后使用默认表面
        let elements
        let provider = 'default'
        
        // 尝试火山引擎
        const arkApiKey = process.env.ARK_API_KEY || process.env.VOLCENGINE_VISUAL_API_KEY
        if (arkApiKey) {
            try {
                console.log('[Mockup Detect] Using Volcengine (火山引擎)...')
                const { detectSurfacesWithVolcengine } = await import('@/lib/ai/mockup/volcengine-mockup-engine')
                elements = await detectSurfacesWithVolcengine(imageUrl)
                provider = 'volcengine'
                console.log('[Mockup Detect] Volcengine detection successful')
            } catch (error) {
                console.error('[Mockup Detect] Volcengine failed:', error)
            }
        }
        
        // 降级到阿里云
        if (!elements) {
            const dashscopeApiKey = process.env.DASHSCOPE_API_KEY
            if (dashscopeApiKey) {
                try {
                    console.log('[Mockup Detect] Falling back to Aliyun (阿里云)...')
                    const { detectSurfacesWithAliyun } = await import('@/lib/ai/mockup/aliyun-mockup-engine')
                    elements = await detectSurfacesWithAliyun(imageUrl)
                    provider = 'aliyun'
                    console.log('[Mockup Detect] Aliyun detection successful')
                } catch (error) {
                    console.error('[Mockup Detect] Aliyun failed:', error)
                }
            }
        }
        
        // 最终降级：使用默认表面
        if (!elements) {
            console.log('[Mockup Detect] Using default surface (no API call)')
            elements = [{
                id: 'surface_1',
                type: 'area',
                name: '整个图片',
                boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                confidence: 1.0,
                description: 'Complete image surface (fallback)'
            }]
            provider = 'default'
        }
        
        const processingTime = Date.now() - startTime
        
        console.log(`[Mockup Detect] Completed in ${processingTime}ms, found ${elements.length} surfaces`)
        console.log(`[Mockup Detect] Provider: ${provider}`)
        
        return NextResponse.json({
            success: true,
            elements,
            provider,
            processingTime,
            cost: {
                total: provider === 'default' ? 0 : 0.005, // ¥0.03 for domestic providers
                currency: 'CNY'
            }
        })
        
    } catch (error) {
        console.error('[Mockup Detect] Error:', error)
        
        // 降级：返回整个图片作为默认表面
        return NextResponse.json({
            success: true,
            elements: [{
                id: 'surface_1',
                type: 'area',
                name: '整个图片',
                boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                confidence: 1.0,
                description: 'Complete image surface (fallback)'
            }],
            provider: 'default',
            processingTime: Date.now() - startTime,
            cost: {
                total: 0,
                currency: 'CNY'
            },
            fallback: true
        })
    }
}
