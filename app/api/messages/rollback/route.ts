import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * DELETE /api/messages/rollback
 * Delete all messages after a given timestamp for a project
 * Used for message retry functionality
 */
export async function DELETE(request: NextRequest) {
    try {
        const { projectId, afterTimestamp } = await request.json()

        if (!projectId) {
            return NextResponse.json({ error: 'projectId is required' }, { status: 400 })
        }

        if (!afterTimestamp) {
            return NextResponse.json({ error: 'afterTimestamp is required' }, { status: 400 })
        }

        // Parse the timestamp
        const afterDate = new Date(afterTimestamp)

        // Delete messages created after the given timestamp
        const deleteResult = await prisma.message.deleteMany({
            where: {
                projectId,
                createdAt: {
                    gt: afterDate
                }
            }
        })

        // Also delete the message at the exact timestamp (the retried message itself will be resent)
        await prisma.message.deleteMany({
            where: {
                projectId,
                createdAt: afterDate
            }
        })

        console.log(`[Messages Rollback] Deleted ${deleteResult.count} messages after ${afterTimestamp} for project ${projectId}`)

        return NextResponse.json({
            success: true,
            deletedCount: deleteResult.count
        })
    } catch (error: any) {
        console.error('[Messages Rollback] Error:', error)
        return NextResponse.json({ error: error.message || 'Failed to rollback messages' }, { status: 500 })
    }
}
