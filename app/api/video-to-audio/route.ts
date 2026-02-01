import { NextRequest, NextResponse } from 'next/server'
import { createVideoToAudioTask, waitForVideoToAudioTask } from '@/lib/api/kling-audio'

/**
 * POST /api/video-to-audio
 * 为视频生成音效和配乐
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const {
            videoId,
            videoUrl,
            soundEffectPrompt,
            bgmPrompt,
            asmrMode = false,
            waitForCompletion = true
        } = body

        console.log('[API /video-to-audio] Request:', {
            hasVideoId: !!videoId,
            hasVideoUrl: !!videoUrl,
            hasSoundEffect: !!soundEffectPrompt,
            hasBgm: !!bgmPrompt,
            asmrMode,
            waitForCompletion
        })

        // 创建任务
        const task = await createVideoToAudioTask({
            videoId,
            videoUrl,
            soundEffectPrompt,
            bgmPrompt,
            asmrMode
        })

        console.log('[API /video-to-audio] Task created:', task.taskId)

        // 如果需要等待完成
        if (waitForCompletion) {
            try {
                const result = await waitForVideoToAudioTask(task.taskId)
                
                console.log('[API /video-to-audio] Task completed:', {
                    videoUrl: result.videoUrl,
                    audioUrlMp3: result.audioUrlMp3,
                    duration: result.duration
                })

                return NextResponse.json({
                    success: true,
                    taskId: task.taskId,
                    videoUrl: result.videoUrl,
                    audioUrlMp3: result.audioUrlMp3,
                    audioUrlWav: result.audioUrlWav,
                    duration: result.duration
                })
            } catch (error: any) {
                console.error('[API /video-to-audio] Task failed:', error)
                return NextResponse.json(
                    {
                        success: false,
                        error: error.message || 'Video-to-audio task failed',
                        taskId: task.taskId
                    },
                    { status: 500 }
                )
            }
        }

        // 不等待完成，直接返回任务ID
        return NextResponse.json({
            success: true,
            taskId: task.taskId,
            status: task.taskStatus
        })

    } catch (error: any) {
        console.error('[API /video-to-audio] Error:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to create video-to-audio task'
            },
            { status: 500 }
        )
    }
}

/**
 * GET /api/video-to-audio?taskId=xxx
 * 查询视频生音效任务状态
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const taskId = searchParams.get('taskId')

        if (!taskId) {
            return NextResponse.json(
                { success: false, error: 'taskId is required' },
                { status: 400 }
            )
        }

        const { queryVideoToAudioTask } = await import('@/lib/api/kling-audio')
        const result = await queryVideoToAudioTask(taskId)

        return NextResponse.json({
            success: true,
            taskId: result.taskId,
            status: result.taskStatus,
            statusMessage: result.taskStatusMsg,
            result: result.taskResult,
            createdAt: result.createdAt,
            updatedAt: result.updatedAt
        })

    } catch (error: any) {
        console.error('[API /video-to-audio] Query error:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to query task'
            },
            { status: 500 }
        )
    }
}

