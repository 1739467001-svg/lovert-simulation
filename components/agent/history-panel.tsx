"use client"

import { X, Search, Loader2 } from 'lucide-react'
import { useAgentStore } from '@/lib/store/agent-store'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface ConversationItem {
    id: string
    title: string
    lastMessage: string
    timestamp: string
    messageCount: number
}

interface HistoryPanelProps {
    currentProjectId: string
    onSelectConversation?: (projectId: string) => void
}

export function HistoryPanel({ currentProjectId, onSelectConversation }: HistoryPanelProps) {
    const { showHistory, toggleHistory } = useAgentStore()
    const [conversations, setConversations] = useState<ConversationItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const router = useRouter()

    // 加载对话列表
    useEffect(() => {
        if (showHistory) {
            loadConversations()
        }
    }, [showHistory])

    const loadConversations = async () => {
        setIsLoading(true)
        try {
            const response = await fetch('/api/chat/conversations')
            if (response.ok) {
                const data = await response.json()
                setConversations(data)
            }
        } catch (error) {
            console.error('Failed to load conversations:', error)
        } finally {
            setIsLoading(false)
        }
    }

    // 格式化时间
    const formatTimestamp = (timestamp: string) => {
        const date = new Date(timestamp)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffMins = Math.floor(diffMs / 60000)
        const diffHours = Math.floor(diffMs / 3600000)
        const diffDays = Math.floor(diffMs / 86400000)

        if (diffMins < 60) {
            return `${diffMins}分钟前`
        } else if (diffHours < 24) {
            return `${diffHours}小时前`
        } else if (diffDays === 1) {
            return '昨天'
        } else if (diffDays < 7) {
            return `${diffDays}天前`
        } else {
            return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
        }
    }

    // 过滤对话
    const filteredConversations = conversations.filter(conv =>
        conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // 选择对话
    const handleSelectConversation = (projectId: string) => {
        if (onSelectConversation) {
            onSelectConversation(projectId)
        } else {
            // 如果没有提供回调，则导航到该对话
            router.push(`/canvas/${projectId}`)
        }
        toggleHistory()
    }

    if (!showHistory) return null

    return (
        <>
            <div
                className="fixed inset-0 z-40"
                onClick={toggleHistory}
            />
            <div className="absolute top-12 right-4 w-[320px] bg-white rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 z-50 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <h3 className="font-semibold text-sm text-gray-900">历史对话</h3>
                    <button
                        onClick={toggleHistory}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Search */}
                <div className="px-4 py-3 border-b border-gray-100">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="搜索对话内容"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-[#F5F5F5] border-none rounded-lg text-sm placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#147DFF]"
                        />
                    </div>
                </div>

                {/* List */}
                <div className="max-h-[400px] overflow-y-auto">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                        </div>
                    ) : filteredConversations.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-gray-400">
                            {searchQuery ? '未找到匹配的对话' : '暂无历史对话'}
                        </div>
                    ) : (
                        filteredConversations.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => handleSelectConversation(item.id)}
                                className={`w-full px-4 py-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 last:border-0 ${
                                    item.id === currentProjectId ? 'bg-blue-50' : ''
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2 mb-1">
                                    <p className="text-sm text-gray-900 font-medium line-clamp-1 flex-1">
                                        {item.title}
                                    </p>
                                    <span className="text-[10px] text-gray-400 shrink-0">
                                        {formatTimestamp(item.timestamp)}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 line-clamp-1">
                                    {item.lastMessage || '暂无消息'}
                                </p>
                                {item.id === currentProjectId && (
                                    <div className="mt-1">
                                        <span className="inline-block px-2 py-0.5 bg-blue-100 text-blue-600 text-[10px] font-medium rounded">
                                            当前对话
                                        </span>
                                    </div>
                                )}
                            </button>
                        ))
                    )}
                </div>
            </div>
        </>
    )
}
