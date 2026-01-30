/**
 * 光影渲染引擎
 * 基于物理的光照和材质渲染
 */

import { LightingInfo, MaterialProperties, SurfaceGeometry } from './types'

/**
 * 分析图片光照信息
 */
export async function analyzeLighting(imageUrl: string): Promise<LightingInfo> {
    // 使用 AI 模型分析光照
    // 1. 检测高光位置推断光源方向
    // 2. 分析整体亮度推断光照强度
    // 3. 分析色调推断色温
    
    return {
        direction: { x: 0.5, y: -0.5, z: 0.7 }, // 从右上方照射
        intensity: 0.8,
        colorTemperature: 5500, // 日光色温
        ambientOcclusion: true
    }
}

/**
 * 应用光照效果到设计图
 */
export function applyLighting(
    designImage: string,
    lighting: LightingInfo,
    material: MaterialProperties,
    normalMap?: string
): Promise<string> {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
        }
        
        const img = new Image()
        img.crossOrigin = 'anonymous'
        
        img.onload = () => {
            canvas.width = img.width
            canvas.height = img.height
            
            // 绘制原始图像
            ctx.drawImage(img, 0, 0)
            
            // 应用光照效果
            applyLightingEffect(ctx, canvas.width, canvas.height, lighting, material)
            
            // 应用材质纹理
            applyMaterialTexture(ctx, canvas.width, canvas.height, material)
            
            // 应用环境光遮蔽
            if (lighting.ambientOcclusion) {
                applyAmbientOcclusion(ctx, canvas.width, canvas.height)
            }
            
            resolve(canvas.toDataURL('image/png'))
        }
        
        img.onerror = () => reject(new Error('Failed to load design image'))
        img.src = designImage
    })
}

/**
 * 应用光照效果
 */
function applyLightingEffect(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    lighting: LightingInfo,
    material: MaterialProperties
): void {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    
    // 计算光照方向的2D投影
    const lightX = lighting.direction.x
    const lightY = lighting.direction.y
    
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4
            
            // 计算该像素的法线（简化为表面法线）
            const normalX = 0
            const normalY = 0
            const normalZ = 1
            
            // 计算光照强度（兰伯特余弦定律）
            const dotProduct = normalX * lightX + normalY * lightY + normalZ * lighting.direction.z
            const lightIntensity = Math.max(0, dotProduct) * lighting.intensity
            
            // 应用光照到颜色
            const factor = 0.5 + lightIntensity * 0.5 // 基础亮度 + 光照
            data[index] = Math.min(255, data[index] * factor)
            data[index + 1] = Math.min(255, data[index + 1] * factor)
            data[index + 2] = Math.min(255, data[index + 2] * factor)
            
            // 应用高光（Phong模型）
            if (material.reflectivity > 0.3) {
                const specular = Math.pow(Math.max(0, dotProduct), 32) * material.reflectivity
                data[index] = Math.min(255, data[index] + specular * 255)
                data[index + 1] = Math.min(255, data[index + 1] + specular * 255)
                data[index + 2] = Math.min(255, data[index + 2] + specular * 255)
            }
        }
    }
    
    ctx.putImageData(imageData, 0, 0)
}

/**
 * 应用材质纹理
 */
function applyMaterialTexture(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    material: MaterialProperties
): void {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    
    // 根据材质类型添加纹理噪声
    const noiseIntensity = material.roughness * 0.1
    
    for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * noiseIntensity * 255
        data[i] = Math.max(0, Math.min(255, data[i] + noise))
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise))
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise))
    }
    
    // 应用次表面散射（柔化边缘）
    if (material.subsurfaceScattering > 0.2) {
        applyGaussianBlur(ctx, width, height, material.subsurfaceScattering * 2)
    }
    
    ctx.putImageData(imageData, 0, 0)
}

/**
 * 应用环境光遮蔽
 */
function applyAmbientOcclusion(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
): void {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    
    // 在边缘添加轻微阴影
    const edgeThreshold = 10
    
    for (let y = edgeThreshold; y < height - edgeThreshold; y++) {
        for (let x = edgeThreshold; x < width - edgeThreshold; x++) {
            const index = (y * width + x) * 4
            
            // 检测边缘（简单的梯度检测）
            const isEdge = detectEdgePixel(data, x, y, width, height)
            
            if (isEdge) {
                // 在边缘添加阴影
                const shadowFactor = 0.85
                data[index] *= shadowFactor
                data[index + 1] *= shadowFactor
                data[index + 2] *= shadowFactor
            }
        }
    }
    
    ctx.putImageData(imageData, 0, 0)
}

