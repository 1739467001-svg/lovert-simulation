/**
 * Mockup 工具函数和常量
 * 提供图像分析、AI 处理等公共功能
 */

// ==================== 类型定义 ====================

export interface DetectionElement {
    id: string
    type: 'area' | 'surface' | 'object'
    name: string
    boundingBox: { x: number; y: number; width: number; height: number }
    confidence: number
}

export interface RegionFeatures {
    avgBrightness: number
    stdDev: number
    isValidSurface: boolean
    confidence: number
}

// ==================== 常量定义 ====================

/**
 * 图像分析常量
 */
export const IMAGE_ANALYSIS_CONSTANTS = {
    GRID_SIZE: 3,
    MIN_BRIGHTNESS: 0.1,
    MAX_BRIGHTNESS: 0.9,
    MIN_STD_DEV: 0.05,
    BRIGHTNESS_WEIGHTS: { R: 0.299, G: 0.587, B: 0.114 },
    RESIZE_WIDTH: 800,
    RESIZE_HEIGHT: 800
} as const

/**
 * 混合模式常量
 */
export const BLEND_CONSTANTS = {
    MULTIPLY_ALPHA: 0.85,
    OVERLAY_ALPHA: 0.3,
    SCREEN_ALPHA: 0.2,
    DARKEN_ALPHA: 0.15,
    DARK_THRESHOLD: 0.3,
    BRIGHT_THRESHOLD: 0.7,
    JPEG_QUALITY: 0.8
} as const

/**
 * 置信度计算常量
 */
export const CONFIDENCE_CONSTANTS = {
    BASE_CONFIDENCE: 0.5,
    BRIGHTNESS_BONUS: 0.2,
    CONTRAST_BONUS: 0.2,
    MAX_CONFIDENCE: 0.95,
    BRIGHTNESS_RANGE: { MIN: 0.2, MAX: 0.8 },
    MIN_CONTRAST: 0.1
} as const

// ==================== 工具函数 ====================

/**
 * 计算像素亮度（感知亮度公式）
 */
export function calculateBrightness(r: number, g: number, b: number): number {
    const { R, G, B } = IMAGE_ANALYSIS_CONSTANTS.BRIGHTNESS_WEIGHTS
    return (R * r + G * g + B * b) / 255
}

/**
 * 分析像素数据，计算亮度、对比度等特征
 * 优化：一次遍历完成所有计算
 */
export function analyzePixelData(data: number[]): RegionFeatures {
    if (data.length === 0) {
        return { 
            avgBrightness: 0, 
            stdDev: 0, 
            isValidSurface: false, 
            confidence: 0 
        }
    }
    
    // 第一次遍历：计算亮度值
    const brightnessValues: number[] = []
    let totalBrightness = 0
    
    for (let i = 0; i < data.length; i += 3) {
        const brightness = calculateBrightness(data[i], data[i + 1], data[i + 2])
        brightnessValues.push(brightness)
        totalBrightness += brightness
    }
    
    const avgBrightness = totalBrightness / brightnessValues.length
    
    // 第二次遍历：计算标准差
    let variance = 0
    for (const brightness of brightnessValues) {
        variance += Math.pow(brightness - avgBrightness, 2)
    }
    const stdDev = Math.sqrt(variance / brightnessValues.length)
    
    // 判断有效性
    const { MIN_BRIGHTNESS, MAX_BRIGHTNESS, MIN_STD_DEV } = IMAGE_ANALYSIS_CONSTANTS
    const isValidSurface = 
        avgBrightness > MIN_BRIGHTNESS && 
        avgBrightness < MAX_BRIGHTNESS && 
        stdDev > MIN_STD_DEV
    
    // 计算置信度
    const confidence = calculateConfidence(avgBrightness, stdDev)
    
    return { avgBrightness, stdDev, isValidSurface, confidence }
}

/**
 * 计算置信度
 */
export function calculateConfidence(avgBrightness: number, stdDev: number): number {
    const { 
        BASE_CONFIDENCE, 
        BRIGHTNESS_BONUS, 
        CONTRAST_BONUS, 
        MAX_CONFIDENCE,
        BRIGHTNESS_RANGE,
        MIN_CONTRAST
    } = CONFIDENCE_CONSTANTS
    
    let confidence = BASE_CONFIDENCE
    
    // 亮度在合理范围内加分
    if (avgBrightness > BRIGHTNESS_RANGE.MIN && avgBrightness < BRIGHTNESS_RANGE.MAX) {
        confidence += BRIGHTNESS_BONUS
    }
    
    // 对比度足够加分
    if (stdDev > MIN_CONTRAST) {
        confidence += CONTRAST_BONUS
    }
    
    return Math.min(confidence, MAX_CONFIDENCE)
}

/**
 * 轮询 Replicate API 预测结果
 */
export async function pollReplicatePrediction(
    predictionId: string,
    apiToken: string,
    maxAttempts: number = 60,
    intervalMs: number = 500
): Promise<any> {
    let attempts = 0
    
    while (attempts < maxAttempts) {
        const response = await fetch(
            `https://api.replicate.com/v1/predictions/${predictionId}`,
            {
                headers: {
                    'Authorization': `Token ${apiToken}`
                }
            }
        )
        
        if (!response.ok) {
            throw new Error(`Failed to poll prediction: ${response.statusText}`)
        }
        
        const result = await response.json()
        
        if (result.status === 'succeeded') {
            return result
        }
        
        if (result.status === 'failed') {
            throw new Error(`Prediction failed: ${result.error || 'Unknown error'}`)
        }
        
        await new Promise(resolve => setTimeout(resolve, intervalMs))
        attempts++
    }
    
    throw new Error(`Prediction timeout after ${maxAttempts} attempts`)
}

/**
 * 生成缓存键
 */
export function generateCacheKey(...parts: (string | number)[]): string {
    return parts.join('-')
}

/**
 * 获取区域名称（3x3 网格）
 */
export function getRegionName(row: number, col: number, gridSize: number = 3): string {
    if (gridSize === 3) {
        const names = [
            ['左上', '上部', '右上'],
            ['左侧', '中心', '右侧'],
            ['左下', '下部', '右下']
        ]
        return names[row]?.[col] || `区域 ${row}-${col}`
    }
    return `区域 ${row}-${col}`
}

/**
 * 提取图像区域数据
 */
export function extractRegion(
    data: Buffer,
    width: number,
    height: number,
    startX: number,
    startY: number,
    regionWidth: number,
    regionHeight: number
): number[] {
    const regionData: number[] = []
    const channels = 3 // RGB
    
    for (let y = startY; y < startY + regionHeight && y < height; y++) {
        for (let x = startX; x < startX + regionWidth && x < width; x++) {
            const idx = (y * width + x) * channels
            regionData.push(data[idx], data[idx + 1], data[idx + 2])
        }
    }
    
    return regionData
}

/**
 * 验证图像 URL
 */
export function isValidImageUrl(url: string): boolean {
    if (!url) return false
    
    // Data URL
    if (url.startsWith('data:image/')) return true
    
    // HTTP URL
    if (url.startsWith('http://') || url.startsWith('https://')) {
        try {
            new URL(url)
            return true
        } catch {
            return false
        }
    }
    
    return false
}

/**
 * 格式化检测时间
 */
export function formatDetectionTime(ms: number): string {
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(2)}s`
}

