import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * 获取所有对话列表
 * 返回每个 project 的最新消息作为对话预览
 */
export async function GET(request: NextRequest) {
    try {
        // 获取所有 projects，按更新时间倒序
        const projects = await prisma.project.findMany({
            orderBy: { updatedAt: 'desc' },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' }
                }
            }
        })

        // 格式化返回数据
        const conversations = projects
            .filter(project => project.messages.length > 0) // 只显示有消息的对话
            .map(project => {
                // 找到第一条用户消息作为标题
                const firstUserMessage = project.messages.find(msg => msg.role === 'user')
                const lastMessage = project.messages[project.messages.length - 1]
                
                // 生成对话标题：使用第一条用户消息
                let title = '新对话'
                if (firstUserMessage && firstUserMessage.content) {
                    const preview = firstUserMessage.content.substring(0, 30)
                    title = preview.length < firstUserMessage.content.length ? `${preview}...` : preview
                } else if (project.title) {
                    title = project.title
                }

                return {
                    id: project.id,
                    title,
                    lastMessage: lastMessage?.content || '',
                    timestamp: project.updatedAt,
                    messageCount: project.messages.length
                }
            })

        return NextResponse.json(conversations)
    } catch (error: any) {
        console.error('[API /api/chat/conversations] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch conversations' },
            { status: 500 }
        )
    }
}