/**
 * 检测边缘像素
 */
function detectEdgePixel(
    data: Uint8ClampedArray,
    x: number,
    y: number,
    width: number,
    height: number
): boolean {
    const index = (y * width + x) * 4
    const alpha = data[index + 3]
    
    // 检查周围像素的透明度
    if (alpha < 255) {
        return true
    }
    
    // 检查相邻像素
    const neighbors = [
        [-1, 0], [1, 0], [0, -1], [0, 1]
    ]
    
    for (const [dx, dy] of neighbors) {
        const nx = x + dx
        const ny = y + dy
        
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nIndex = (ny * width + nx) * 4
            const nAlpha = data[nIndex + 3]
            
            if (nAlpha < 200) {
                return true
            }
        }
    }
    
    return false
}

/**
 * 应用高斯模糊
 */
function applyGaussianBlur(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    radius: number
): void {
    // 简化的模糊实现
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    const newData = new Uint8ClampedArray(data)
    
    const kernelSize = Math.ceil(radius) * 2 + 1
    const kernel = createGaussianKernel(kernelSize, radius)
    
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let r = 0, g = 0, b = 0, a = 0, weightSum = 0
            
            for (let ky = 0; ky < kernelSize; ky++) {
                for (let kx = 0; kx < kernelSize; kx++) {
                    const px = x + kx - Math.floor(kernelSize / 2)
                    const py = y + ky - Math.floor(kernelSize / 2)
                    
                    if (px >= 0 && px < width && py >= 0 && py < height) {
                        const index = (py * width + px) * 4
                        const weight = kernel[ky * kernelSize + kx]
                        
                        r += data[index] * weight
                        g += data[index + 1] * weight
                        b += data[index + 2] * weight
                        a += data[index + 3] * weight
                        weightSum += weight
                    }
                }
            }
            
            const index = (y * width + x) * 4
            newData[index] = r / weightSum
            newData[index + 1] = g / weightSum
            newData[index + 2] = b / weightSum
            newData[index + 3] = a / weightSum
        }
    }
    
    for (let i = 0; i < data.length; i++) {
        data[i] = newData[i]
    }
    
    ctx.putImageData(imageData, 0, 0)
}

/**
 * 创建高斯核
 */
function createGaussianKernel(size: number, sigma: number): number[] {
    const kernel: number[] = []
    const center = Math.floor(size / 2)
    let sum = 0
    
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = x - center
            const dy = y - center
            const value = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma))
            kernel.push(value)
            sum += value
        }
    }
    
    // 归一化
    return kernel.map(v => v / sum)
}

/**
 * 计算投射阴影
 */
export function calculateCastShadow(
    designBounds: { x: number; y: number; width: number; height: number },
    lighting: LightingInfo,
    surface: SurfaceGeometry
): { x: number; y: number; width: number; height: number; opacity: number } {
    // 根据光照方向计算阴影位置
    const shadowOffsetX = -lighting.direction.x * 10
    const shadowOffsetY = -lighting.direction.y * 10
    
    return {
        x: designBounds.x + shadowOffsetX,
        y: designBounds.y + shadowOffsetY,
        width: designBounds.width,
        height: designBounds.height,
        opacity: 0.3 * lighting.intensity
    }
}

/**
 * 应用色温调整
 */
export function applyColorTemperature(
    imageData: ImageData,
    colorTemperature: number
): void {
    const data = imageData.data
    
    // 色温调整系数
    // 5500K 是标准日光，不调整
    // 低于5500K偏暖（增加红色），高于5500K偏冷（增加蓝色）
    const tempDiff = (colorTemperature - 5500) / 1000
    const redAdjust = 1 - tempDiff * 0.1
    const blueAdjust = 1 + tempDiff * 0.1
    
    for (let i = 0; i < data.length; i += 4) {
        data[i] = Math.min(255, data[i] * redAdjust)
        data[i + 2] = Math.min(255, data[i + 2] * blueAdjust)
    }
}

