/**
 * Lovart.ai Mockup 功能类型定义
 * 基于物理渲染引擎的智能贴图系统
 */

// 表面类型
export type SurfaceType = 'planar' | 'cylindrical' | 'spherical' | 'complex'

// 材质类型
export type MaterialType = 'paper' | 'ceramic' | 'glass' | 'plastic' | 'metal' | 'fabric' | 'wood' | 'leather'

// 材质属性
export interface MaterialProperties {
    type: MaterialType
    roughness: number // 0-1, 粗糙度
    metalness: number // 0-1, 金属度
    reflectivity: number // 0-1, 反射率
    transparency: number // 0-1, 透明度
    subsurfaceScattering: number // 0-1, 次表面散射
}

// 光照信息
export interface LightingInfo {
    direction: { x: number; y: number; z: number } // 主光源方向
    intensity: number // 光照强度
    colorTemperature: number // 色温 (K)
    ambientOcclusion: boolean // 是否启用环境光遮蔽
}

// 表面几何信息
export interface SurfaceGeometry {
    type: SurfaceType
    boundingBox: { x: number; y: number; width: number; height: number }
    depthMap?: string // Base64 深度图
    normalMap?: string // Base64 法线图
    pointCloud?: Array<{ x: number; y: number; z: number }> // 3D点云
}

// 透视变换矩阵
export interface PerspectiveMatrix {
    matrix: number[] // 4x4 变换矩阵
    vanishingPoints?: Array<{ x: number; y: number }> // 消失点
}

// Mockup 配置
export interface MockupConfig {
    designImage: string // 设计图片 URL 或 Base64
    targetImage: string // 目标产品图片 URL 或 Base64
    position: { x: number; y: number } // 相对位置 (0-1)
    size: { width: number; height: number } // 相对尺寸 (0-1)
    autoDetect: boolean // 是否自动检测表面
    material?: MaterialProperties // 材质属性（可选，自动检测）
    lighting?: LightingInfo // 光照信息（可选，自动检测）
    quality: 'draft' | 'standard' | 'high' | '4k' // 输出质量
    customPrompt?: string // 自定义提示词
}

// Mockup 结果
export interface MockupResult {
    imageUrl: string // 生成的图片 URL
    metadata: {
        surfaceType: SurfaceType
        material: MaterialProperties
        lighting: LightingInfo
        processingTime: number // 处理时间（毫秒）
        confidence: number // 置信度 0-1
    }
}

// 批量 Mockup 配置
export interface BatchMockupConfig {
    designs: string[] // 多个设计图片
    scenes: string[] // 多个场景图片
    baseConfig: Omit<MockupConfig, 'designImage' | 'targetImage'>
}

// 智能表面检测结果
export interface SurfaceDetectionResult {
    surfaces: Array<{
        id: string
        type: SurfaceType
        boundingBox: { x: number; y: number; width: number; height: number }
        confidence: number
        material: MaterialProperties
        geometry: SurfaceGeometry
    }>
    recommendedSurface?: string // 推荐的贴图表面 ID
}

// MCoT 推理步骤
export interface MCoTStep {
    step: 'parse' | 'analyze' | 'simulate' | 'evaluate' | 'optimize'
    description: string
    data?: any
    timestamp: number
}

// Mockup 处理状态
export type MockupStatus = 'idle' | 'detecting' | 'analyzing' | 'rendering' | 'optimizing' | 'complete' | 'error'

// Mockup 会话
export interface MockupSession {
    id: string
    status: MockupStatus
    config: MockupConfig
    result?: MockupResult
    steps: MCoTStep[]
    error?: string
    createdAt: number
    updatedAt: number
}

