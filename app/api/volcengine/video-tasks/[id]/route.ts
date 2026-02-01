import { NextRequest, NextResponse } from 'next/server'
import { VolcengineProvider } from '@/lib/models/volcengine'

const volcengineProvider = new VolcengineProvider()

/**
 * 查询单个豆包视频生成任务
 * GET /api/volcengine/video-tasks/[id]
 */
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const taskId = params.id

        console.log(`[API /volcengine/video-tasks/${taskId}] Querying video task...`)

        if (!taskId) {
            return NextResponse.json(
                { error: 'Task ID is required' },
                { status: 400 }
            )
        }

        // 调用 Volcengine API 查询任务状态
        const baseUrl = process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'
        const apiKey = process.env.ARK_API_KEY

        if (!apiKey) {
            throw new Error('ARK_API_KEY not configured')
        }

        const response = await fetch(`${baseUrl}/contents/generations/tasks/${taskId}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            }
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Volcengine API error: ${errorText}`)
        }

        const result = await response.json()

        console.log(`[API /volcengine/video-tasks/${taskId}] Status: ${result.status}`)

        return NextResponse.json({
            success: true,
            task: {
                id: result.id,
                model: result.model,
                status: result.status,
                videoUrl: result.content?.video_url,
                lastFrameUrl: result.content?.last_frame_url,
                error: result.error,
                createdAt: result.created_at,
                updatedAt: result.updated_at,
                seed: result.seed,
                resolution: result.resolution,
                ratio: result.ratio,
                duration: result.duration,
                frames: result.frames,
                fps: result.framespersecond,
                generateAudio: result.generate_audio,
                draft: result.draft,
                draftTaskId: result.draft_task_id,
                serviceTier: result.service_tier,
                executionExpiresAfter: result.execution_expires_after,
                usage: result.usage
            }
        })

    } catch (error: any) {
        console.error(`[API /volcengine/video-tasks] Error:`, error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to query video task',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

/**
 * 删除或取消豆包视频/3D生成任务
 * DELETE /api/volcengine/video-tasks/[id]
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const taskId = params.id

        console.log(`[API /volcengine/video-tasks/${taskId}] Deleting task...`)

        if (!taskId) {
            return NextResponse.json(
                { error: 'Task ID is required' },
                { status: 400 }
            )
        }

        // 调用 Volcengine Provider 删除任务
        const result = await volcengineProvider.deleteTask(taskId)

        console.log(`[API /volcengine/video-tasks/${taskId}] Task deleted successfully`)

        return NextResponse.json({
            success: true,
            message: 'Task deleted successfully'
        })

    } catch (error: any) {
        console.error(`[API /volcengine/video-tasks] Delete error:`, error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to delete task',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

