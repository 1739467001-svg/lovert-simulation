"use client"

import { useState, useRef, useEffect } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import {
    Loader2,
    ChevronDown,
    Image as ImageIcon,
    Monitor,
    Smartphone,
    Square,
    Zap,
    Upload,
    X,
    Eye
} from "lucide-react"

interface GeneratorOverlayProps {
    layerId: string
}

// 图像模型列表 - Reference from API route and Screenshot
// 图像模型列表 - Reference from API route
const IMAGE_MODELS = [
    { id: 'alibaba-qwen-max', name: 'Alibaba Qwen Max', badge: 'Default', icon: '🌟' },
    { id: 'zaiwen-nano-banana', name: 'Zaiwen Nano 4K', badge: 'PRO', icon: '🍌' },
    { id: 'zaiwen-seedream', name: 'Zaiwen Seedream', badge: 'Fast', icon: '🚀' },
    { id: 'zaiwen-flux', name: 'Zaiwen Flux 2', badge: 'PRO', icon: '⚡' },
    { id: 'gemini-3-pro-image-preview', name: 'Nano Banana Pro', badge: 'PRO', icon: '🍌' },
    { id: 'volcengine-doubao', name: 'Doubao Seedream', badge: 'Fast', icon: '🚀' },
    { id: 'kling-v1-6', name: 'Kling 1.6', badge: 'Video', icon: '🎬' },
    { id: 'replicate-flux-pro', name: 'Flux 2 Max', badge: 'PRO', icon: '⚡' },
    { id: 'openai-dalle3', name: 'GPT Image 1.5', badge: 'PRO', icon: '🤖' },
]

// 图像比例选项
const ASPECT_RATIOS = [
    { id: '1:1', label: '1:1', width: 1024, height: 1024, icon: Square },
    { id: '16:9', label: '16:9', width: 1920, height: 1080, icon: Monitor },
    { id: '9:16', label: '9:16', width: 1080, height: 1920, icon: Smartphone },
    { id: '4:3', label: '4:3', width: 1024, height: 768, icon: Square },
    { id: '3:4', label: '3:4', width: 768, height: 1024, icon: Square },
    { id: '21:9', label: '21:9', width: 21, height: 9, icon: Monitor },
]

// 分辨率选项
const RESOLUTIONS = [
    { id: '1k', label: '1K Standard' },
    { id: '2k', label: '2K High Res', badge: 'HD' },
    { id: '4k', label: '4K Ultra', badge: 'PRO' },
]

const RESOLUTION_BASE: Record<string, number> = {
    '1k': 1024,
    '2k': 2048,
    '4k': 4096,
}

const calcImageDimensions = (ratio: (typeof ASPECT_RATIOS)[number], resolutionId: string) => {
    const base = RESOLUTION_BASE[resolutionId] || 1024
    const area = base * base
    const r = ratio.width / ratio.height
    const roundTo = (value: number, step: number) => Math.round(value / step) * step
    const width = roundTo(Math.sqrt(area * r), 16)
    const height = roundTo(width / r, 16)
    return { width, height }
}

// 生成数量
const COUNTS = [
    { id: 1, label: '1 Image' },
    { id: 2, label: '2 Images' },
    { id: 4, label: '4 Images' },
]

