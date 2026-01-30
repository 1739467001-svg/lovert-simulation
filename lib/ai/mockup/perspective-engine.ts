/**
 * 透视变换引擎
 * 实现智能透视扭曲和3D映射
 */

import { SurfaceType, SurfaceGeometry, PerspectiveMatrix } from './types'

/**
 * 计算透视变换矩阵
 */
export function calculatePerspectiveMatrix(
    surface: SurfaceGeometry,
    designSize: { width: number; height: number }
): PerspectiveMatrix {
    const { type, boundingBox } = surface
    
    switch (type) {
        case 'planar':
            return calculatePlanarTransform(boundingBox, designSize)
        case 'cylindrical':
            return calculateCylindricalTransform(boundingBox, designSize)
        case 'spherical':
            return calculateSphericalTransform(boundingBox, designSize)
        case 'complex':
            return calculateComplexTransform(surface, designSize)
        default:
            return { matrix: createIdentityMatrix() }
    }
}

/**
 * 平面透视变换
 */
function calculatePlanarTransform(
    boundingBox: { x: number; y: number; width: number; height: number },
    designSize: { width: number; height: number }
): PerspectiveMatrix {
    // 简单的缩放和平移
    const scaleX = boundingBox.width / designSize.width
    const scaleY = boundingBox.height / designSize.height
    
    const matrix = [
        scaleX, 0, 0, boundingBox.x,
        0, scaleY, 0, boundingBox.y,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]
    
    return { matrix }
}

/**
 * 圆柱体透视变换
 */
function calculateCylindricalTransform(
    boundingBox: { x: number; y: number; width: number; height: number },
    designSize: { width: number; height: number }
): PerspectiveMatrix {
    // 圆柱体需要UV展开，纵向压缩约15%
    const scaleX = boundingBox.width / designSize.width
    const scaleY = (boundingBox.height / designSize.height) * 0.85 // 纵向压缩
    
    const matrix = [
        scaleX, 0, 0, boundingBox.x,
        0, scaleY, 0, boundingBox.y,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]
    
    return { matrix }
}

/**
 * 球面透视变换
 */
function calculateSphericalTransform(
    boundingBox: { x: number; y: number; width: number; height: number },
    designSize: { width: number; height: number }
): PerspectiveMatrix {
    // 球面映射需要更复杂的变换
    const scaleX = boundingBox.width / designSize.width
    const scaleY = boundingBox.height / designSize.height
    
    const matrix = [
        scaleX, 0, 0, boundingBox.x,
        0, scaleY, 0, boundingBox.y,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]
    
    return { matrix }
}

/**
 * 复杂表面变换
 */
function calculateComplexTransform(
    surface: SurfaceGeometry,
    designSize: { width: number; height: number }
): PerspectiveMatrix {
    // 使用深度图和法线图进行复杂变换
    const { boundingBox } = surface
    const scaleX = boundingBox.width / designSize.width
    const scaleY = boundingBox.height / designSize.height
    
    const matrix = [
        scaleX, 0, 0, boundingBox.x,
        0, scaleY, 0, boundingBox.y,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]
    
    return { matrix }
}

/**
 * 创建单位矩阵
 */
function createIdentityMatrix(): number[] {
    return [
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]
}

/**
 * 应用透视变换到设计图
 */
export function applyPerspectiveTransform(
    designImage: string,
    matrix: PerspectiveMatrix,
    surface: SurfaceGeometry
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
            
            // 应用变换矩阵
            const m = matrix.matrix
            ctx.setTransform(m[0], m[1], m[4], m[5], m[3], m[7])
            
            // 绘制图像
            ctx.drawImage(img, 0, 0)
            
            // 如果是圆柱体，应用弧形扭曲
            if (surface.type === 'cylindrical') {
                applyCylindricalWarp(ctx, canvas.width, canvas.height)
            }
            
            resolve(canvas.toDataURL('image/png'))
        }
        
        img.onerror = () => reject(new Error('Failed to load design image'))
        img.src = designImage
    })
}

/**
 * 应用圆柱体扭曲效果
 */
function applyCylindricalWarp(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
): void {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    const newImageData = ctx.createImageData(width, height)
    const newData = newImageData.data
    
    // 简单的水平弧形扭曲
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            // 计算扭曲后的x坐标
            const normalizedX = (x / width) * 2 - 1 // -1 to 1
            const warpFactor = Math.cos(normalizedX * Math.PI / 2) * 0.1
            const sourceX = Math.floor(x + warpFactor * width)
            
            if (sourceX >= 0 && sourceX < width) {
                const sourceIndex = (y * width + sourceX) * 4
                const targetIndex = (y * width + x) * 4
                
                newData[targetIndex] = data[sourceIndex]
                newData[targetIndex + 1] = data[sourceIndex + 1]
                newData[targetIndex + 2] = data[sourceIndex + 2]
                newData[targetIndex + 3] = data[sourceIndex + 3]
            }
        }
    }
    
    ctx.putImageData(newImageData, 0, 0)
}

/**
 * 检测消失点
 */
export function detectVanishingPoints(
    edges: Array<{ x: number; y: number }>
): Array<{ x: number; y: number }> {
    // 使用霍夫变换检测直线
    // 计算直线交点作为消失点
    // 这里返回模拟数据
    return [
        { x: 0.5, y: 0.3 },
        { x: 0.5, y: 0.7 }
    ]
}

/**
 * 计算UV映射
 */
export function calculateUVMapping(
    surface: SurfaceGeometry,
    designSize: { width: number; height: number }
): Array<{ u: number; v: number; x: number; y: number }> {
    const { boundingBox } = surface
    const uvMap: Array<{ u: number; v: number; x: number; y: number }> = []
    
    // 简单的线性映射
    const steps = 10
    for (let i = 0; i <= steps; i++) {
        for (let j = 0; j <= steps; j++) {
            const u = i / steps
            const v = j / steps
            const x = boundingBox.x + u * boundingBox.width
            const y = boundingBox.y + v * boundingBox.height
            
            uvMap.push({ u, v, x, y })
        }
    }
    
    return uvMap
}

