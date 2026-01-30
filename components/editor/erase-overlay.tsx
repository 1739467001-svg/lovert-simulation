"use client"

import { useEffect, useRef, useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Button } from "@/components/ui/button"
import { Loader2, Eraser, RotateCcw } from "lucide-react"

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

    // Canvas Refs
    const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
    const strokeCanvasRef = useRef<HTMLCanvasElement>(null)

    // State
    const [isDrawing, setIsDrawing] = useState(false)
    const [brushSize, setBrushSize] = useState(30)
    const [isProcessing, setIsProcessing] = useState(false)
    const lastPos = useRef<{ x: number, y: number } | null>(null)

    // Get selected layer image
    const selectedLayer = layers.find(l => selectedIds.includes(l.id))

    useEffect(() => {
        if (!isErasing || !selectedLayer || !overlayCanvasRef.current || !strokeCanvasRef.current) return

        // Setup canvases
        const width = selectedLayer.width || 0
        const height = selectedLayer.height || 0

        const setupCanvas = (canvas: HTMLCanvasElement) => {
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext('2d')
            if (ctx) {
                ctx.lineCap = 'round'
                ctx.lineJoin = 'round'
            }
        }

        setupCanvas(overlayCanvasRef.current)
        setupCanvas(strokeCanvasRef.current)

        // Draw current strokes if any (not implemented yet for history, but good structure)
    }, [isErasing, selectedLayer])

    if (!isErasing || !selectedLayer || selectedLayer.type !== 'image') return null

    // Calculated position on screen to overlay exactly on top of the image
    // Note: This overlay is placed inside the Stage container or absolute positioned on top
    // We'll calculate absolute screen position
    const screenX = (selectedLayer.x * zoom) + stagePos.x
    const screenY = (selectedLayer.y * zoom) + stagePos.y
    const screenWidth = (selectedLayer.width || 0) * zoom
    const screenHeight = (selectedLayer.height || 0) * zoom

    const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true)
        const pos = getPos(e)
        lastPos.current = pos

        // Draw initial dot
        draw(pos)
    }

    const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return
        const pos = getPos(e)
        draw(pos)
        lastPos.current = pos
    }

    const handleEnd = () => {
        setIsDrawing(false)
        lastPos.current = null
    }

    const getPos = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = strokeCanvasRef.current
        if (!canvas) return { x: 0, y: 0 }

        const rect = canvas.getBoundingClientRect()
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

        // Map screen coordinates back to internal canvas resolution
        const scaleX = canvas.width / rect.width
        const scaleY = canvas.height / rect.height

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        }
    }

    const draw = (pos: { x: number, y: number }) => {
        const ctx = strokeCanvasRef.current?.getContext('2d')
        if (!ctx || !lastPos.current) return

        ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)' // Visible red mask
        ctx.lineWidth = brushSize
        ctx.globalCompositeOperation = 'source-over'

        ctx.beginPath()
        ctx.moveTo(lastPos.current.x, lastPos.current.y)
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
    }

    const handleClear = () => {
        const ctx = strokeCanvasRef.current?.getContext('2d')
        if (ctx && strokeCanvasRef.current) {
            ctx.clearRect(0, 0, strokeCanvasRef.current.width, strokeCanvasRef.current.height)
        }
    }

    const handleApply = async () => {
        if (!strokeCanvasRef.current) return

        setIsProcessing(true)
        try {
            // Convert stroke canvas to base64 mask
            // We need a binary mask (white draws, black background) for Inpainting usually
            // Or sometimes alpha channel. Let's create a dedicated mask canvas.
            const width = selectedLayer.width || 0
            const height = selectedLayer.height || 0
            const maskCanvas = document.createElement('canvas')
            maskCanvas.width = width
            maskCanvas.height = height
            const mCtx = maskCanvas.getContext('2d')

            if (mCtx) {
                // Fill black (keep)
                mCtx.fillStyle = 'black'
                mCtx.fillRect(0, 0, width, height)

                // Draw white strokes (remove)
                mCtx.drawImage(strokeCanvasRef.current, 0, 0)
                // Use composite operation to turn the semi-transparent red strokes into solid white
                mCtx.globalCompositeOperation = 'source-in'
                mCtx.fillStyle = 'white'
                mCtx.fillRect(0, 0, width, height)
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

    return (
        <>
            {/* Backdrop to block interaction with other elements */}
            <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm cursor-crosshair" onClick={() => { }} />

            {/* Editing Container */}
            <div
                className="fixed z-50 pointer-events-none"
                style={{
                    left: screenX,
                    top: screenY,
                    width: screenWidth,
                    height: screenHeight,
                }}
            >
                {/* Drawing Surface */}
                <div className="relative w-full h-full pointer-events-auto shadow-2xl ring-2 ring-blue-500">
                    {/* Base Image Copy for reference (optional, or just rely on transparency) */}
                    {/* Stroke Canvas */}
                    <canvas
                        ref={strokeCanvasRef}
                        className="absolute inset-0 w-full h-full touch-none"
                        onMouseDown={handleStart}
                        onMouseMove={handleMove}
                        onMouseUp={handleEnd}
                        onMouseLeave={handleEnd}
                        onTouchStart={handleStart}
                        onTouchMove={handleMove}
                        onTouchEnd={handleEnd}
                    />
                </div>
            </div>

            {/* Controls Toolbar */}
            <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-zinc-900 border border-zinc-800 p-4 rounded-xl shadow-2xl">
                <div className="flex items-center gap-3 border-r border-zinc-700 pr-4">
                    <span className="text-white text-sm font-medium">Brush Size</span>
                    <input
                        type="range"
                        min="5"
                        max="100"
                        value={brushSize}
                        onChange={(e) => setBrushSize(parseInt(e.target.value))}
                        className="w-32 h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <span className="text-zinc-400 text-xs w-6">{brushSize}px</span>
                </div>

                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleClear}
                    className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                    title="Clear Mask"
                >
                    <RotateCcw className="w-5 h-5" />
                </Button>

                <div className="h-6 w-px bg-zinc-700" />

                <Button
                    variant="ghost"
                    onClick={() => setIsErasing(false)}
                    className="text-white hover:bg-zinc-800"
                >
                    Cancel
                </Button>

                <Button
                    onClick={handleApply}
                    disabled={isProcessing}
                    className="bg-blue-600 hover:bg-blue-700 text-white min-w-[100px]"
                >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Eraser className="w-4 h-4 mr-2" />}
                    Erase
                </Button>
            </div>
        </>
    )
}
