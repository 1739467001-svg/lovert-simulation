"use client"

import { useEffect, useRef, useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, Check, X, Wand2, Type, ChevronDown, Maximize, Zap } from "lucide-react"

interface GenerativeOverlayProps {
    stageRef?: React.RefObject<any>
}

export function GenerativeOverlay({ stageRef }: GenerativeOverlayProps) {
    const {
        layers,
        selectedIds,
        zoom,
        isTextEditing,
        isGenerativeFilling,
        isExpanding,
        setIsTextEditing,
        setIsGenerativeFilling,
        setIsExpanding,
        generativeFill,
        editText,
        upscaleLayer,
        extendLayer
    } = useCanvasStore()

    const { stagePos } = useCanvasStore()

    const isActive = isTextEditing || isGenerativeFilling || isExpanding
    const mode = isTextEditing ? 'text' : isExpanding ? 'expand' : 'generative'

    const overlayRef = useRef<HTMLDivElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    const [selection, setSelection] = useState<{ x: number, y: number, w: number, h: number } | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [startPos, setStartPos] = useState<{ x: number, y: number } | null>(null)
    const [prompt, setPrompt] = useState("")
    const [isProcessing, setIsProcessing] = useState(false)
    const [textBlocks, setTextBlocks] = useState<Array<{ text: string, box: number[] }>>([])
    const [isDetecting, setIsDetecting] = useState(false)
    const [editedTexts, setEditedTexts] = useState<Record<number, string>>({})
    const [noTextFound, setNoTextFound] = useState(false)
    const [selectedRatio, setSelectedRatio] = useState<number>(1)
    const [ratioLabel, setRatioLabel] = useState<string>("1:1")
    const [showRatios, setShowRatios] = useState(false)

    const selectedLayer = layers.find(l => selectedIds.includes(l.id))
    const hasScanned = useRef(false)

    useEffect(() => {
        setSelection(null)
        setPrompt("")
        setTextBlocks([])
        setEditedTexts({})
        setNoTextFound(false)
        hasScanned.current = false
        setSelectedRatio(1)
        setRatioLabel("1:1")
        setShowRatios(false)
    }, [isTextEditing, isGenerativeFilling, isExpanding, selectedLayer?.id])

    useEffect(() => {
        if (textBlocks.length > 0) {
            const initial: Record<number, string> = {}
            textBlocks.forEach((b, i) => { initial[i] = b.text })
            setEditedTexts(initial)
        }
    }, [textBlocks])

    useEffect(() => {
        const detect = async () => {
            if (isTextEditing && selectedLayer?.type === 'image' && selectedLayer.src) {
                if (hasScanned.current || isDetecting) return
                if (selectedLayer.genStatus === 'generating') return
                hasScanned.current = true
                setIsDetecting(true)
                try {
                    let imageUrl = selectedLayer.src
                    if (imageUrl.startsWith('blob:')) {
                        imageUrl = await new Promise((resolve) => {
                            const img = new Image()
                            img.onload = () => {
                                const canvas = document.createElement('canvas')
                                let width = img.width
                                let height = img.height
                                const maxSize = 512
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
                            setTimeout(() => { handleClose() }, 2000)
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

    useEffect(() => {
        if (!stageRef?.current || !containerRef.current || !selectedLayer) return
        const stage = stageRef.current
        const syncPosition = () => {
            if (!containerRef.current || !selectedLayer) return
            const stagePos = stage.position()
            const scale = stage.scaleX()
            const freshX = (selectedLayer.x * scale) + stagePos.x
            const freshY = (selectedLayer.y * scale) + stagePos.y
            const freshW = (selectedLayer.width || 0) * (selectedLayer.scaleX || 1) * scale
            const freshH = (selectedLayer.height || 0) * (selectedLayer.scaleY || 1) * scale
            containerRef.current.style.transform = `translate3d(${freshX}px, ${freshY}px, 0)`
            containerRef.current.style.width = `${freshW}px`
            containerRef.current.style.height = `${freshH}px`
            containerRef.current.style.left = '0px'
            containerRef.current.style.top = '0px'
        }
        stage.on('dragmove wheel transform contentMouseMove', syncPosition)
        syncPosition()
        return () => { stage.off('dragmove wheel transform contentMouseMove', syncPosition) }
    }, [stageRef, selectedLayer])

    if (!isActive || !selectedLayer || selectedLayer.type !== 'image') return null

    const scaleX = selectedLayer.scaleX ?? 1
    const scaleY = selectedLayer.scaleY ?? 1
    const screenX = (selectedLayer.x * zoom) + stagePos.x
    const screenY = (selectedLayer.y * zoom) + stagePos.y
    const screenWidth = (selectedLayer.width || 0) * scaleX * zoom
    const screenHeight = (selectedLayer.height || 0) * scaleY * zoom

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!overlayRef.current) return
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

    const handleMouseUp = () => { setIsDragging(false) }

    const handleClose = () => {
        if (mode === 'text') {
            setIsTextEditing(false)
            setTextBlocks([])
        }
        else if (mode === 'expand') setIsExpanding(false)
        else setIsGenerativeFilling(false)
        setSelection(null)
    }

    const generateMask = () => {
        if (!selection || !selectedLayer.width || !selectedLayer.height) return null
        const canvas = document.createElement('canvas')
        canvas.width = selectedLayer.width
        canvas.height = selectedLayer.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return null
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const maskX = (selection.x / screenWidth) * selectedLayer.width
        const maskY = (selection.y / screenHeight) * selectedLayer.height
        const maskW = (selection.w / screenWidth) * selectedLayer.width
        const maskH = (selection.h / screenHeight) * selectedLayer.height
        ctx.fillStyle = 'white'
        ctx.fillRect(maskX, maskY, maskW, maskH)
        return canvas.toDataURL('image/png')
    }

    const handleSubmit = async () => {
        const maskData = generateMask()
        if (!maskData) return
        setIsProcessing(true)
        try {
            if (mode === 'text') await editText(selectedLayer.id, maskData, prompt)
            else await generativeFill(selectedLayer.id, maskData, prompt)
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
        if (!changes.length || !layerWidth || !layerHeight) return null
        const canvas = document.createElement('canvas')
        canvas.width = layerWidth
        canvas.height = layerHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return null
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = 'white'
        changes.forEach(change => {
            const box = change.block.box
            if (box && box.length === 4) {
                const [yMin, xMin, yMax, xMax] = box
                const x = (xMin / 1000) * layerWidth
                const y = (yMin / 1000) * layerHeight
                const w = ((xMax - xMin) / 1000) * layerWidth
                const h = ((yMax - yMin) / 1000) * layerHeight
                const padding = 4
                ctx.fillRect(x - padding, y - padding, w + padding * 2, h + padding * 2)
            }
        })
        return canvas.toDataURL('image/png')
    }

    const handleTextSubmit = async () => {
        setIsProcessing(true)
        try {
            const changes = textBlocks
                .map((b, i) => ({ block: b, original: b.text, newText: editedTexts[i], index: i }))
                .filter(c => c.newText !== undefined && c.newText !== c.original && c.newText.trim() !== "")
            if (changes.length === 0) {
                handleClose()
                return
            }
            const maskData = generateBatchMask(changes)
            const layerId = selectedLayer.id
            handleClose()
            const batchChanges = changes.map(change => ({ originalText: change.original, newText: change.newText }))
            await editText(layerId, batchChanges, undefined, maskData ?? undefined)
        } catch (error) {
            console.error("Text edit failed", error)
        } finally {
            setIsProcessing(false)
        }
    }

    const handleUpscale = async () => {
        if (!selectedLayer) return
        setIsProcessing(true)
        try {
            await upscaleLayer(selectedLayer.id, 2)
            handleClose()
        } catch (error) {
            console.error('Upscale failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    const handleExpandSubmit = async () => {
        if (!selectedLayer) return
        setIsProcessing(true)
        try {
            await extendLayer(selectedLayer.id, 'all', selectedRatio)
            handleClose()
        } catch (error) {
            console.error('Expansion failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    if (mode === 'expand') {
        const ratios = [
            { label: '1:1', value: 1 },
            { label: '9:16', value: 9 / 16 },
            { label: '16:9', value: 16 / 9 },
            { label: '4:3', value: 4 / 3 },
            { label: '3:4', value: 3 / 4 },
            { label: '2:3', value: 2 / 3 },
            { label: '3:2', value: 3 / 2 },
            { label: '21:9', value: 21 / 9 },
        ]

        return (
            <>
                {/* Top Header Bar - High Fidelity Mockup Style */}
                <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2.5 px-5 py-2 bg-white/95 text-gray-900 rounded-[18px] shadow-[0_6px_18px_rgba(0,0,0,0.08)] border border-[#E6E8EC] animate-in fade-in slide-in-from-top-4 duration-300">
                    <span className="text-[13px] font-medium text-[#2F3339]">选择扩展倍数</span>
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-white rounded-[6px] border border-[#D7DADF] shadow-[0_1px_0_rgba(0,0,0,0.04)]">
                        <span className="text-[10px] font-semibold text-[#8B9097] font-mono leading-none">Esc</span>
                    </div>
                    <span className="text-[13px] font-medium text-[#2F3339]">退出</span>
                </div>

                {/* Floating Toolbar above image */}
                <div
                    className="fixed z-[60] flex flex-col items-center pointer-events-none"
                    style={{
                        transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
                        left: 0,
                        top: -84,
                        width: screenWidth,
                    }}
                >
                    <div className="flex items-center gap-1.5 p-1.5 bg-white rounded-[18px] shadow-[0_10px_28px_rgba(0,0,0,0.12)] border border-[#E6E7EB] pointer-events-auto animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-[12px] cursor-default">
                            <Maximize className="w-[18px] h-[18px] text-[#2F3339]" strokeWidth={2.2} />
                            <span className="text-[13px] font-medium text-[#2F3339]">扩图</span>
                        </div>

                        <div className="w-px h-6 bg-[#E5E7EB] mx-1" />

                        {/* Boxed Ratio Selector */}
                        <div className="relative">
                            <button
                                onClick={() => setShowRatios(!showRatios)}
                                className={`flex items-center justify-between gap-2.5 px-2.5 py-1.5 bg-white border border-[#D7DADF] rounded-[8px] min-w-[78px] transition-all hover:border-[#C4C8CE] ${showRatios ? 'border-[#BFC3C9] shadow-[0_0_0_2px_rgba(0,0,0,0.03)]' : ''}`}
                            >
                                <span className="inline-block w-4 h-4 border-[1.5px] border-[#BFC3C9] rounded-[3px]" />
                                <span className="text-[12px] font-medium text-[#2F3339]">{ratioLabel}</span>
                                <ChevronDown className={`w-3.5 h-3.5 text-[#8B9097] transition-transform ${showRatios ? 'rotate-180' : ''}`} />
                            </button>

                            {showRatios && (
                                <div className="absolute top-full left-0 mt-2 bg-white rounded-[10px] shadow-[0_12px_28px_rgba(0,0,0,0.12)] border border-[#E6E7EB] p-1 min-w-[110px] animate-in fade-in slide-in-from-top-2 duration-200 z-[80]">
                                    {ratios.map((r) => (
                                        <button
                                            key={r.label}
                                            onClick={() => {
                                                setSelectedRatio(r.value)
                                                setRatioLabel(r.label)
                                                setShowRatios(false)
                                            }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-[12px] font-medium rounded-[8px] transition-all ${selectedRatio === r.value
                                                ? 'bg-[#F2F3F5] text-[#2F3339]'
                                                : 'text-[#7A8088] hover:bg-[#F7F8FA]'
                                                }`}
                                        >
                                            {r.label}
                                            {selectedRatio === r.value && <Check className="w-3.5 h-3.5 text-[#2F3339]" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Premium Dark Generate Button */}
                        <button
                            onClick={handleExpandSubmit}
                            disabled={isProcessing}
                            className="flex items-center gap-1.5 bg-[#2F3339] hover:bg-[#23272E] text-white px-4 py-2 rounded-[12px] transition-all active:scale-95 disabled:opacity-50 shadow-[0_6px_16px_rgba(0,0,0,0.2)] ml-1"
                        >
                            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                <>
                                    <Zap className="w-4 h-4 text-white" strokeWidth={2.4} />
                                    <span className="text-[13px] font-semibold tracking-tight">5</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Interaction Overlay with Dotted Grid */}
                <div
                    className="fixed z-40 pointer-events-none"
                    style={{
                        transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
                        left: 0,
                        top: 0,
                        width: screenWidth,
                        height: screenHeight,
                    }}
                >
                    {/* Outline of original image with dots at corners */}
                    <div className="absolute inset-0 border border-[#D7DADF] rounded-[2px] z-10">
                        <div className="absolute -top-2 -left-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                        <div className="absolute -top-2 -right-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                        <div className="absolute -bottom-2 -left-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                        <div className="absolute -bottom-2 -right-2 w-3.5 h-3.5 bg-white border border-[#D7DADF] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />
                    </div>

                    <div
                        className="absolute inset-[-50%] border border-[#E2E4E8] pointer-events-none flex items-center justify-center overflow-hidden"
                        style={{
                            aspectRatio: selectedRatio,
                            margin: 'auto',
                            width: selectedRatio > (screenWidth / screenHeight) ? '200%' : 'auto',
                            height: selectedRatio > (screenWidth / screenHeight) ? 'auto' : '200%',
                        }}
                    >
                        {/* Dotted Pattern Grid */}
                        <div
                            className="absolute inset-0"
                            style={{
                                backgroundImage: `radial-gradient(circle, #D0D3D8 1px, transparent 1px)`,
                                backgroundSize: '20px 20px',
                                opacity: 0.55
                            }}
                        />

                        {/* Rule of Thirds Lines */}
                        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                            {[...Array(9)].map((_, i) => (
                                <div key={i} className="border-[0.5px] border-white/50" />
                            ))}
                        </div>
                    </div>

                    {/* Bottom Hint Pill - Precise Style */}
                    <div className="absolute left-1/2 bottom-[-60px] -translate-x-1/2 flex items-center gap-2.5 bg-white px-4 py-2 rounded-[16px] border border-[#E6E8EC] shadow-[0_5px_16px_rgba(0,0,0,0.06)] animate-in fade-in slide-in-from-top-2 duration-500 delay-300">
                        <span className="text-[12px] font-medium text-[#2F3339]">快捷编辑</span>
                        <div className="px-2 py-0.5 bg-white rounded-[6px] border border-[#D7DADF] shadow-[0_1px_0_rgba(0,0,0,0.04)]">
                            <span className="text-[10px] font-semibold text-[#8B9097] font-mono leading-none">Tab</span>
                        </div>
                    </div>
                </div>
            </>
        )
    }

    if (mode === 'text') {
        const sidePanelLeft = screenWidth + 16
        return (
            <>
                <div
                    className="fixed z-[60] select-none pointer-events-none"
                    style={{
                        transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
                        left: 0,
                        top: 0,
                        width: screenWidth,
                        height: screenHeight,
                    }}
                />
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
                        <div className="px-4 py-3 border-b border-gray-50 flex items-center gap-2">
                            <div className="w-6 h-6 bg-gray-50 rounded flex items-center justify-center">
                                <Type className="w-3.5 h-3.5 text-gray-600" />
                            </div>
                            <span className="text-sm font-semibold text-gray-900">编辑文字</span>
                        </div>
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
                        <div className="px-4 py-3 border-t border-gray-50 flex items-center gap-2">
                            <Button variant="ghost" className="flex-1 h-9 text-sm text-gray-500 rounded-lg font-medium" onClick={handleClose}>取消</Button>
                            <Button className="flex-1 h-9 text-sm bg-gray-200 text-gray-600 rounded-lg font-medium flex items-center justify-center gap-1" onClick={handleTextSubmit} disabled={isProcessing}>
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

    return (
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
                                    {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : (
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
            <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50">
                <Button variant="secondary" onClick={handleClose}>Cancel</Button>
            </div>
        </div>
    )
}
