import { NextRequest, NextResponse } from 'next/server'
import { taskCancelManager } from '@/lib/task-cancel-manager'

/**
 * 停止生成任务 API
 * POST /api/chat/stop
 * 
 * Body: { projectId: string }
 */
export async function POST(request: NextRequest) {
    try {
        const { projectId } = await request.json()

        if (!projectId) {
            return NextResponse.json(
                { success: false, error: 'projectId is required' },
                { status: 400 }
            )
        }

        console.log(`[Stop API] Received stop request for project: ${projectId}`)

        const wasCancelled = taskCancelManager.cancelTask(projectId)

        console.log(`[Stop API] Task cancelled: ${wasCancelled ? 'yes (was active)' : 'marked for cancellation'}`)

        return NextResponse.json({
            success: true,
            projectId,
            wasCancelled,
            message: wasCancelled
                ? '生成任务已停止'
                : '任务已标记为取消（可能已完成或未开始）'
        })
    } catch (error: any) {
        console.error('[Stop API] Error:', error)
        return NextResponse.json(
            { success: false, error: error.message || 'Failed to stop generation' },
            { status: 500 }
        )
    }
}

/**
 * 获取活跃任务列表（调试用）
 */
export async function GET() {
    const activeTasks = taskCancelManager.getActiveTasks()
    return NextResponse.json({
        activeTasks,
        count: activeTasks.length
    })
}
