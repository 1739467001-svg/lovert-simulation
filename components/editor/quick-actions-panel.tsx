"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import {
    Copy,
    Trash2,
    Layers,
    RotateCw,
    FlipHorizontal,
    FlipVertical,
    Lock,
    Eye,
    Grid,
    AlignLeft,
    AlignCenter,
    AlignRight
} from "lucide-react"

export function QuickActionsPanel({
    x,
    y,
    width,
    height
}: {
    x: number,
    y: number,
    width: number,
    height: number
}) {
    const { selectedIds, duplicateLayer, removeLayer, toggleLock, toggleVisibility } = useCanvasStore()
    const selectedId = selectedIds[0]

    if (selectedIds.length === 0) return null

    return (
        <div
            className="absolute bg-white rounded-2xl shadow-[0_12px_40px_rgb(0,0,0,0.15)] border border-gray-100 overflow-hidden z-40 w-56 animate-in fade-in zoom-in-95 duration-200"
            style={{ top: y + 20, left: x }}
        >
            <div className="bg-white px-3 py-2 flex items-center justify-between border-b border-gray-50">
                <span className="text-[10px] font-medium text-gray-400 capitalize">
                    {selectedId?.slice(0, 8)}... {Math.round(width)} × {Math.round(height)}
                </span>
            </div>

            <div className="p-2.5 grid grid-cols-4 gap-2">
                <ActionIcon icon={Copy} label="Duplicate" onClick={() => duplicateLayer(selectedId)} />
                <ActionIcon icon={Trash2} label="Delete" onClick={() => removeLayer(selectedId)} />
                <ActionIcon icon={Layers} label="Layers" onClick={() => { }} />
                <ActionIcon icon={RotateCw} label="Rotate" onClick={() => { }} />

                <ActionIcon icon={FlipHorizontal} label="Flip H" onClick={() => { }} />
                <ActionIcon icon={FlipVertical} label="Flip V" onClick={() => { }} />
                <ActionIcon icon={Lock} label="Lock" onClick={() => toggleLock(selectedId)} />
                <ActionIcon icon={Eye} label="Visibility" onClick={() => toggleVisibility(selectedId)} />

                <ActionIcon icon={Grid} label="Grid" onClick={() => { }} />
                <ActionIcon icon={AlignLeft} label="Align Left" onClick={() => { }} />
                <ActionIcon icon={AlignCenter} label="Align Center" onClick={() => { }} />
                <ActionIcon icon={AlignRight} label="Align Right" onClick={() => { }} />
            </div>

            <div className="bg-gray-50/50 border-t border-gray-100 px-2 py-1.5 flex justify-center">
                <button className="text-[10px] text-gray-500 font-semibold px-2.5 py-1 bg-white rounded-lg shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors">
                    快捷编辑 Tab
                </button>
            </div>
        </div>
    )
}

function ActionIcon({ icon: Icon, label, onClick }: { icon: any, label: string, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#F0F7FF] text-[#147DFF] hover:bg-[#E0F0FF] transition-colors"
            title={label}
        >
            <Icon className="w-5 h-5" />
        </button>
    )
}
