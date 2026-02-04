"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState, useEffect } from "react"
import { Loader2, Zap, X, ChevronDown } from "lucide-react"

interface UpscaleDialogProps {
    isOpen: boolean
    onClose: () => void
    layerId: string | null
}

export function UpscaleDialog({ isOpen, onClose, layerId }: UpscaleDialogProps) {
    const { upscaleLayer, layers, zoom, stagePos } = useCanvasStore()
    const [isProcessing, setIsProcessing] = useState(false)
    const [selectedScale, setSelectedScale] = useState<string>("2k")
    const [showScaleMenu, setShowScaleMenu] = useState(false)

    const selectedLayer = layers.find(l => l.id === layerId)

    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        if (isOpen) window.addEventListener('keydown', handleEsc)
        return () => window.removeEventListener('keydown', handleEsc)
    }, [isOpen, onClose])

    if (!isOpen || !selectedLayer) return null

    const handleUpscale = async (scale: 2 | 4) => {
        if (!layerId) return
        setIsProcessing(true)
        try {
            await upscaleLayer(layerId, scale)
            onClose()
        } catch (error) {
            console.error('Upscale failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    // Calculate position
    const x = selectedLayer.x * zoom + stagePos.x
    const y = selectedLayer.y * zoom + stagePos.y
    const width = (selectedLayer.width || 0) * (selectedLayer.scaleX || 1) * zoom

    return (
        <div
            className="absolute z-[1000] flex flex-col items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-none"
            style={{
                left: x + width / 2,
                top: y - 96, // Perfectly synced with ContextToolbar y offset
                transform: 'translateX(-50%)'
            }}
        >
            {/* Header Bar */}
            <div className="flex items-center gap-3 px-3 py-1.5 bg-white/90 backdrop-blur-md rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.08)] border border-gray-100/50 pointer-events-auto">
                <span className="text-[11px] font-medium text-gray-500">选择放大倍数</span>
                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-gray-100 rounded text-[9px] font-bold text-gray-400">
                    Esc
                </div>
                <button
                    onClick={onClose}
                    className="text-[11px] font-medium text-gray-500 hover:text-gray-900 transition-colors"
                >
                    退出
                </button>
            </div>

            {/* Main Toolbar */}
            <div className="flex items-center gap-1.5 p-1.5 bg-white rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-gray-100/50 pointer-events-auto">
                {/* HD Upscale Label */}
                <div className="flex items-center gap-2 px-2.5 py-1.5 bg-gray-50/80 rounded-xl border border-gray-100/50">
                    <div className="w-[18px] h-[18px] flex items-center justify-center bg-white border border-gray-200 rounded-[4px] shadow-sm">
                        <span className="text-[8px] font-black text-gray-700 leading-none">HD</span>
                    </div>
                    <span className="text-[12px] font-bold text-gray-800 whitespace-nowrap">高清放大</span>
                </div>

                {/* Scale Selector */}
                <div className="relative">
                    <button
                        onClick={() => setShowScaleMenu(!showScaleMenu)}
                        className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-gray-50 rounded-xl transition-all duration-200 min-w-[72px] border border-transparent hover:border-gray-100"
                    >
                        <span className="text-[13px] font-semibold text-gray-800">{selectedScale}</span>
                        <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-300 ${showScaleMenu ? 'rotate-180' : ''}`} />
                    </button>

                    {showScaleMenu && (
                        <div className="absolute top-full left-0 mt-2 w-24 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-[1001] animate-in fade-in zoom-in-95 duration-150">
                            {['2x', '4x', '720p', '1080p', '2k', '4k'].map((scale) => (
                                <button
                                    key={scale}
                                    className="w-full px-4 py-2 text-left text-[12px] hover:bg-gray-50 text-gray-600 hover:text-gray-900 transition-colors"
                                    onClick={() => {
                                        setSelectedScale(scale)
                                        setShowScaleMenu(false)
                                        if (scale === '2x' || scale === '2k') handleUpscale(2)
                                        if (scale === '4x' || scale === '4k') handleUpscale(4)
                                    }}
                                >
                                    {scale}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="w-px h-6 bg-gray-100 mx-1" />

                {/* Dimensions */}
                <div className="flex items-center gap-4 px-3">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-gray-200 select-none">W</span>
                        <span className="text-[13px] font-bold text-gray-700 tracking-tight">
                            {Math.round((selectedLayer.width || 0) * (selectedLayer.scaleX || 1))}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-gray-200 select-none">H</span>
                        <span className="text-[13px] font-bold text-gray-700 tracking-tight">
                            {Math.round((selectedLayer.height || 0) * (selectedLayer.scaleY || 1))}
                        </span>
                    </div>
                </div>

                {/* Fast Mode Indicator */}
                <div className="flex items-center gap-1.5 px-3 py-2 bg-[#2D3139] text-white rounded-[14px] shadow-lg shadow-gray-200/50 ml-1">
                    <Zap className="w-3.5 h-3.5 text-blue-400 fill-blue-400" />
                    <span className="text-[13px] font-black tracking-tighter">60</span>
                </div>
            </div>

            {isProcessing && (
                <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-lg border border-gray-100">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                    <span className="text-[11px] font-medium text-gray-600">正在高清放大...</span>
                </div>
            )}
        </div>
    )
}
