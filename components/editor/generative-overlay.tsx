"use client"

import { useEffect, useRef, useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, Check, X, Wand2, Type } from "lucide-react"

interface GenerativeOverlayProps {
    stageRef?: React.RefObject<any>
}

export function GenerativeOverlay({ stageRef }: GenerativeOverlayProps) {
    const {
        layers,
        selectedIds,
        // stagePos, // We still need this for initial render, but we'll override it
        zoom,
        isTextEditing,
        isGenerativeFilling,
        setIsTextEditing,
        setIsGenerativeFilling,
        generativeFill,
        editText
    } = useCanvasStore()

    const { stagePos } = useCanvasStore() // Keep original subscription for React renders

    const isActive = isTextEditing || isGenerativeFilling
    const mode = isTextEditing ? 'text' : 'generative'

    // Canvas Refs
    const overlayRef = useRef<HTMLDivElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    // State
    const [selection, setSelection] = useState<{ x: number, y: number, w: number, h: number } | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [startPos, setStartPos] = useState<{ x: number, y: number } | null>(null)
    const [prompt, setPrompt] = useState("")
    const [isProcessing, setIsProcessing] = useState(false)
    const [textBlocks, setTextBlocks] = useState<Array<{ text: string, box: number[] }>>([])
    const [isDetecting, setIsDetecting] = useState(false)
    const [editedTexts, setEditedTexts] = useState<Record<number, string>>({})
    const [noTextFound, setNoTextFound] = useState(false)

    // Get selected layer image
    const selectedLayer = layers.find(l => selectedIds.includes(l.id))

    // Track if we have already scanned for this layer
    const hasScanned = useRef(false)

    // Reset selection and scan status when mode changes or layer changes
    useEffect(() => {
        setSelection(null)
        setPrompt("")
        setTextBlocks([]) // Clear previous blocks
        setEditedTexts({})
        setNoTextFound(false)
        hasScanned.current = false // Reset scan status
    }, [isTextEditing, isGenerativeFilling, selectedLayer?.id])

    // Populate editedTexts when blocks are detected
    useEffect(() => {
        if (textBlocks.length > 0) {
            const initial: Record<number, string> = {}
            textBlocks.forEach((b, i) => {
                initial[i] = b.text
            })
            setEditedTexts(initial)
        }
    }, [textBlocks])

    // Detect text when entering text mode
    useEffect(() => {
        const detect = async () => {
            if (isTextEditing && selectedLayer?.type === 'image' && selectedLayer.src) {
                if (hasScanned.current || isDetecting) return
                // Don't run OCR on generating layers
                if (selectedLayer.genStatus === 'generating') return

                hasScanned.current = true // Mark as scanned immediately
                setIsDetecting(true)

                try {
                    // Prepare image data
                    let imageUrl = selectedLayer.src

                    // If blob URL, convert to base64 and resize if needed
                    if (imageUrl.startsWith('blob:')) {
                        imageUrl = await new Promise((resolve) => {
                            const img = new Image()
                            img.onload = () => {
                                const canvas = document.createElement('canvas')
                                let width = img.width
                                let height = img.height
                                const maxSize = 512 // Aggressive reduction for speed

                                if (width > maxSize || height > maxSize) {
                                    if (width > height) {
                                        height = Math.round((height * maxSize) / width)
                                        width = maxSize
                                    } else {
                                        width = Math.round((width * maxSize) / height)
                                        height = maxSize
                                    }
                                }

                                canvas.width = width
                                canvas.height = height
                                const ctx = canvas.getContext('2d')
                                ctx?.drawImage(img, 0, 0, width, height)
                                resolve(canvas.toDataURL('image/jpeg', 0.6))
                            }
                            img.src = selectedLayer.src!
                        })
                    }

                    const res = await fetch('/api/ocr', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ imageUrl })
                    })
                    const data = await res.json()
                    if (data.success && data.blocks) {
                        setTextBlocks(data.blocks)
                        if (data.blocks.length === 0) {
                            setNoTextFound(true)
                            // Auto close after 2s
                            setTimeout(() => {
                                handleClose()
                            }, 2000)
                        }
                    }
                } catch (e) {
                    console.error("Text detection failed", e)
                } finally {
                    setIsDetecting(false)
                }
            }
        }

        if (isTextEditing && textBlocks.length === 0 && !hasScanned.current) {
            detect()
        }
    }, [isTextEditing, selectedLayer, textBlocks.length, isDetecting])

    // Sync Overlay with Stage (Pro-Level Jitter Fix)
    useEffect(() => {
        if (!stageRef?.current || !containerRef.current || !selectedLayer) return
        const stage = stageRef.current

        const syncPosition = () => {
            if (!containerRef.current || !selectedLayer) return

            // Get fresh stage data (Bypassing React State)
            const stagePos = stage.position()
            const scale = stage.scaleX()

            // Calculate fresh screen coords
            const freshX = (selectedLayer.x * scale) + stagePos.x
            const freshY = (selectedLayer.y * scale) + stagePos.y
            const freshW = (selectedLayer.width || 0) * (selectedLayer.scaleX || 1) * scale
            const freshH = (selectedLayer.height || 0) * (selectedLayer.scaleY || 1) * scale

            // Direct DOM update using transform (Hardware Accelerated)
            containerRef.current.style.transform = `translate3d(${freshX}px, ${freshY}px, 0)`
            containerRef.current.style.width = `${freshW}px`
            containerRef.current.style.height = `${freshH}px`
            // Override left/top to 0 so transform works predictably
            containerRef.current.style.left = '0px'
            containerRef.current.style.top = '0px'
        }

        // Listen to Stage Drag (Panning)
        stage.on('dragmove wheel transform contentMouseMove', syncPosition)

        // Listen to Node Drag (Moving Element) - Optional, needs node ref
        // For now, stage sync covers the "moving canvas" complaint.

        // Initial sync
        syncPosition()

        return () => {
            stage.off('dragmove wheel transform contentMouseMove', syncPosition)
        }
    }, [stageRef, selectedLayer]) // Re-bind if layer changes

    if (!isActive || !selectedLayer || selectedLayer.type !== 'image') return null

    // Fallback react state values (for initial render)
    const scaleX = selectedLayer.scaleX ?? 1
    const scaleY = selectedLayer.scaleY ?? 1
    // const rotation = selectedLayer.rotation ?? 0 // Removed unused

    const screenX = (selectedLayer.x * zoom) + stagePos.x
    const screenY = (selectedLayer.y * zoom) + stagePos.y
    const screenWidth = (selectedLayer.width || 0) * scaleX * zoom
    const screenHeight = (selectedLayer.height || 0) * scaleY * zoom

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!overlayRef.current) return
        // If clicking on a text block, allow that logic to run instead
        if ((e.target as HTMLElement).closest('.text-block-overlay')) return
        if ((e.target as HTMLElement).closest('.side-panel')) return

        const rect = overlayRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        setIsDragging(true)
        setStartPos({ x, y })
        setSelection({ x, y, w: 0, h: 0 })
    }

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging || !startPos || !overlayRef.current) return
        const rect = overlayRef.current.getBoundingClientRect()
        const currentX = e.clientX - rect.left
        const currentY = e.clientY - rect.top

        const x = Math.min(startPos.x, currentX)
        const y = Math.min(startPos.y, currentY)
        const w = Math.abs(currentX - startPos.x)
        const h = Math.abs(currentY - startPos.y)

        setSelection({ x, y, w, h })
    }

    const handleMouseUp = () => {
        setIsDragging(false)
    }

    const handleClose = () => {
        if (mode === 'text') {
            setIsTextEditing(false)
            setTextBlocks([])
        }
        else setIsGenerativeFilling(false)
        setSelection(null)
    }

    // Convert Screen Selection to Image Mask Logic
    const generateMask = () => {
        if (!selection || !selectedLayer.width || !selectedLayer.height) return null

        const canvas = document.createElement('canvas')
        canvas.width = selectedLayer.width
        canvas.height = selectedLayer.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return null

        // 1. Fill black (keep original)
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        // 2. Calculate selection relative to image resolution
        // selection is in screen pixels (zoomed), need to map to original image pixels
        // IMPORTANT: Also account for layer scale here if selection is in "screen" pixels but image is "scaled" Konva node
        // Actually, current selection is relative to the overlay div which is already scaled.
        // So we just need image pixel coords.
        const maskX = (selection.x / screenWidth) * selectedLayer.width
        const maskY = (selection.y / screenHeight) * selectedLayer.height
        const maskW = (selection.w / screenWidth) * selectedLayer.width
        const maskH = (selection.h / screenHeight) * selectedLayer.height

        // 3. Fill white (replace area)
        ctx.fillStyle = 'white'
        ctx.fillRect(maskX, maskY, maskW, maskH)

        return canvas.toDataURL('image/png')
    }

    const handleSubmit = async () => {
        const maskData = generateMask()
        if (!maskData) return

        setIsProcessing(true)
        try {
            if (mode === 'text') {
                await editText(selectedLayer.id, maskData, prompt)
            } else {
                await generativeFill(selectedLayer.id, maskData, prompt)
            }
            handleClose()
        } catch (error) {
            console.error('Operation failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    const generateBatchMask = (changes: Array<{ block: any }>) => {
        const layerWidth = selectedLayer.width || 0
        const layerHeight = selectedLayer.height || 0

        console.log('[GenerativeOverlay] Generating mask for layer:', {
            id: selectedLayer.id,
            width: layerWidth,
            height: layerHeight,
            numChanges: changes.length
        })

        if (!changes.length || !layerWidth || !layerHeight) {
            console.warn('[GenerativeOverlay] Mask generation skipped: Missing data')
            return null
        }

        const canvas = document.createElement('canvas')
        canvas.width = layerWidth
        canvas.height = layerHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return null

        // 1. Fill black (keep original)
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        // 2. Draw white rectangles for each text block
        // Coordinates from OCR are [y_min, x_min, y_max, x_max] normalized 0-1000
        ctx.fillStyle = 'white'
        let drawn = 0
        changes.forEach(change => {
            const box = change.block.box
            if (box && box.length === 4) {
                const [yMin, xMin, yMax, xMax] = box

                // Scale normalized 0-1000 to pixel coordinates
                const x = (xMin / 1000) * layerWidth
                const y = (yMin / 1000) * layerHeight
                const w = ((xMax - xMin) / 1000) * layerWidth
                const h = ((yMax - yMin) / 1000) * layerHeight

                // Add 4px padding for better inpainting context
                const padding = 4
                ctx.fillRect(x - padding, y - padding, w + padding * 2, h + padding * 2)
                drawn++
            }
        })
        console.log(`[GenerativeOverlay] Generated mask with ${drawn} rects`)

        return canvas.toDataURL('image/png')
    }

    const handleTextSubmit = async () => {
        console.log('[GenerativeOverlay] handleTextSubmit triggered')
        setIsProcessing(true)
        try {
            console.log('[GenerativeOverlay] Current textBlocks:', textBlocks)
            console.log('[GenerativeOverlay] Current editedTexts:', editedTexts)

            // Find changed blocks
            const changes = textBlocks
                .map((b, i) => ({ block: b, original: b.text, newText: editedTexts[i], index: i }))
                .filter(c => c.newText !== undefined && c.newText !== c.original && c.newText.trim() !== "")

            console.log('[GenerativeOverlay] Detected changes:', changes)

            if (changes.length === 0) {
                console.log('[GenerativeOverlay] No changes detected, closing.')
                handleClose()
                return
            }

            // Generate mask BEFORE closing (to capture state)
            const maskData = generateBatchMask(changes)
            console.log('[GenerativeOverlay] Generated mask (length):', maskData?.length)

            // Close UI immediately to show generation status
            const layerId = selectedLayer.id
            handleClose()

            // Batch process changes
            const batchChanges = changes.map(change => ({
                originalText: change.original,
                newText: change.newText
            }))

            console.log(`[EditText] Submitting batch changes:`, batchChanges)

            // Pass the array as the second argument (matching updated store signature)
            // @ts-ignore - store signature updated but maybe not picked up by TS immediately
            await editText(layerId, batchChanges, undefined, maskData)
        } catch (error) {
            console.error("Text edit failed", error)
        } finally {
            setIsProcessing(false)
        }
    }

    if (mode === 'text') {
        const sidePanelLeft = screenWidth + 16

        return (
            <>
                {/* Top Header Bar - Centered above image */}
                {/* Tracker Container for Toolbar */}
                <div
                    className="fixed z-[60] select-none pointer-events-none"
                    style={{
                        transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
                        left: 0,
                        top: 0,
                        width: screenWidth,
                        height: screenHeight,
                    }}
                >
                </div>

                {/* Loading Pill - Centered on image when detecting */}
                {isDetecting && (
                    <div
                        className="fixed z-[60] flex items-center gap-3 px-6 py-3 bg-zinc-900 text-white rounded-full shadow-xl"
                        style={{
                            left: screenX + screenWidth / 2,
                            top: screenY + screenHeight / 2,
                            transform: 'translate(-50%, -50%)',
                        }}
                    >
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-sm font-medium">提取文字...</span>
                    </div>
                )}

                {/* No Text Found Pill */}
                {noTextFound && (
                    <div
                        className="fixed z-[60] flex items-center gap-2 px-6 py-3 bg-red-500 text-white rounded-full shadow-xl animate-in fade-in zoom-in duration-300"
                        style={{
                            left: screenX + screenWidth / 2,
                            top: screenY + screenHeight / 2,
                            transform: 'translate(-50%, -50%)',
                        }}
                    >
                        <X className="w-5 h-5" />
                        <span className="text-sm font-medium">未检测到文字</span>
                    </div>
                )}

                {/* Side Panel - Right of image */}
                {!isDetecting && textBlocks.length > 0 && (
                    <div
                        className="fixed z-50 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden animate-in slide-in-from-left-2 duration-200"
                        style={{
                            left: screenX + sidePanelLeft,
                            top: screenY,
                            width: '260px',
                            maxHeight: screenHeight,
                        }}
                    >
                        {/* Header - Compact */}
                        <div className="px-4 py-3 border-b border-gray-50 flex items-center gap-2">
                            <div className="w-6 h-6 bg-gray-50 rounded flex items-center justify-center">
                                <Type className="w-3.5 h-3.5 text-gray-600" />
                            </div>
                            <span className="text-sm font-semibold text-gray-900">编辑文字</span>
                        </div>

                        {/* Form List */}
                        <div className="p-4 flex flex-col gap-2.5 overflow-y-auto flex-1">
                            {textBlocks.map((block, i) => (
                                <Input
                                    key={i}
                                    value={editedTexts[i] ?? block.text}
                                    onChange={(e) => setEditedTexts(prev => ({ ...prev, [i]: e.target.value }))}
                                    className="h-10 bg-gray-50 border-gray-200 focus:bg-white focus:border-gray-300 rounded-lg text-sm text-gray-900"
                                />
                            ))}
                        </div>

                        {/* Footer Actions - Compact */}
                        <div className="px-4 py-3 border-t border-gray-50 flex items-center gap-2">
                            <Button
                                variant="ghost"
                                className="flex-1 h-9 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                                onClick={handleClose}
                            >
                                取消
                            </Button>
                            <Button
                                className="flex-1 h-9 text-sm bg-gray-200 hover:bg-gray-300 text-gray-600 rounded-lg font-medium flex items-center justify-center gap-1"
                                onClick={handleTextSubmit}
                                disabled={isProcessing}
                            >
                                {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (
                                    <>
                                        <span>应用修改</span>
                                        <span className="text-yellow-500">⚡</span>
                                        <span>10</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                )}
            </>
        )
    }

    // Default Generative Mode (Rectangular Selection)
    return (
        <>
            {/* ... (existing JSX for generative mode) */}
            {/* Interaction Layer positioned over image */}
            <div
                ref={(el) => {
                    if (overlayRef) overlayRef.current = el
                    if (containerRef) containerRef.current = el
                }}
                className="fixed z-50 select-none"
                style={{
                    transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
                    left: 0,
                    top: 0,
                    width: screenWidth,
                    height: screenHeight,
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
            >
                {/* Selection Box */}
                {selection && (
                    <div
                        className="absolute border-2 border-white bg-white/20 backdrop-invert cursor-move shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
                        style={{
                            left: selection.x,
                            top: selection.y,
                            width: selection.w,
                            height: selection.h,
                        }}
                    >
                        {/* Prompt Input attached to selection */}
                        {!isDragging && (selection.w > 10 || selection.h > 10) && (
                            <div
                                className="absolute left-0 -bottom-32 w-[320px] bg-white p-3 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-100 flex flex-col gap-3 pointer-events-auto animate-in fade-in slide-in-from-top-2 duration-200"
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                <textarea
                                    autoFocus
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="Describe changes..."
                                    className="w-full h-16 bg-transparent border-none outline-none text-gray-700 placeholder:text-gray-400 text-sm resize-none"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault()
                                            handleSubmit()
                                        }
                                    }}
                                />
                                <div className="flex justify-end">
                                    <button
                                        onClick={handleSubmit}
                                        disabled={isProcessing || !prompt.trim()}
                                        className="flex items-center gap-1.5 bg-zinc-500 hover:bg-zinc-600 text-white text-xs font-medium py-1.5 px-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isProcessing ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                            <>
                                                <span>Run</span>
                                                <div className="w-px h-2.5 bg-white/30" />
                                                <span className="opacity-90">10</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Cancel Button */}
            <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50">
                <Button variant="secondary" onClick={handleClose}>Cancel</Button>
            </div>
        </>
    )
}
