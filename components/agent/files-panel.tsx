"use client"

import { X, FolderOpen } from 'lucide-react'
import { useAgentStore } from '@/lib/store/agent-store'

export function FilesPanel() {
    const { showFiles, toggleFiles } = useAgentStore()

    if (!showFiles) return null

    return (
        <>
            <div
                className="fixed inset-0 z-40"
                onClick={toggleFiles}
            />
            <div className="absolute top-12 right-4 w-[280px] bg-white rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 z-50 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <h3 className="font-semibold text-sm text-gray-900">已生成文件</h3>
                    <button
                        onClick={toggleFiles}
                        className="text-gray-400 hover:text-gray-600"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Empty State */}
                <div className="flex flex-col items-center justify-center py-16 px-4">
                    <FolderOpen className="w-12 h-12 text-gray-300 mb-3" />
                    <p className="text-sm text-gray-400">暂无文件</p>
                </div>
            </div>
        </>
    )
}
