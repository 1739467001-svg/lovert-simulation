/**
 * Lovart.ai Mockup 核心服务
 * 整合所有子系统，提供统一的 Mockup 生成接口
 */

import { MockupConfig, MockupResult, MockupSession, BatchMockupConfig, SurfaceDetectionResult } from './types'
import { detectSurfaces, getMaterialPreset } from './surface-detector'
import { calculatePerspectiveMatrix, applyPerspectiveTransform } from './perspective-engine'
import { analyzeLighting, applyLighting, calculateCastShadow } from './lighting-engine'
import { MCoTEngine, generateSmartPrompt, validateRenderQuality } from './mcot-engine'

/**
 * 主要的 Mockup 生成函数
 */
export async function generateMockup(config: MockupConfig): Promise<MockupResult> {
    const startTime = Date.now()
    
    try {
        // 1. 初始化 MCoT 推理引擎
        const mcot = new MCoTEngine()
        
        // 2. 执行智能推理
        const reasoning = await mcot.execute(config)
        
        // 3. 检测表面（如果启用自动检测）
        let surfaceInfo = reasoning.surface
        if (config.autoDetect) {
            const detection = await detectSurfaces(config.targetImage)
            if (detection.surfaces.length > 0) {
                const bestSurface = detection.surfaces.find(s => s.id === detection.recommendedSurface)
                if (bestSurface) {
                    surfaceInfo = bestSurface.geometry
                }
            }
        }
        
        // 4. 分析光照
        const lighting = config.lighting || await analyzeLighting(config.targetImage)
        
        // 5. 确定材质
        const material = config.material || reasoning.material
        
        // 6. 计算透视变换
        const perspectiveMatrix = calculatePerspectiveMatrix(
            surfaceInfo,
            { width: 512, height: 512 } // 假设设计图尺寸
        )
        
        // 7. 应用透视变换
        const transformedDesign = await applyPerspectiveTransform(
            config.designImage,
            perspectiveMatrix,
            surfaceInfo
        )
        
        // 8. 应用光照和材质
        const litDesign = await applyLighting(
            transformedDesign,
            lighting,
            material
        )
        
        // 9. 合成最终图像
        const finalImage = await compositeImages(
            config.targetImage,
            litDesign,
            config.position,
            config.size,
            lighting,
            surfaceInfo
        )
        
        // 10. 质量验证
        const validation = await validateRenderQuality(finalImage)
        
        const processingTime = Date.now() - startTime
        
        return {
            imageUrl: finalImage,
            metadata: {
                surfaceType: surfaceInfo.type,
                material,
                lighting,
                processingTime,
                confidence: validation.score
            }
        }
    } catch (error) {
        console.error('Mockup generation failed:', error)
        throw error
    }
}

/**
 * 合成图像（仅客户端）
 * 注意：此函数只能在浏览器环境中运行
 */
async function compositeImages(
    targetImage: string,
    designImage: string,
    position: { x: number; y: number },
    size: { width: number; height: number },
    lighting: any,
    surface: any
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
                
                // 绘制阴影（如果需要）
                const shadow = calculateCastShadow(
                    { x, y, width: w, height: h },
                    lighting,
                    surface
                )
                
                ctx.save()
                ctx.globalAlpha = shadow.opacity
                ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
                ctx.fillRect(shadow.x, shadow.y, shadow.width, shadow.height)
                ctx.restore()
                
                // 绘制设计图像
                ctx.globalCompositeOperation = 'multiply' // 混合模式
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
 * 批量生成 Mockup
 */
export async function generateBatchMockup(config: BatchMockupConfig): Promise<MockupResult[]> {
    const results: MockupResult[] = []
    
    // 分析第一个场景以获取通用配置
    const firstScene = config.scenes[0]
    const sceneAnalysis = {
        lighting: await analyzeLighting(firstScene),
        surfaces: await detectSurfaces(firstScene)
    }
    
    // 为每个设计和场景组合生成 Mockup
    for (const design of config.designs) {
        for (const scene of config.scenes) {
            const mockupConfig: MockupConfig = {
                ...config.baseConfig,
                designImage: design,
                targetImage: scene,
                lighting: sceneAnalysis.lighting
            }
            
            const result = await generateMockup(mockupConfig)
            results.push(result)
        }
    }
    
    return results
}

/**
 * 智能表面检测（用于 UI 交互）
 */
export async function detectMockupSurfaces(imageUrl: string): Promise<SurfaceDetectionResult> {
    return await detectSurfaces(imageUrl)
}

/**
 * 快速预览（低质量，用于拖拽时实时预览）
 */
export async function generateQuickPreview(
    designImage: string,
    targetImage: string,
    position: { x: number; y: number },
    size: { width: number; height: number }
): Promise<string> {
    // 简化版本，跳过复杂的光照和材质计算
    return compositeImages(
        targetImage,
        designImage,
        position,
        size,
        { direction: { x: 0, y: -1, z: 0.5 }, intensity: 0.8, colorTemperature: 5500, ambientOcclusion: false },
        { type: 'planar', boundingBox: { x: position.x, y: position.y, width: size.width, height: size.height } }
    )
}

/**
 * 优化现有 Mockup
 */
export async function optimizeMockup(
    mockupImage: string,
    optimizations: string[]
): Promise<string> {
    // 根据优化建议重新渲染
    // 这里可以调用特定的优化函数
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

/**
 * 获取材质预设列表（用于 UI 选择）
 */
export { getMaterialPreset } from './surface-detector'

/**
 * 生成智能提示词（用于 AI 模型）
 */
export { generateSmartPrompt } from './mcot-engine'

