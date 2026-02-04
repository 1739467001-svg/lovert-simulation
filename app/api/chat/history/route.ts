import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * Fetch chat history for a project
 */
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ projectId?: string }> }
) {
    try {
        // In Next.js 15, params is a Promise
        // const { projectId: routeProjectId } = await context.params;

        const { searchParams } = new URL(request.url)
        const projectId = searchParams.get('projectId')
        const sessionId = searchParams.get('sessionId')

        if (!projectId) {
            return NextResponse.json({ error: 'Project ID is required' }, { status: 400 })
        }

        if (!prisma.message) {
            console.error('[API /api/chat/history] Message model is MISSING in prisma client. Available:', Object.keys(prisma))
            return NextResponse.json({ error: 'Database client out of sync. Please restart the dev server to pick up schema changes.' }, { status: 500 })
        }

        // Fetch messages for project (limit to recent 100 to avoid heavy load, then filter)
        // If sessionId is provided, we MUST filter. If not provided, we show all (backward compatibility) or none?
        // User wants isolation, so if sessionId is used, strict filtering.
        const messages = await prisma.message.findMany({
            where: { projectId },
            orderBy: { createdAt: 'asc' },
            take: 100 // Safe limit
        })

        // Filter by sessionId if provided
        let filteredMessages = messages
        if (sessionId) {
            filteredMessages = messages.filter(msg => {
                try {
                    const meta = JSON.parse(msg.metadata || '{}')
                    return meta.sessionId === sessionId
                } catch (e) {
                    return false
                }
            })
        }

        return NextResponse.json(filteredMessages)
    } catch (error: any) {
        console.error('[API /api/chat/history] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch history' },
            { status: 500 }
        )
    }
}

/**
 * Clear chat history for a project
 */
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const projectId = searchParams.get('projectId')

        if (!projectId) {
            return NextResponse.json({ error: 'Project ID is required' }, { status: 400 })
        }

        if (!prisma.message) {
            console.error('[API /api/chat/history] Message model is MISSING in prisma client. Available:', Object.keys(prisma))
            return NextResponse.json({ error: 'Database client out of sync. Please restart the dev server to pick up schema changes.' }, { status: 500 })
        }

        // 删除该项目的所有消息
        await prisma.message.deleteMany({
            where: { projectId }
        })

        console.log(`[API /api/chat/history] Cleared all messages for project: ${projectId}`)

        return NextResponse.json({ success: true, message: 'Chat history cleared' })
    } catch (error: any) {
        console.error('[API /api/chat/history] Error clearing history:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to clear history' },
            { status: 500 }
        )
    }
}
