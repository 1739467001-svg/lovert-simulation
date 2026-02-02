import { NextRequest, NextResponse } from 'next/server'
import { KlingImageAPI } from '@/lib/api/kling'

const klingAPI = new KlingImageAPI(
    process.env.KLING_ACCESS_KEY || '',
    process.env.KLING_SECRET_KEY || ''
)

/**
 * 可灵 AI Multi-Shot（智能补全主体图）API
 * 从一张正面图生成多角度视图
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { referenceImages } = body

        console.log('[Kling AI Multi-Shot] Starting generation...')

        // 验证必需参数
        if (!referenceImages || referenceImages.length === 0) {
            return NextResponse.json(
                { error: '智能补全主体图需要提供一张正面参考图' },
                { status: 400 }
            )
        }

        // 只使用第一张图片作为正面参考图
        const frontalImage = referenceImages[0]

        console.log('[Kling AI Multi-Shot] Creating task...')

        // 创建任务
        const createResponse = await klingAPI.createAIMultiShot({
            element_frontal_image: frontalImage
        })

        if (createResponse.code !== 0) {
            throw new Error(`Task creation failed: ${createResponse.message}`)
        }

        const taskId = createResponse.data.task_id
        console.log(`[Kling AI Multi-Shot] Task created: ${taskId}`)

        // 轮询任务状态
        let attempts = 0
        const maxAttempts = 60 // 最多等待5分钟（每5秒一次）
        
        while (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 5000)) // 等待5秒
            attempts++

            console.log(`[Kling AI Multi-Shot] Polling attempt ${attempts}/${maxAttempts}...`)

            const statusResponse = await klingAPI.getTaskStatus(taskId)

            if (statusResponse.code !== 0) {
                throw new Error(`Status check failed: ${statusResponse.message}`)
            }

            const status = statusResponse.data.task_status

            if (status === 'succeed') {
                console.log('[Kling AI Multi-Shot] Generation succeeded!')
                
                const images = statusResponse.data.task_result?.images || []
                
                if (images.length === 0) {
                    throw new Error('No images in result')
                }

                // 返回所有生成的多角度图片
                return NextResponse.json({
                    success: true,
                    images: images.map(img => ({
                        index: img.index,
                        url: img.url
                    })),
                    imageUrl: images[0]?.url, // 主图片（兼容性）
                    taskId: taskId,
                    model: 'kling-ai-multi-shot',
                    provider: 'kling',
                    type: 'ai-multi-shot'
                })
            } else if (status === 'failed') {
                const errorMsg = statusResponse.data.task_status_msg || 'Unknown error'
                throw new Error(`Generation failed: ${errorMsg}`)
            }

            // 继续等待（submitted 或 processing 状态）
            console.log(`[Kling AI Multi-Shot] Status: ${status}, waiting...`)
        }

        // 超时
        throw new Error('Generation timeout after 5 minutes')

    } catch (error: any) {
        console.error('[Kling AI Multi-Shot] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'AI Multi-Shot generation failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

