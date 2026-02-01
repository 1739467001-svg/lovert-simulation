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

        if (!projectId) {
            return NextResponse.json({ error: 'Project ID is required' }, { status: 400 })
        }

        if (!prisma.message) {
            console.error('[API /api/chat/history] Message model is MISSING in prisma client. Available:', Object.keys(prisma))
            return NextResponse.json({ error: 'Database client out of sync. Please restart the dev server to pick up schema changes.' }, { status: 500 })
        }

        const messages = await prisma.message.findMany({
            where: { projectId },
            orderBy: { createdAt: 'asc' }
        })

        return NextResponse.json(messages)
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
