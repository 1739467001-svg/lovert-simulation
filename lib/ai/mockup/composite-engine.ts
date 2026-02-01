/**
 * Lovart.ai Mockup - 图像合成引擎
 * 
 * 将设计图智能贴合到 3D 场景中的物体表面
 * 支持多种合成方法：Imagen 3、ControlNet、Canvas
 * 
 * 注意：此文件只能在服务器端运行（Node.js）
 */

// 动态导入 canvas，避免在客户端加载
let createCanvas: any
let loadImage: any
let Image: any

// 只在服务器端导入 canvas
if (typeof window === 'undefined') {
    try {
        const canvasModule = require('canvas')
        createCanvas = canvasModule.createCanvas
        loadImage = canvasModule.loadImage
        Image = canvasModule.Image
    } catch (error) {
        console.warn('[Composite Engine] canvas module not available, will use fallback')
    }
}

export interface CompositeRequest {
    sceneImage: string      // 3D 场景图 URL 或 base64
    designImage: string     // 设计图 URL 或 base64
    targetSurface: {
        id: string
        name: string
        boundingBox: { x: number; y: number; width: number; height: number }
        type: 'object' | 'surface' | 'area'
    }
    method?: 'imagen3' | 'controlnet' | 'canvas'
    options?: {
        quality?: 'draft' | 'standard' | 'high' | '4k'
        blendMode?: 'multiply' | 'overlay' | 'normal'
        opacity?: number
    }
}

export interface CompositeResult {
    success: boolean
    resultImage: string     // base64 data URL
    method: string
    processingTime: number
    metadata?: {
        appliedTransform?: string
        blendMode?: string
    }
}

/**
 * 主函数：合成设计图到场景
 */
export async function compositeDesignOntoScene(
    request: CompositeRequest
): Promise<CompositeResult> {
    const startTime = Date.now()
    
    try {
        const method = request.method || 'canvas'
        
        console.log(`[Composite] Using method: ${method}`)
        console.log(`[Composite] Target surface: ${request.targetSurface.name}`)
        
        let result: CompositeResult
        
        switch (method) {
            case 'imagen3':
                result = await compositeWithImagen3(request)
                break
            
            case 'controlnet':
                result = await compositeWithControlNet(request)
                break
            
            case 'canvas':
            default:
                result = await compositeWithCanvas(request)
                break
        }
        
        result.processingTime = Date.now() - startTime
        console.log(`[Composite] Completed in ${result.processingTime}ms`)
        
        return result
        
    } catch (error) {
        console.error('[Composite] Error:', error)
        throw error
    }
}

/**
 * 方案 1: 使用 Canvas 进行客户端合成（降级方案）
 * 
 * 特点：
 * - 免费，速度快
 * - 基础透视变形
 * - 简单的混合模式
 */
async function compositeWithCanvas(
    request: CompositeRequest
): Promise<CompositeResult> {
    const startTime = Date.now()
    
    try {
        console.log('[Canvas Composite] Loading images...')
        
        // 1. 加载场景图和设计图
        const sceneImg = await loadImageFromUrl(request.sceneImage)
        const designImg = await loadImageFromUrl(request.designImage)
        
        console.log(`[Canvas Composite] Scene: ${sceneImg.width}x${sceneImg.height}`)
        console.log(`[Canvas Composite] Design: ${designImg.width}x${designImg.height}`)
        
        // 2. 创建 Canvas
        const canvas = createCanvas(sceneImg.width, sceneImg.height)
        const ctx = canvas.getContext('2d')
        
        // 3. 绘制场景图
        ctx.drawImage(sceneImg, 0, 0)
        
        // 4. 计算目标位置（相对于场景）
        const box = request.targetSurface.boundingBox
        const targetX = box.x * sceneImg.width
        const targetY = box.y * sceneImg.height
        const targetW = box.width * sceneImg.width
        const targetH = box.height * sceneImg.height
        
        console.log(`[Canvas Composite] Target position: (${targetX}, ${targetY}) ${targetW}x${targetH}`)
        
        // 5. 应用透视变形（如果需要）
        const blendMode = request.options?.blendMode || 'multiply'
        const opacity = request.options?.opacity || 0.9
        
        ctx.save()
        
        // 设置混合模式
        ctx.globalCompositeOperation = blendMode as GlobalCompositeOperation
        ctx.globalAlpha = opacity
        
        // 6. 绘制设计图到目标位置
        // 简单缩放（基础方案）
        ctx.drawImage(designImg, targetX, targetY, targetW, targetH)
        
        ctx.restore()
        
        // 7. 转换为 base64
        const resultDataUrl = canvas.toDataURL('image/png')
        
        console.log('[Canvas Composite] Composition completed')
        
        return {
            success: true,
            resultImage: resultDataUrl,
            method: 'canvas',
            processingTime: Date.now() - startTime,
            metadata: {
                appliedTransform: 'simple-scale',
                blendMode: blendMode
            }
        }
        
    } catch (error) {
        console.error('[Canvas Composite] Error:', error)
        throw error
    }
}

