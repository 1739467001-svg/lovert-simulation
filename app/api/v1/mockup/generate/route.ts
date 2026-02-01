/**
 * Lovart.ai Mockup API - 国内服务商版本
 * 优先级：火山引擎 > 阿里云 > Canvas 2D 降级
 * 完全不使用 Gemini 和国外模型
 */

import { NextRequest, NextResponse } from 'next/server'
import { generateVolcengineMockup, checkVolcengineStatus } from '@/lib/ai/mockup/volcengine-mockup-engine'
import { generateAliyunMockup, checkAliyunStatus } from '@/lib/ai/mockup/aliyun-mockup-engine'

export const runtime = 'nodejs'
export const maxDuration = 300 // 5 分钟超时

/**
 * 生成 Mockup - 只使用国内服务商
 */
export async function POST(req: NextRequest) {
    const startTime = Date.now()
    
    try {
        // 1. 验证请求
        const body = await req.json()
        const { targetImage, designImage, element, options } = body
        
        if (!targetImage || !designImage || !element) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Missing required parameters',
                    details: {
                        targetImage: !targetImage ? 'required' : 'ok',
                        designImage: !designImage ? 'required' : 'ok',
                        element: !element ? 'required' : 'ok'
                    }
                },
                { status: 400 }
            )
        }
        
        // 2. 智能选择国内服务商：火山引擎 > 阿里云 > Canvas 降级
        let provider = 'canvas'
        let result
        
        console.log('[Mockup API] Using domestic providers only (国内服务商)')
        
        // 优先使用火山引擎
        const volcengineStatus = await checkVolcengineStatus()
        
        if (volcengineStatus.available) {
            console.log('[Mockup API] Using Volcengine (火山引擎 - ¥0.03-0.08/request)')
            provider = 'volcengine'
            
            try {
                result = await generateVolcengineMockup({
                    targetImage,
                    designImage,
                    element,
                    options: options || {}
                })
            } catch (error) {
                console.error('[Mockup API] Volcengine failed:', error)
                // 降级到阿里云
                const aliyunStatus = await checkAliyunStatus()
                if (aliyunStatus.available) {
                    console.log('[Mockup API] Falling back to Aliyun (阿里云)')
                    provider = 'aliyun'
                    result = await generateAliyunMockup({
                        targetImage,
                        designImage,
                        element,
                        options: options || {}
                    })
                } else {
                    throw error
                }
            }
        } else {
            // 降级到阿里云
            console.log('[Mockup API] Volcengine unavailable, trying Aliyun (阿里云)')
            console.log(`[Mockup API] Reason: ${volcengineStatus.message}`)
            
            const aliyunStatus = await checkAliyunStatus()
            
            if (aliyunStatus.available) {
                console.log('[Mockup API] Using Aliyun (阿里云 - ¥0.05-0.10/request)')
                provider = 'aliyun'
                
                result = await generateAliyunMockup({
                    targetImage,
                    designImage,
                    element,
                    options: options || {}
                })
            } else {
                // 最终降级：Canvas 2D
                console.log('[Mockup API] No domestic provider available, using Canvas 2D fallback')
                console.log(`[Mockup API] Aliyun reason: ${aliyunStatus.message}`)
                
                // 使用 Canvas 2D 降级方案
                const { compositeDesignOntoScene } = await import('@/lib/ai/mockup/composite-engine')
                
                const compositeResult = await compositeDesignOntoScene({
                    sceneImage: targetImage,
                    designImage: designImage,
                    targetSurface: element,
                    method: 'canvas',
                    options: {
                        quality: options?.quality || 'standard',
                        blendMode: 'multiply',
                        opacity: 0.9
                    }
                })
                
                result = {
                    success: true,
                    resultImage: compositeResult.resultImage,
                    processingTime: compositeResult.processingTime,
                    confidence: 0.7,
                    metadata: {
                        stages: [{
                            name: 'Canvas 2D Composition',
                            status: 'completed',
                            startTime: Date.now(),
                            endTime: Date.now(),
                            duration: compositeResult.processingTime
                        }]
                    },
                    cost: {
                        total: 0
                    }
                }
            }
        }
        
        const totalTime = Date.now() - startTime
        
        console.log(`[Mockup API] Completed in ${totalTime}ms using ${provider}`)
        console.log(`[Mockup API] Cost: ¥${(result.cost.total * 7).toFixed(4)}`)
        
        // 3. 验证结果
        if (!result.resultImage || result.resultImage.trim() === '') {
            console.error('[Mockup API] Empty result image URL')
            return NextResponse.json(
                {
                    success: false,
                    error: 'Empty result image',
                    message: 'AI service returned empty image URL',
                    provider,
                    metadata: result.metadata,
                    timestamp: new Date().toISOString()
                },
                { status: 500 }
            )
        }
        
        // 4. 返回结果
        return NextResponse.json({
            success: true,
            provider,
            result: {
                imageUrl: result.resultImage,
                processingTime: result.processingTime,
                confidence: result.confidence,
                metadata: {
                    stages: result.metadata.stages
                },
                cost: result.cost
            },
            timestamp: new Date().toISOString()
        })
        
    } catch (error) {
        console.error('[Mockup API] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: 'Mockup generation failed',
                message: error instanceof Error ? error.message : 'Unknown error',
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        )
    }
}

