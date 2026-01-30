"use client"

import { X, Search } from 'lucide-react'
import { useAgentStore } from '@/lib/store/agent-store'

interface HistoryItem {
    id: string
    title: string
    timestamp: string
}

const MOCK_HISTORY: HistoryItem[] = [
    { id: '1', title: '让我看到对话内容', timestamp: '2小时前' },
    { id: '2', title: 'Wine List', timestamp: '昨天' },
    { id: '3', title: 'Coffee Shop Branding', timestamp: '2天前' },
    { id: '4', title: 'Story Board', timestamp: '3天前' }
]

export function HistoryPanel() {
    const { showHistory, toggleHistory } = useAgentStore()

    if (!showHistory) return null

    return (
        <>
            <div
                className="fixed inset-0 z-40"
                onClick={toggleHistory}
            />
            <div className="absolute top-12 right-4 w-[280px] bg-white rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 z-50 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <h3 className="font-semibold text-sm text-gray-900">历史对话</h3>
                    <button
                        onClick={toggleHistory}
                        className="text-gray-400 hover:text-gray-600"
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
                            placeholder="搜索人物或者场景"
                            className="w-full pl-9 pr-3 py-2 bg-[#F5F5F5] border-none rounded-lg text-sm placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#147DFF]"
                        />
                    </div>
                </div>

                {/* Tabs */}
                <div className="px-4 py-2 border-b border-gray-100">
                    <button className="px-3 py-1.5 bg-gray-100 text-gray-900 text-xs font-medium rounded">
                        新对话
                    </button>
                </div>

                {/* List */}
                <div className="max-h-[300px] overflow-y-auto">
                    {MOCK_HISTORY.map((item) => (
                        <button
                            key={item.id}
                            className="w-full px-4 py-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 last:border-0"
                        >
                            <p className="text-sm text-gray-900 mb-1">{item.title}</p>
                            <p className="text-xs text-gray-400">{item.timestamp}</p>
                        </button>
                    ))}
                </div>
            </div>
        </>
    )
}
