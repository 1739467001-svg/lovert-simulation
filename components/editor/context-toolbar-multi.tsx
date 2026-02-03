"use client"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Group, Layers, LayoutGrid } from "lucide-react"

export function ContextToolbar() {
    const { selectedIds, groupLayers, mergeLayers, autoLayout } = useCanvasStore()

    // 只在选中多个图层时显示
    if (selectedIds.length < 2) return null

    return (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white rounded-xl shadow-lg border border-gray-100 p-1 z-50 animate-in slide-in-from-top-4 fade-in duration-200">
            <button
                onClick={() => autoLayout(selectedIds)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                title="自动布局"
            >
                <LayoutGrid className="w-4 h-4" />
                自动布局
            </button>
            <div className="h-4 w-px bg-gray-200" />
            <button
                onClick={() => groupLayers(selectedIds)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                title="创建编组"
            >
                <Group className="w-4 h-4" />
                创建编组
            </button>
            <div className="h-4 w-px bg-gray-200" />
            <button
                onClick={() => mergeLayers(selectedIds)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                title="合并图层"
            >
                <Layers className="w-4 h-4" />
                合并图层
            </button>
        </div>
    )
}