/**
 * 获取 API 状态
 */
export async function GET(req: NextRequest) {
    // 检查国内提供商的状态
    const volcengineStatus = await checkVolcengineStatus()
    const aliyunStatus = await checkAliyunStatus()
    
    return NextResponse.json({
        success: true,
        service: 'Lovart.ai Mockup API (国内版)',
        version: '6.0.0',
        status: 'operational',
        providers: {
            volcengine: {
                available: volcengineStatus.available,
                message: volcengineStatus.message,
                cost: '¥0.03-0.08/request',
                priority: 1,
                recommended: true,
                tier: 'standard',
                features: ['China server', 'Fast speed', 'Chinese support', 'Doubao Vision']
            },
            aliyun: {
                available: aliyunStatus.available,
                message: aliyunStatus.message,
                cost: '¥0.05-0.10/request',
                priority: 2,
                recommended: true,
                tier: 'standard',
                features: ['China server', 'Enterprise grade', 'Qwen VL', 'Stable']
            },
            canvas: {
                available: true,
                message: 'Canvas 2D fallback always available',
                cost: 'FREE',
                priority: 3,
                recommended: false,
                tier: 'basic',
                features: ['Client-side', 'No API calls', 'Basic composition', 'Instant']
            }
        },
        features: [
            '国内服务商优先',
            '火山引擎 Doubao Vision',
            '阿里云通义千问 VL',
            'Canvas 2D 降级方案',
            '每次操作只调用 1 次 API',
            '完全不使用 Gemini 和国外模型'
        ],
        pricing: {
            volcengine: {
                perRequest: 0.005,
                currency: 'USD',
                priceInCNY: '¥0.03-0.08',
                note: 'Low cost, China server',
                tier: 'Standard'
            },
            aliyun: {
                perRequest: 0.01,
                currency: 'USD',
                priceInCNY: '¥0.05-0.10',
                note: 'Enterprise grade, stable',
                tier: 'Standard'
            },
            canvas: {
                perRequest: 0,
                currency: 'CNY',
                note: 'Free fallback, basic quality',
                tier: 'Basic'
            }
        },
        limits: {
            maxImageSize: '4096x4096',
            maxFileSize: '10MB',
            timeout: '300s'
        },
        changelog: {
            v6: {
                date: '2026-01-31',
                changes: [
                    '完全移除 Gemini 和国外模型',
                    '只使用火山引擎和阿里云',
                    '每次操作只调用 1 次 API',
                    'Canvas 2D 作为免费降级方案'
                ]
            }
        }
    })
}