/**
 * 方案 2: 使用 Imagen 3 进行高级合成（已删除）
 * 
 * 注意：Imagen 3 引擎已删除，直接降级到 Canvas
 */
async function compositeWithImagen3(
    request: CompositeRequest
): Promise<CompositeResult> {
    console.warn('[Imagen3 Composite] Imagen3 engine removed, falling back to Canvas')
    return await compositeWithCanvas(request)
}

/**
 * 方案 3: 使用 ControlNet 进行合成
 * 
 * 特点：
 * - 开源模型
 * - 成本较低
 * - 质量中等
 */
async function compositeWithControlNet(
    request: CompositeRequest
): Promise<CompositeResult> {
    const startTime = Date.now()
    
    try {
        console.log('[ControlNet Composite] Starting...')
        
        // TODO: 实现 ControlNet 合成
        // 需要：
        // 1. 生成深度图
        // 2. 使用 ControlNet + Inpainting
        // 3. 返回结果
        
        console.warn('[ControlNet Composite] Not implemented yet, falling back to Canvas')
        return await compositeWithCanvas(request)
        
    } catch (error) {
        console.error('[ControlNet Composite] Error:', error)
        return await compositeWithCanvas(request)
    }
}

/**
 * 辅助函数：从 URL 或 base64 加载图片
 */
async function loadImageFromUrl(imageUrl: string): Promise<Image> {
    try {
        // 如果是 data URL，直接加载
        if (imageUrl.startsWith('data:')) {
            const base64Data = imageUrl.split(',')[1]
            const buffer = Buffer.from(base64Data, 'base64')
            return await loadImage(buffer)
        }
        
        // 如果是 HTTP URL，直接下载（服务器端无 CORS 限制）
        if (imageUrl.startsWith('http')) {
            const response = await fetch(imageUrl)
            if (!response.ok) {
                throw new Error(`Failed to fetch image: ${response.statusText}`)
            }
            
            const arrayBuffer = await response.arrayBuffer()
            const buffer = Buffer.from(arrayBuffer)
            return await loadImage(buffer)
        }
        
        // 否则当作文件路径
        return await loadImage(imageUrl)
        
    } catch (error) {
        console.error('[loadImageFromUrl] Error:', error)
        throw error
    }
}

/**
 * 辅助函数：计算透视变换矩阵（高级版本）
 * 
 * 使用 8 点算法计算从源四边形到目标四边形的透视变换
 */
export function calculatePerspectiveMatrix(
    src: Array<{ x: number; y: number }>,  // 4 个角点（左上、右上、右下、左下）
    dst: Array<{ x: number; y: number }>   // 4 个角点
): number[] {
    // 简化版本：返回仿射变换矩阵
    // 完整的透视变换需要使用齐次坐标和矩阵求解
    
    // 计算缩放和平移
    const srcWidth = src[1].x - src[0].x
    const srcHeight = src[2].y - src[1].y
    const dstWidth = dst[1].x - dst[0].x
    const dstHeight = dst[2].y - dst[1].y
    
    const scaleX = dstWidth / srcWidth
    const scaleY = dstHeight / srcHeight
    const translateX = dst[0].x - src[0].x * scaleX
    const translateY = dst[0].y - src[0].y * scaleY
    
    // 返回 2D 仿射变换矩阵 [a, b, c, d, e, f]
    // x' = a*x + c*y + e
    // y' = b*x + d*y + f
    return [
        scaleX,     // a
        0,          // b
        0,          // c
        scaleY,     // d
        translateX, // e
        translateY  // f
    ]
}

/**
 * 辅助函数：应用透视变形到图片
 */
export async function applyPerspectiveWarp(
    image: Image,
    corners: Array<{ x: number; y: number }>
): Promise<string> {
    try {
        // 创建 Canvas
        const canvas = createCanvas(image.width, image.height)
        const ctx = canvas.getContext('2d')
        
        // 计算变换矩阵
        const srcCorners = [
            { x: 0, y: 0 },
            { x: image.width, y: 0 },
            { x: image.width, y: image.height },
            { x: 0, y: image.height }
        ]
        
        const matrix = calculatePerspectiveMatrix(srcCorners, corners)
        
        // 应用变换
        ctx.setTransform(
            matrix[0], matrix[1],
            matrix[2], matrix[3],
            matrix[4], matrix[5]
        )
        
        // 绘制图片
        ctx.drawImage(image, 0, 0)
        
        // 返回结果
        return canvas.toDataURL('image/png')
        
    } catch (error) {
        console.error('[applyPerspectiveWarp] Error:', error)
        throw error
    }
}

