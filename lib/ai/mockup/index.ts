/**
 * Lovart.ai Mockup 核心服务
 * 整合所有子系统，提供统一的 Mockup 生成接口
 */

import { MockupConfig, MockupResult, MockupSession, BatchMockupConfig, SurfaceDetectionResult } from './types'

/**
 * 主要的 Mockup 生成函数（简化版）
 */
export async function generateMockup(config: MockupConfig): Promise<MockupResult> {
    const startTime = Date.now()
    
    try {
        console.log('[Mockup] Generating mockup...')
        
        // 简化版本：直接使用客户端合成
        const finalImage = await compositeImages(
            config.targetImage,
            config.designImage,
            config.position,
            config.size
        )
        
        const processingTime = Date.now() - startTime
        
        return {
            imageUrl: finalImage,
            metadata: {
                surfaceType: 'planar',
                material: config.material || 'auto',
                lighting: config.lighting || {},
                processingTime,
                confidence: 0.9
            }
        }
    } catch (error) {
        console.error('Mockup generation failed:', error)
        throw error
    }
}

/**
 * 合成图像（简化版）
 */
async function compositeImages(
    targetImage: string,
    designImage: string,
    position: { x: number; y: number },
    size: { width: number; height: number }
): Promise<string> {
    // 检查是否在浏览器环境
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        throw new Error('compositeImages can only run in browser environment')
    }
    
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
        }
        
        // 加载目标图像
        const targetImg = new Image()
        targetImg.crossOrigin = 'anonymous'
        
        targetImg.onload = () => {
            canvas.width = targetImg.width
            canvas.height = targetImg.height
            
            // 绘制背景（目标图像）
            ctx.drawImage(targetImg, 0, 0)
            
            // 加载设计图像
            const designImg = new Image()
            designImg.crossOrigin = 'anonymous'
            
            designImg.onload = () => {
                // 计算实际位置和尺寸
                const x = position.x * canvas.width
                const y = position.y * canvas.height
                const w = size.width * canvas.width
                const h = size.height * canvas.height
                
                // 绘制设计图像（简化版，无阴影）
                ctx.globalCompositeOperation = 'multiply'
                ctx.drawImage(designImg, x, y, w, h)
                ctx.globalCompositeOperation = 'source-over'
                
                resolve(canvas.toDataURL('image/png'))
            }
            
            designImg.onerror = () => reject(new Error('Failed to load design image'))
            designImg.src = designImage
        }
        
        targetImg.onerror = () => reject(new Error('Failed to load target image'))
        targetImg.src = targetImage
    })
}

/**
 * 批量生成 Mockup（简化版）
 */
export async function generateBatchMockup(config: BatchMockupConfig): Promise<MockupResult[]> {
    const results: MockupResult[] = []
    
    // 为每个设计和场景组合生成 Mockup
    for (const design of config.designs) {
        for (const scene of config.scenes) {
            const mockupConfig: MockupConfig = {
                ...config.baseConfig,
                designImage: design,
                targetImage: scene
            }
            
            const result = await generateMockup(mockupConfig)
            results.push(result)
        }
    }
    
    return results
}

/**
 * 智能表面检测（简化版）
 */
export async function detectMockupSurfaces(imageUrl: string): Promise<SurfaceDetectionResult> {
    // 返回默认表面
    return {
        surfaces: [{
            id: 'default',
            type: 'area',
            name: '整个图片',
            confidence: 1.0,
            geometry: {
                type: 'planar',
                boundingBox: { x: 0, y: 0, width: 1, height: 1 }
            }
        }],
        recommendedSurface: 'default'
    }
}

/**
 * 快速预览（简化版）
 */
export async function generateQuickPreview(
    designImage: string,
    targetImage: string,
    position: { x: number; y: number },
    size: { width: number; height: number }
): Promise<string> {
    return compositeImages(targetImage, designImage, position, size)
}

/**
 * 优化现有 Mockup（简化版）
 */
export async function optimizeMockup(
    mockupImage: string,
    optimizations: string[]
): Promise<string> {
    return mockupImage
}

/**
 * 导出 Mockup 会话（用于历史记录）
 */
export function createMockupSession(config: MockupConfig): MockupSession {
    return {
        id: `mockup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        status: 'idle',
        config,
        steps: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
    }
}

/**
 * 更新 Mockup 会话状态
 */
export function updateMockupSession(
    session: MockupSession,
    updates: Partial<MockupSession>
): MockupSession {
    return {
        ...session,
        ...updates,
        updatedAt: Date.now()
    }
}

