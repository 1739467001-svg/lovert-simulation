"use client"

import { Minus, Plus } from "lucide-react"
import { useCanvasStore } from "@/lib/store/canvas-store"

export function ZoomControls() {
    const { zoom, setZoom, selectedIds, layers, updateLayer } = useCanvasStore()

    const selectedLayer = selectedIds.length === 1 ? layers.find(l => l.id === selectedIds[0]) : null

    // Display logic: 
    // If single layer selected and it's scalable (not text), show its scale %.
    // If text selected, show nothing distinct or canvas zoom? Let's show canvas zoom to avoid confusion with font size.
    // Or just show canvas zoom generally, but user wants to feel "image is zooming".
    // If I show scaleX * 100 for global zoom, it might be weird.
    // Let's stick to: "Canvas Zoom" mostly, but if user scales image, they see it grow.
    // Wait, user complained "zoom button click -> nothing happened".
    // I will show Image Scale if Image Selected.
    const displayPercentage = (selectedLayer && selectedLayer.type !== 'text')
        ? Math.round((selectedLayer.scaleX || 1) * 100)
        : Math.round(zoom * 100)

    const handleZoomIn = (e: React.MouseEvent) => {
        e.stopPropagation()
        if (selectedIds.length > 0) {
            // Zoom selected layers
            selectedIds.forEach(id => {
                const layer = layers.find(l => l.id === id)
                if (!layer) return

                if (layer.type === 'text') {
                    // For text, we increase font size to keep specific metrics, or could use scale.
                    // Let's stick to font size for text to prevent distortion.
                    updateLayer(id, { fontSize: (layer.fontSize || 20) * 1.1 })
                } else {
                    // For others, we update scale
                    updateLayer(id, {
                        scaleX: (layer.scaleX || 1) + 0.1,
                        scaleY: (layer.scaleY || 1) + 0.1
                    })
                }
            })
        } else {
            // Zoom canvas
            setZoom(Math.min(zoom + 0.1, 5))
        }
    }

    const handleZoomOut = (e: React.MouseEvent) => {
        e.stopPropagation()
        if (selectedIds.length > 0) {
            // Zoom selected layers
            selectedIds.forEach(id => {
                const layer = layers.find(l => l.id === id)
                if (!layer) return

                if (layer.type === 'text') {
                    updateLayer(id, { fontSize: Math.max(8, (layer.fontSize || 20) * 0.9) })
                } else {
                    const newScale = Math.max(0.1, (layer.scaleX || 1) - 0.1)
                    updateLayer(id, {
                        scaleX: newScale,
                        scaleY: newScale
                    })
                }
            })
        } else {
            // Zoom canvas
            setZoom(Math.max(zoom - 0.1, 0.1))
        }
    }

    return (
        <div
            className="flex items-center bg-white rounded-full shadow-[0_4px_16px_rgba(15,23,42,0.12)] h-9 px-4 gap-4"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
        >
            <button
                onClick={handleZoomOut}
                className="h-7 w-7 flex items-center justify-center rounded-full text-[#111827]"
            >
                <Minus className="w-[16px] h-[16px]" strokeWidth={2.3} />
            </button>

            <span className="text-[15px] font-semibold w-[56px] text-center select-none text-[#111827]">
                {displayPercentage}%
            </span>

            <button
                onClick={handleZoomIn}
                className="h-7 w-7 flex items-center justify-center rounded-full text-[#111827]"
            >
                <Plus className="w-[16px] h-[16px]" strokeWidth={2.3} />
            </button>
        </div>
    )
}
