import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * 获取项目的所有生成文件
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const projectId = searchParams.get('projectId')
        const fileType = searchParams.get('fileType') // 可选：过滤文件类型

        if (!projectId) {
            return NextResponse.json({ error: 'Project ID is required' }, { status: 400 })
        }

        // 构建查询条件
        const where: any = { projectId }
        if (fileType) {
            where.fileType = fileType
        }

        const files = await prisma.generatedFile.findMany({
            where,
            orderBy: { createdAt: 'desc' }
        })

        // 格式化返回数据
        const formattedFiles = files.map(file => ({
            id: file.id,
            fileType: file.fileType,
            fileUrl: file.fileUrl,
            fileName: file.fileName,
            fileSize: file.fileSize,
            width: file.width,
            height: file.height,
            duration: file.duration,
            thumbnail: file.thumbnail,
            prompt: file.prompt,
            model: file.model,
            agent: file.agent,
            metadata: file.metadata ? JSON.parse(file.metadata) : null,
            createdAt: file.createdAt
        }))

        return NextResponse.json(formattedFiles)
    } catch (error: any) {
        console.error('[API /api/files] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch files' },
            { status: 500 }
        )
    }
}

/**
 * 删除生成的文件
 */
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const fileId = searchParams.get('fileId')

        if (!fileId) {
            return NextResponse.json({ error: 'File ID is required' }, { status: 400 })
        }

        await prisma.generatedFile.delete({
            where: { id: fileId }
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('[API /api/files] Delete error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to delete file' },
            { status: 500 }
        )
    }
}