export function GeneratorOverlay({ layerId }: GeneratorOverlayProps) {
    const { layers, updateLayer, zoom, stagePos } = useCanvasStore()
    const layer = layers.find(l => l.id === layerId)

    const [prompt, setPrompt] = useState(layer?.genPrompt || '')
    const [selectedModel, setSelectedModel] = useState(IMAGE_MODELS[0])
    const [selectedRatio, setSelectedRatio] = useState(ASPECT_RATIOS[0])
    const [selectedResolution, setSelectedResolution] = useState(RESOLUTIONS[0])
    const [selectedCount, setSelectedCount] = useState(COUNTS[0])

    // UI States
    const [showModelPicker, setShowModelPicker] = useState(false)
    const [showRatioPopup, setShowRatioPopup] = useState(false)
    const [showResolutionPopup, setShowResolutionPopup] = useState(false)
    const [showRefImageMenu, setShowRefImageMenu] = useState(false)
    const [showCanvasImagePicker, setShowCanvasImagePicker] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [progress, setProgress] = useState(0)

    // Reference Image State
    const [referenceImage, setReferenceImage] = useState<string | null>(layer?.genReferenceImage || null)

    // Refs for positioning popups
    const cardRef = useRef<HTMLDivElement>(null)
    const modelButtonRef = useRef<HTMLButtonElement>(null)
    const ratioButtonRef = useRef<HTMLButtonElement>(null)
    const resButtonRef = useRef<HTMLButtonElement>(null)
    const refImageButtonRef = useRef<HTMLButtonElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 })

    if (!layer) return null

    const layerWidth = layer.width || 0
    const layerHeight = layer.height || 0

    // Calculate position
    const scaleX = layer.scaleX || 1
    const scaleY = layer.scaleY || 1
    const screenX = layer.x * zoom + stagePos.x
    const screenY = layer.y * zoom + stagePos.y
    const screenWidth = (layer.width || 0) * scaleX * zoom
    const screenHeight = (layer.height || 0) * scaleY * zoom

    // Helper to calculate popup position
    const calculatePopupPosition = (buttonRect: DOMRect, popupWidth: number) => {
        if (!cardRef.current) return { top: buttonRect.top, left: buttonRect.left }
        const cardRect = cardRef.current.getBoundingClientRect()
        const cardRight = cardRect.right
        let left = buttonRect.left
        if (left + popupWidth > cardRight) {
            left = cardRight - popupWidth
        }
        return { top: buttonRect.top, left }
    }

    const applyImageRatio = (ratio: (typeof ASPECT_RATIOS)[number], resolution = selectedResolution) => {
        const dims = calcImageDimensions(ratio, resolution.id)
        const currentWidth = layer.width || 0
        const currentHeight = layer.height || 0
        const nextX = layer.x + (currentWidth - dims.width) / 2
        const nextY = layer.y + (currentHeight - dims.height) / 2
        updateLayer(layerId, {
            width: dims.width,
            height: dims.height,
            x: nextX,
            y: nextY,
            genRatio: ratio.id,
            genResolution: resolution.id
        } as any)
    }

    useEffect(() => {
        if (!layer) return

        if (layer.genResolution) {
            const res = RESOLUTIONS.find(r => r.id === layer.genResolution)
            if (res) setSelectedResolution(res)
        }

        if (layer.genRatio) {
            const ratio = ASPECT_RATIOS.find(r => r.id === layer.genRatio)
            if (ratio) setSelectedRatio(ratio)
            return
        }

        if (layerWidth && layerHeight) {
            const currentRatio = layerWidth / layerHeight
            const closest = ASPECT_RATIOS.reduce((best, ratio) => {
                const r = ratio.width / ratio.height
                const diff = Math.abs(r - currentRatio)
                return diff < best.diff ? { ratio, diff } : best
            }, { ratio: ASPECT_RATIOS[0], diff: Number.POSITIVE_INFINITY })
            if (closest?.ratio) setSelectedRatio(closest.ratio)
        }
    }, [layerId, layerWidth, layerHeight, layer?.genRatio, layer?.genResolution])

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const reader = new FileReader()
            reader.onload = (ev) => {
                const result = ev.target?.result as string
                setReferenceImage(result)
                updateLayer(layerId, { genReferenceImage: result })
            }
            reader.readAsDataURL(file)
        }
    }

    const handleGenerate = async () => {
        if (!prompt || isGenerating) return

        setIsGenerating(true)
        setProgress(0)

        // Update layer status to generating
        updateLayer(layerId, {
            genStatus: 'generating',
            genPrompt: prompt,
            genModel: selectedModel.id,
            genRatio: selectedRatio.id,
            genResolution: selectedResolution.id
        } as any)

        // Fake progress for visual feedback
        const interval = setInterval(() => {
            setProgress(p => {
                if (p >= 90) return p
                return p + 10
            })
        }, 500)

        try {
            // Calculate dimensions based on resolution
            const { width, height } = calcImageDimensions(selectedRatio, selectedResolution.id)

            // Include reference image if selected
            const body: any = {
                prompt,
                model: selectedModel.id,
                aspectRatio: selectedRatio.id,
                width,
                height,
                quality: selectedResolution.id === '1k' ? 'standard' : 'hd',
            }

            if (referenceImage) {
                body.image = referenceImage
            }

            const res = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })

            if (!res.ok) throw new Error('Generation failed')

            const data = await res.json()

            const imageUrl = data.url || data.imageUrl
            if (imageUrl) {
                // Auto-set as reference image for "Editing" flow
                setReferenceImage(imageUrl)

                updateLayer(layerId, {
                    genStatus: 'success',
                    genResultImage: imageUrl,
                    genReferenceImage: imageUrl, // Save as reference for next generation
                    genPrompt: prompt,
                    genModel: selectedModel.name,
                    genRatio: selectedRatio.id,
                    genResolution: selectedResolution.id
                } as any)
            } else {
                console.error("No image URL in response", data)
                updateLayer(layerId, { genStatus: 'idle' } as any)
            }
        } catch (error: any) {
            console.error('Generation Error:', error)
            alert(error.message)
            updateLayer(layerId, { genStatus: 'idle' } as any)
        } finally {
            clearInterval(interval)
            setIsGenerating(false)
            setProgress(100)
        }
    }

    return (
        <>
            <div
                className="absolute z-50 pointer-events-none"
                style={{
                    left: `${screenX}px`,
                    top: `${screenY}px`,
                    width: `${screenWidth}px`,
                    height: `${screenHeight}px`
                }}
            >
                <div
                    ref={cardRef}
                    className="absolute pointer-events-auto bg-white/95 backdrop-blur-sm rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 flex flex-col transition-all duration-200"
                    style={{
                        left: 0,
                        top: screenHeight + 16,
                        width: `${screenWidth}px`
                    }}
                >
                {/* Reference Image Preview */}
                {referenceImage && (
                    <div className="px-5 pt-4 pb-0 flex items-start gap-3">
                        <div className="relative group">
                            <img
                                src={referenceImage}
                                className="w-16 h-16 rounded-lg object-cover border border-gray-200 shadow-sm"
                                alt="Ref"
                            />
                            <button
                                onClick={() => {
                                    setReferenceImage(null)
                                    updateLayer(layerId, { genReferenceImage: null })
                                }}
                                className="absolute -top-1.5 -right-1.5 bg-white rounded-full p-0.5 shadow-md border border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <X className="w-3 h-3 text-gray-500" />
                            </button>
                        </div>
                        <div className="flex-1 pt-1">
                            <div className="text-xs font-semibold text-blue-600 flex items-center gap-1.5">
                                <Eye className="w-3 h-3" />
                                Reference Image Active
                            </div>
                            <p className="text-[10px] text-gray-400 mt-1">Vision Agent will analyze this image for style and composition.</p>
                        </div>
                    </div>
                )}

                {/* Prompt Input */}
                <div className="px-5 pt-5 pb-3">
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="今天我们要创作什么..."
                        className="w-full bg-transparent text-gray-900 placeholder-gray-400 px-0 py-0 outline-none text-[15px] resize-none border-none leading-relaxed font-medium"
                        disabled={isGenerating}
                        rows={2}
                        style={{
                            minHeight: '64px',
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && e.metaKey) {
                                e.preventDefault()
                                handleGenerate()
                            }
                        }}
                    />
                </div>

                {/* Bottom Toolbar */}
                <div className="px-5 pb-5 flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                        {/* Model Selector */}
                        <div className="relative">
                            <button
                                ref={modelButtonRef}
                                onClick={() => {
                                    if (modelButtonRef.current) {
                                        const rect = modelButtonRef.current.getBoundingClientRect()
                                        const pos = calculatePopupPosition(rect, 240)
                                        setPopupPosition(pos)
                                    }
                                    setShowModelPicker(!showModelPicker)
                                }}
                                className="flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium text-[#2F3640] bg-gray-50 hover:bg-gray-100 border border-transparent rounded-lg transition-all"
                            >
                                <span>{selectedModel.icon}</span>
                                <span>{selectedModel.name}</span>
                                <ChevronDown className="w-3 h-3 text-gray-400" />
                            </button>
                        </div>

                        {/* Reference Image Button (Right of Model Selector) */}
                        <div className="relative">
                            <button
                                ref={refImageButtonRef}
                                onClick={() => {
                                    if (refImageButtonRef.current) {
                                        const rect = refImageButtonRef.current.getBoundingClientRect()
                                        const pos = calculatePopupPosition(rect, 200)
                                        setPopupPosition(pos)
                                    }
                                    setShowRefImageMenu(!showRefImageMenu)
                                }}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors border ${referenceImage ? 'bg-blue-50 text-blue-600 border-blue-200' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50 border-transparent hover:border-gray-200'}`}
                            >
                                <ImageIcon className="w-4 h-4" />
                            </button>
                            {/* Hidden Input for Upload */}
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                onChange={handleUpload}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Resolution Selector */}
                        <div className="relative">
                            <button
                                ref={resButtonRef}
                                onClick={() => {
                                    if (resButtonRef.current) {
                                        const rect = resButtonRef.current.getBoundingClientRect()
                                        const pos = calculatePopupPosition(rect, 180)
                                        setPopupPosition(pos)
                                    }
                                    setShowResolutionPopup(!showResolutionPopup)
                                }}
                                className="flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium text-[#2F3640] bg-transparent hover:bg-gray-50 border border-transparent hover:border-gray-200 rounded-lg transition-all"
                            >
                                <span>{selectedResolution.id.toUpperCase()}</span>
                                <ChevronDown className="w-3 h-3 text-gray-400" />
                            </button>
                        </div>

                        {/* Aspect Ratio Selector */}
                        <div className="relative">
                            <button
                                ref={ratioButtonRef}
                                onClick={() => {
                                    if (ratioButtonRef.current) {
                                        const rect = ratioButtonRef.current.getBoundingClientRect()
                                        const pos = calculatePopupPosition(rect, 280)
                                        setPopupPosition(pos)
                                    }
                                    setShowRatioPopup(!showRatioPopup)
                                }}
                                className="flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium text-[#2F3640] bg-transparent hover:bg-gray-50 border border-transparent hover:border-gray-200 rounded-lg transition-all"
                            >
                                <span>{selectedRatio.label}</span>
                                <ChevronDown className="w-3 h-3 text-gray-400" />
                            </button>
                        </div>

                        {/* Generate Button */}
                        <button
                            onClick={handleGenerate}
                            disabled={isGenerating || !prompt}
                            className={`h-9 px-4 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-all shadow-sm ${isGenerating || !prompt
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20'
                                }`}
                        >
                            {isGenerating ? (
                                <Loader2 className="w-4 h-4 text-white animate-spin" />
                            ) : (
                                <>
                                    <Zap className="w-3.5 h-3.5 fill-current" />
                                    <span>10</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Progress Bar */}
                {isGenerating && (
                    <div className="px-6 pb-4">
                        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-blue-500 transition-all duration-300 rounded-full"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
            </div>

            {/* --- Popups --- */}

            {/* Reference Image Menu */}
            {showRefImageMenu && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowRefImageMenu(false)} />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 py-1.5 z-50 w-56 overflow-hidden"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        <button
                            onClick={() => {
                                fileInputRef.current?.click()
                                setShowRefImageMenu(false)
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 transition-colors text-sm text-gray-700 font-medium"
                        >
                            <Upload className="w-4 h-4 text-gray-500" />
                            从本地上传图片
                        </button>
                        <button
                            onClick={() => {
                                setShowCanvasImagePicker(true)
                                setShowRefImageMenu(false)
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 transition-colors text-sm text-gray-700 font-medium border-t border-gray-50"
                        >
                            <Monitor className="w-4 h-4 text-gray-500" />
                            从画布选择
                        </button>
                    </div>
                </>
            )}

            {/* Canvas Image Picker */}
            {showCanvasImagePicker && (
                <>
                    <div className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]" onClick={() => setShowCanvasImagePicker(false)} />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 p-3 z-50 w-72"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        <div className="text-xs font-semibold text-gray-500 mb-2 px-1">Select from Canvas</div>
                        <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto custom-scrollbar p-1">
                            {layers.filter(l => l.type === 'image' && l.src).length > 0 ? (
                                layers.filter(l => l.type === 'image' && l.src).map(imgLayer => (
                                    <button
                                        key={imgLayer.id}
                                        onClick={() => {
                                            if (imgLayer.src) {
                                                setReferenceImage(imgLayer.src)
                                                updateLayer(layerId, { genReferenceImage: imgLayer.src })
                                            }
                                            setShowCanvasImagePicker(false)
                                        }}
                                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20 transition-all group"
                                    >
                                        <img src={imgLayer.src} className="w-full h-full object-cover" alt="Canvas Asset" />
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                                    </button>
                                ))
                            ) : (
                                <div className="col-span-3 py-6 text-center text-xs text-gray-400 bg-gray-50 rounded-lg dashed-border">
                                    No images on canvas
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Model Picker */}
            {showModelPicker && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowModelPicker(false)} />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-50 w-60"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        {IMAGE_MODELS.map(model => (
                            <button
                                key={model.id}
                                onClick={() => {
                                    setSelectedModel(model)
                                    setShowModelPicker(false)
                                }}
                                className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between transition-colors ${selectedModel.id === model.id ? 'bg-blue-50' : ''}`}
                            >
                                <div className="flex items-center gap-2">
                                    <span>{model.icon}</span>
                                    <span className="text-sm text-gray-900">{model.name}</span>
                                </div>
                                {model.badge && <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{model.badge}</span>}
                            </button>
                        ))}
                    </div>
                </>
            )}

            {/* Ratio Picker */}
            {showRatioPopup && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowRatioPopup(false)} />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50 w-72"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        <div className="text-xs text-gray-500 mb-3">Aspect Ratio</div>
                        <div className="grid grid-cols-3 gap-2">
                            {ASPECT_RATIOS.map(ratio => {
                                const Icon = ratio.icon
                                return (
                                    <button
                                        key={ratio.id}
                                        onClick={() => {
                                            setSelectedRatio(ratio)
                                            applyImageRatio(ratio, selectedResolution)
                                            setShowRatioPopup(false)
                                        }}
                                        className={`flex flex-col items-center justify-center gap-2 py-3 rounded-lg border-2 transition-all ${selectedRatio.id === ratio.id
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-200 hover:border-gray-300'
                                            }`}
                                    >
                                        <Icon className={`w-5 h-5 ${selectedRatio.id === ratio.id ? 'text-blue-500' : 'text-gray-600'}`} />
                                        <span className={`text-xs font-medium ${selectedRatio.id === ratio.id ? 'text-blue-500' : 'text-gray-700'}`}>
                                            {ratio.label}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </>
            )}

            {/* Resolution Picker */}
            {showResolutionPopup && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowResolutionPopup(false)} />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-50 w-48"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        {RESOLUTIONS.map(res => (
                            <button
                                key={res.id}
                                onClick={() => {
                                    setSelectedResolution(res)
                                    applyImageRatio(selectedRatio, res)
                                    setShowResolutionPopup(false)
                                }}
                                className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between transition-colors ${selectedResolution.id === res.id ? 'bg-blue-50' : ''}`}
                            >
                                <span className="text-sm text-gray-900">{res.label}</span>
                                {res.badge && <span className="text-[10px] text-blue-600 font-medium">{res.badge}</span>}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </>
    )
}
