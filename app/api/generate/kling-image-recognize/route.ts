import { NextRequest, NextResponse } from 'next/server'
import { KlingImageAPI } from '@/lib/api/kling'

const klingAPI = new KlingImageAPI(
    process.env.KLING_ACCESS_KEY || '',
    process.env.KLING_SECRET_KEY || ''
)

/**
 * 可灵图像识别 API
 * 识别图片中的主体、人脸、服装等元素
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { referenceImages } = body

        console.log('[Kling Image Recognize] Starting recognition...')

        // 验证必需参数
        if (!referenceImages || referenceImages.length === 0) {
            return NextResponse.json(
                { error: '图像识别需要提供一张待识别的图片' },
                { status: 400 }
            )
        }

        // 只使用第一张图片
        const image = referenceImages[0]

        console.log('[Kling Image Recognize] Recognizing image...')

        // 调用识别 API（同步返回，无需轮询）
        const recognizeResponse = await klingAPI.recognizeImage({
            image: image
        })

        if (recognizeResponse.code !== 0) {
            throw new Error(`Recognition failed: ${recognizeResponse.message}`)
        }

        console.log('[Kling Image Recognize] Recognition succeeded!')

        const results = recognizeResponse.data.task_result?.images || []

        // 整理识别结果
        const recognitionResults = {
            object_seg: results.find(r => r.type === 'object_seg'),
            head_seg: results.find(r => r.type === 'head_seg'),
            face_seg: results.find(r => r.type === 'face_seg'),
            cloth_seg: results.find(r => r.type === 'cloth_seg')
        }

        // 返回识别结果
        return NextResponse.json({
            success: true,
            results: recognitionResults,
            images: results.map(r => ({
                type: r.type,
                isContain: r.is_contain,
                url: r.url,
                description: getTypeDescription(r.type)
            })),
            imageUrl: results[0]?.url, // 主图片（兼容性）
            model: 'kling-image-recognize',
            provider: 'kling',
            type: 'image-recognize'
        })

    } catch (error: any) {
        console.error('[Kling Image Recognize] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Image recognition failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

/**
 * 获取识别类型的中文描述
 */
function getTypeDescription(type: string): string {
    const descriptions: Record<string, string> = {
        'object_seg': '主体识别',
        'head_seg': '含头发的人物面部识别',
        'face_seg': '不含头发的人物面部识别',
        'cloth_seg': '服装识别'
    }
    return descriptions[type] || type
}

