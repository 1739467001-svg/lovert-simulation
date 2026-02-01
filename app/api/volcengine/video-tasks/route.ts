import { NextRequest, NextResponse } from 'next/server'
import { VolcengineProvider } from '@/lib/models/volcengine'

const volcengineProvider = new VolcengineProvider()

/**
 * 查询豆包视频生成任务列表
 * GET /api/volcengine/video-tasks
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        
        // 解析查询参数
        const pageNum = searchParams.get('page_num') ? parseInt(searchParams.get('page_num')!) : undefined
        const pageSize = searchParams.get('page_size') ? parseInt(searchParams.get('page_size')!) : undefined
        const status = searchParams.get('status') as 'queued' | 'running' | 'cancelled' | 'succeeded' | 'failed' | undefined
        const taskIdsParam = searchParams.getAll('task_ids')
        const model = searchParams.get('model') || undefined
        const serviceTier = searchParams.get('service_tier') as 'default' | 'flex' | undefined

        console.log('[API /volcengine/video-tasks] Querying video tasks...')
        console.log('[API /volcengine/video-tasks] Params:', {
            pageNum,
            pageSize,
            status,
            taskIds: taskIdsParam,
            model,
            serviceTier
        })

        // 调用 Volcengine API
        const result = await volcengineProvider.listVideoTasks({
            pageNum,
            pageSize,
            status,
            taskIds: taskIdsParam.length > 0 ? taskIdsParam : undefined,
            model,
            serviceTier
        })

        console.log(`[API /volcengine/video-tasks] Found ${result.total} tasks`)

        return NextResponse.json({
            success: true,
            total: result.total,
            items: result.items.map(item => ({
                id: item.id,
                model: item.model,
                status: item.status,
                videoUrl: item.content?.video_url,
                lastFrameUrl: item.content?.last_frame_url,
                error: item.error,
                createdAt: item.created_at,
                updatedAt: item.updated_at,
                seed: item.seed,
                resolution: item.resolution,
                ratio: item.ratio,
                duration: item.duration,
                frames: item.frames,
                fps: item.framespersecond,
                generateAudio: item.generate_audio,
                draft: item.draft,
                draftTaskId: item.draft_task_id,
                serviceTier: item.service_tier,
                executionExpiresAfter: item.execution_expires_after,
                usage: item.usage
            }))
        })

    } catch (error: any) {
        console.error('[API /volcengine/video-tasks] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to query video tasks',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

