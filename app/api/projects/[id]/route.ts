import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const project = await prisma.project.findUnique({
            where: { id }
        })

        if (!project) {
            return NextResponse.json({ error: 'Project not found' }, { status: 404 })
        }

        return NextResponse.json(project)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch project' }, { status: 500 })
    }
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const body = await request.json()
        const { content, title, thumbnail } = body

        // 1. Standard update for known fields
        const project = await prisma.project.update({
            where: { id },
            data: {
                content: content ? JSON.stringify(content) : undefined,
                title: title || undefined
            }
        })

        // 2. Raw SQL update for thumbnail (since it's not in the generated Prisma Client)
        if (thumbnail !== undefined) {
            await prisma.$executeRawUnsafe(
                'UPDATE Project SET thumbnail = ? WHERE id = ?',
                thumbnail,
                id
            )
                // Manually inject thumbnail into response if needed, 
                // though frontend might not strictly need it immediately in the response
                ; (project as any).thumbnail = thumbnail
        }

        return NextResponse.json(project)
    } catch (error) {
        console.error("Update failed:", error)
        return NextResponse.json({ error: 'Failed to update project' }, { status: 500 })
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        await prisma.project.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Delete failed:", error)
        return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 })
    }
}
