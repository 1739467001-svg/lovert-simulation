import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { title, content } = body

        const project = await prisma.project.create({
            data: {
                title: title || 'Untitled Project',
                content: content ? JSON.stringify(content) : '{}'
            }
        })

        return NextResponse.json(project)
    } catch (error) {
        console.error('Failed to create project:', error)
        return NextResponse.json({ error: 'Failed to create project' }, { status: 500 })
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const limitParam = searchParams.get('limit')
        const limit = limitParam ? parseInt(limitParam) : undefined

        const projects = await prisma.project.findMany({
            take: limit,
            orderBy: { updatedAt: 'desc' },
            include: {
                generatedFiles: {
                    where: {
                        fileType: 'image'
                    },
                    orderBy: {
                        createdAt: 'desc'
                    },
                    take: 4 // 最多返回4张图片用于预览
                }
            }
        })
        return NextResponse.json(projects)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 })
    }
}
