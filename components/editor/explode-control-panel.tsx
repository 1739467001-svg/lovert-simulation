"use client"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Check, X } from "lucide-react"

export function ExplodeControlPanel() {
    const { confirmExplode, cancelExplode } = useCanvasStore()

    return (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white rounded-xl shadow-lg border border-gray-100 p-2 z-50 animate-in slide-in-from-top-4 fade-in duration-200">
            <span className="text-sm font-medium text-gray-700 px-3">
                编辑 AI 生成图层
            </span>
            <div className="h-4 w-px bg-gray-200" />
            <button
                onClick={cancelExplode}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-lg transition-colors"
            >
                <X className="w-4 h-4" />
                取消
            </button>
            <button
                onClick={confirmExplode}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-white bg-black hover:bg-gray-800 rounded-lg shadow-sm transition-colors"
            >
                <Check className="w-4 h-4" />
                完成
            </button>
        </div>
    )
}
