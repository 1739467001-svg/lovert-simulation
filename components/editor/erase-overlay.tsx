"use client"

import { useEffect, useRef, useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Eraser, RotateCcw, PenTool, Image as ImageIcon } from "lucide-react"

const BRUSH_MIN = 8
const BRUSH_MAX = 90

export function EraseOverlay() {
    const {
        layers,
        selectedIds,
        stagePos,
        zoom,
        isErasing,
        setIsErasing,
        eraseArea
    } = useCanvasStore()

    const strokeCanvasRef = useRef<HTMLCanvasElement>(null)

    const [isDrawing, setIsDrawing] = useState(false)
    const [brushSize, setBrushSize] = useState(28)
    const [isProcessing, setIsProcessing] = useState(false)
    const [hasStroke, setHasStroke] = useState(false)
    const [cursorPos, setCursorPos] = useState<{ x: number, y: number } | null>(null)
    const [isSubtracting, setIsSubtracting] = useState(false)
    const lastPos = useRef<{ x: number, y: number } | null>(null)

    const selectedLayer = layers.find(l => selectedIds.includes(l.id))

    useEffect(() => {
        if (!isErasing || !selectedLayer || !strokeCanvasRef.current) return

        const width = selectedLayer.width || 0
        const height = selectedLayer.height || 0

        const canvas = strokeCanvasRef.current
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        if (ctx) {
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
        }

        setIsDrawing(false)
        setHasStroke(false)
        setCursorPos(null)
        setIsSubtracting(false)
        lastPos.current = null
    }, [isErasing, selectedLayer?.id])

    useEffect(() => {
        if (!isErasing) return

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsErasing(false)
            if (e.key === 'Alt') setIsSubtracting(true)
        }
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Alt') setIsSubtracting(false)
        }

        window.addEventListener('keydown', handleKeyDown)
        window.addEventListener('keyup', handleKeyUp)
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            window.removeEventListener('keyup', handleKeyUp)
        }
    }, [isErasing, setIsErasing])

    if (!isErasing || !selectedLayer || selectedLayer.type !== 'image') return null

    const screenX = (selectedLayer.x * zoom) + stagePos.x
    const screenY = (selectedLayer.y * zoom) + stagePos.y
    const screenWidth = (selectedLayer.width || 0) * zoom
    const screenHeight = (selectedLayer.height || 0) * zoom

    const displayWidth = Math.round((selectedLayer.width || 0) * (selectedLayer.scaleX || 1))
    const displayHeight = Math.round((selectedLayer.height || 0) * (selectedLayer.scaleY || 1))

    let layerName = (selectedLayer as any)?.name || ''
    if (!layerName && selectedLayer?.src) {
        try {
            const url = new URL(selectedLayer.src)
            const pathParts = url.pathname.split('/')
            layerName = pathParts[pathParts.length - 1] || selectedLayer.type
        } catch {
            layerName = selectedLayer.type || 'Image'
        }
    }
    if (!layerName) layerName = selectedLayer.type || 'Layer'

    const getCanvasPos = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = strokeCanvasRef.current
        if (!canvas) return { x: 0, y: 0 }

        const rect = canvas.getBoundingClientRect()
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

        const scaleX = canvas.width / rect.width
        const scaleY = canvas.height / rect.height

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        }
    }

    const updateCursor = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = strokeCanvasRef.current
        if (!canvas) return
        const rect = canvas.getBoundingClientRect()
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
        setCursorPos({ x: clientX - rect.left, y: clientY - rect.top })
    }

    const draw = (pos: { x: number, y: number }) => {
        const ctx = strokeCanvasRef.current?.getContext('2d')
        if (!ctx || !lastPos.current) return

        ctx.lineWidth = brushSize
        if (isSubtracting) {
            ctx.globalCompositeOperation = 'destination-out'
            ctx.strokeStyle = 'rgba(0, 0, 0, 1)'
        } else {
            ctx.globalCompositeOperation = 'source-over'
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
        }

        ctx.beginPath()
        ctx.moveTo(lastPos.current.x, lastPos.current.y)
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
        setHasStroke(true)
    }

    const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault()
        setIsDrawing(true)
        updateCursor(e)
        const pos = getCanvasPos(e)
        lastPos.current = pos
        draw(pos)
    }

    const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
        updateCursor(e)
        if (!isDrawing) return
        const pos = getCanvasPos(e)
        draw(pos)
        lastPos.current = pos
    }

    const handleEnd = () => {
        setIsDrawing(false)
        lastPos.current = null
    }

    const handleClear = () => {
        const ctx = strokeCanvasRef.current?.getContext('2d')
        if (ctx && strokeCanvasRef.current) {
            ctx.clearRect(0, 0, strokeCanvasRef.current.width, strokeCanvasRef.current.height)
            setHasStroke(false)
        }
    }

    const handleApply = async () => {
        if (!strokeCanvasRef.current || !hasStroke) return

        setIsProcessing(true)
        try {
            const width = selectedLayer.width || 0
            const height = selectedLayer.height || 0
            const maskCanvas = document.createElement('canvas')
            maskCanvas.width = width
            maskCanvas.height = height
            const mCtx = maskCanvas.getContext('2d')

            if (mCtx) {
                // 1. Standard approach: Fill Black (Keep), Draw White (Erase)
                // This ensures specific pixel values without relying on complex composite operations
                mCtx.globalCompositeOperation = 'source-over'

                // Fill background with solid black
                mCtx.fillStyle = '#000000'
                mCtx.fillRect(0, 0, width, height)

                // Draw strokes (which are white) on top
                mCtx.drawImage(strokeCanvasRef.current, 0, 0)
            }

            const maskData = maskCanvas.toDataURL('image/png')
            await eraseArea(selectedLayer.id, maskData)
            setIsErasing(false)
        } catch (error) {
            console.error('Erase apply failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    const sliderValue = (brushSize - BRUSH_MIN) / (BRUSH_MAX - BRUSH_MIN)
    const displayBrushSize = brushSize * zoom

    return (
        <>
            {/* Transparent blocker */}
            <div
                className="fixed inset-0 z-[1000] bg-transparent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => e.preventDefault()}
            />

            {/* Top Instruction Pill */}
            <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[1002] flex items-center gap-2 px-4 py-1.5 bg-white text-gray-900 rounded-[16px] shadow-[0_4px_12px_rgba(0,0,0,0.06)] border border-[#E8EBEF]">
                <span className="text-[13px] font-medium text-[#3A3F45]">在图片上绘制选区，</span>
                <span className="px-2 py-1 bg-[#F7F8FA] rounded-[6px] border border-[#E1E5EA] shadow-[0_1px_0_rgba(0,0,0,0.03)] text-[10px] font-medium text-[#7D848E] font-mono leading-none">Option</span>
                <span className="text-[13px] font-medium text-[#3A3F45]">擦除，</span>
                <span className="px-2 py-1 bg-[#F7F8FA] rounded-[6px] border border-[#E1E5EA] shadow-[0_1px_0_rgba(0,0,0,0.03)] text-[10px] font-medium text-[#7D848E] font-mono leading-none">Esc</span>
                <span className="text-[13px] font-medium text-[#3A3F45]">退出</span>
            </div>

            {/* Floating Toolbar */}
            <div
                className="fixed z-[1001] pointer-events-none"
                style={{
                    left: screenX + screenWidth / 2,
                    top: screenY - 82,
                    transform: 'translateX(-50%)'
                }}
            >
                <div className="flex items-center gap-2 p-1.5 bg-white rounded-[16px] shadow-[0_8px_20px_rgba(0,0,0,0.1)] border border-[#E3E6EB] pointer-events-auto">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-[12px]">
                        <Eraser className="w-[16px] h-[16px] text-[#3A3F45]" strokeWidth={2} />
                        <span className="text-[13px] font-medium text-[#3A3F45]">擦除</span>
                    </div>

                    <div className="w-px h-6 bg-[#ECEFF3]" />

                    <button
                        onClick={() => setIsSubtracting(v => !v)}
                        className={`w-9 h-9 flex items-center justify-center rounded-[10px] border transition-colors ${isSubtracting
                            ? 'bg-[#EAF1FF] border-[#BFD6FF] text-[#3A3F45]'
                            : 'bg-[#F4F5F7] border-[#E1E5EA] text-[#4B5158]'
                            }`}
                        aria-pressed={isSubtracting}
                        title="Option"
                    >
                        <PenTool className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </button>

                    <div className="px-1">
                        <div className="relative w-[160px] h-6 flex items-center">
                            <div className="w-full h-[4px] rounded-full bg-[#E7E9ED]" />
                            <div
                                className="absolute left-0 h-[4px] rounded-full bg-[#9CBFFF]"
                                style={{ width: `${sliderValue * 100}%` }}
                            />
                            <div
                                className="absolute top-1/2 h-[14px] w-[14px] rounded-full bg-white border-2 border-[#9CBFFF] shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                                style={{ left: `${sliderValue * 100}%`, transform: 'translate(-50%, -50%)' }}
                            />
                            <input
                                type="range"
                                min={BRUSH_MIN}
                                max={BRUSH_MAX}
                                value={brushSize}
                                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                        </div>
                    </div>

                    <button
                        onClick={handleClear}
                        className="w-9 h-9 flex items-center justify-center rounded-[10px] border border-transparent text-[#B0B6BE] hover:text-[#4B5158] hover:bg-[#F5F6F8] transition-colors"
                        title="清除"
                    >
                        <RotateCcw className="w-[18px] h-[18px]" strokeWidth={2} />
                    </button>

                    <button
                        onClick={handleApply}
                        disabled={isProcessing || !hasStroke}
                        className={`px-4 py-2 rounded-[12px] text-[13px] font-medium transition-colors ${isProcessing || !hasStroke
                            ? 'bg-[#C5CAD1] text-white/90'
                            : 'bg-[#2F3339] text-white hover:bg-[#262A31]'
                            }`}
                    >
                        擦除
                    </button>
                </div>
            </div>

            {/* File Row */}
            <div
                className="fixed z-[1001] pointer-events-none"
                style={{
                    left: screenX,
                    top: screenY - 28,
                    width: screenWidth
                }}
            >
                <div className="flex items-center justify-between px-1 text-[12px] text-[#9AA0A6]">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <ImageIcon className="w-4 h-4 text-[#9AA0A6]" />
                        <span className="truncate max-w-[65%]">{layerName}</span>
                    </div>
                    <span className="shrink-0">{displayWidth} × {displayHeight}</span>
                </div>
            </div>

            {/* Drawing Surface */}
            <div
                className="fixed z-[1001] pointer-events-none"
                style={{
                    left: screenX,
                    top: screenY,
                    width: screenWidth,
                    height: screenHeight,
                }}
            >
                <div className="absolute inset-0 border border-[#D7DADF] rounded-[2px]">
                    <div className="absolute -top-2 -left-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                    <div className="absolute -top-2 -right-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                    <div className="absolute -bottom-2 -left-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                    <div className="absolute -bottom-2 -right-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                </div>

                <canvas
                    ref={strokeCanvasRef}
                    className="absolute inset-0 w-full h-full touch-none cursor-none pointer-events-auto"
                    onMouseDown={handleStart}
                    onMouseMove={handleMove}
                    onMouseUp={handleEnd}
                    onMouseLeave={() => {
                        handleEnd()
                        setCursorPos(null)
                    }}
                    onTouchStart={handleStart}
                    onTouchMove={handleMove}
                    onTouchEnd={handleEnd}
                />

                {cursorPos && (
                    <div
                        className="absolute rounded-full border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] bg-white/10 pointer-events-none"
                        style={{
                            width: `${displayBrushSize}px`,
                            height: `${displayBrushSize}px`,
                            left: `${cursorPos.x}px`,
                            top: `${cursorPos.y}px`,
                            transform: 'translate(-50%, -50%)'
                        }}
                    />
                )}
            </div>

            {/* Bottom Hint Pill */}
            <div
                className="fixed z-[1001] flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-[14px] border border-[#E8EBEF] shadow-[0_4px_12px_rgba(0,0,0,0.06)] pointer-events-none"
                style={{
                    left: screenX + screenWidth / 2,
                    top: screenY + screenHeight + 20,
                    transform: 'translateX(-50%)'
                }}
            >
                <span className="text-[12px] font-medium text-[#3A3F45]">快捷编辑</span>
                <div className="px-2 py-0.5 bg-[#F7F8FA] rounded-[6px] border border-[#E1E5EA] shadow-[0_1px_0_rgba(0,0,0,0.03)]">
                    <span className="text-[10px] font-medium text-[#7D848E] font-mono leading-none">Tab</span>
                </div>
            </div>
        </>
    )
}
