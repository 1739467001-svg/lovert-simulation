/**
 * Mockup API 路由
 * 处理智能贴图请求
 */

import { NextRequest, NextResponse } from 'next/server'
import { detectMockupSurfaces } from '@/lib/ai/mockup'
import { getMaterialPreset } from '@/lib/ai/mockup/surface-detector'

export const runtime = 'nodejs'
export const maxDuration = 60

/**
 * POST /api/mockup
 * 生成 Mockup
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const { action, ...params } = body
        
        switch (action) {
            case 'generate':
                return await handleGenerate(params)
            case 'batch':
                return await handleBatch(params)
            case 'detect':
                return await handleDetect(params)
            case 'preview':
                return await handlePreview(params)
            default:
                return NextResponse.json(
                    { success: false, error: 'Invalid action' },
                    { status: 400 }
                )
        }
    } catch (error) {
        console.error('Mockup API error:', error)
        return NextResponse.json(
            { 
                success: false, 
                error: error instanceof Error ? error.message : 'Unknown error' 
            },
            { status: 500 }
        )
    }
}

/**
 * 处理单个 Mockup 生成
 * 注意：实际的图像合成在客户端完成
 */
async function handleGenerate(params: any) {
    // 服务端只做参数验证和配置生成
    // 实际的图像处理在客户端完成
    
    const config = {
        designImage: params.designImage,
        targetImage: params.targetImage,
        position: params.position || { x: 0.3, y: 0.3 },
        size: params.size || { width: 0.4, height: 0.4 },
        autoDetect: params.autoDetect !== false,
        material: params.material || getMaterialPreset('paper'),
        quality: params.quality || 'standard',
        customPrompt: params.customPrompt
    }
    
    // 返回配置，让客户端处理
    return NextResponse.json({
        success: true,
        config,
        message: 'Configuration generated. Please process on client side.'
    })
}

/**
 * 处理批量 Mockup 生成
 */
async function handleBatch(params: any) {
    const configs = []
    
    for (const design of params.designs || []) {
        for (const scene of params.scenes || []) {
            configs.push({
                designImage: design,
                targetImage: scene,
                position: params.position || { x: 0.3, y: 0.3 },
                size: params.size || { width: 0.4, height: 0.4 },
                autoDetect: params.autoDetect !== false,
                quality: params.quality || 'standard'
            })
        }
    }
    
    return NextResponse.json({
        success: true,
        configs,
        message: 'Batch configurations generated. Please process on client side.'
    })
}

/**
 * 处理表面检测
 */
async function handleDetect(params: any) {
    const { imageUrl } = params
    
    if (!imageUrl) {
        return NextResponse.json(
            { success: false, error: 'Missing imageUrl' },
            { status: 400 }
        )
    }
    
    try {
        const detection = await detectMockupSurfaces(imageUrl)
        
        return NextResponse.json({
            success: true,
            surfaces: detection.surfaces,
            recommendedSurface: detection.recommendedSurface
        })
    } catch (error) {
        console.error('Surface detection error:', error)
        // 返回默认配置
        return NextResponse.json({
            success: true,
            surfaces: [{
                id: 'default',
                type: 'planar',
                boundingBox: { x: 0.2, y: 0.2, width: 0.6, height: 0.6 },
                confidence: 0.8,
                material: getMaterialPreset('paper'),
                geometry: {
                    type: 'planar',
                    boundingBox: { x: 0.2, y: 0.2, width: 0.6, height: 0.6 }
                }
            }],
            recommendedSurface: 'default'
        })
    }
}

/**
 * 处理快速预览
 */
async function handlePreview(params: any) {
    const { designImage, targetImage, position, size } = params
    
    if (!designImage || !targetImage) {
        return NextResponse.json(
            { success: false, error: 'Missing required parameters' },
            { status: 400 }
        )
    }
    
    // 返回配置，让客户端处理预览
    return NextResponse.json({
        success: true,
        config: {
            designImage,
            targetImage,
            position: position || { x: 0.3, y: 0.3 },
            size: size || { width: 0.4, height: 0.4 }
        },
        message: 'Preview configuration generated. Please process on client side.'
    })
}

/**
 * GET /api/mockup
 * 获取 Mockup 配置信息
 */
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action')
    
    if (action === 'materials') {
        // 返回材质预设列表
        return NextResponse.json({
            success: true,
            materials: [
                { id: 'paper', name: '纸张', roughness: 0.6, metalness: 0.0 },
                { id: 'ceramic', name: '陶瓷', roughness: 0.2, metalness: 0.0 },
                { id: 'glass', name: '玻璃', roughness: 0.05, metalness: 0.0 },
                { id: 'plastic', name: '塑料', roughness: 0.3, metalness: 0.0 },
                { id: 'metal', name: '金属', roughness: 0.2, metalness: 1.0 },
                { id: 'fabric', name: '织物', roughness: 0.8, metalness: 0.0 },
                { id: 'wood', name: '木材', roughness: 0.7, metalness: 0.0 },
                { id: 'leather', name: '皮革', roughness: 0.5, metalness: 0.0 }
            ]
        })
    }
    
    if (action === 'qualities') {
        // 返回质量预设列表
        return NextResponse.json({
            success: true,
            qualities: [
                { id: 'draft', name: '草稿', resolution: '512px' },
                { id: 'standard', name: '标准', resolution: '1024px' },
                { id: 'high', name: '高清', resolution: '2048px' },
                { id: '4k', name: '4K', resolution: '3840px' }
            ]
        })
    }
    
    return NextResponse.json({
        success: true,
        version: '1.0.0',
        features: [
            'AI 智能表面检测',
            '物理渲染引擎',
            '材质识别与匹配',
            '光影自动融合',
            'MCoT 推理系统',
            '批量处理',
            '4K 输出'
        ]
    })
}

