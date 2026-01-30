"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sparkles, Upload, Loader2, Zap, X, ChevronDown, Eye } from "lucide-react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState, useEffect } from "react"

interface GeneratorOverlayProps {
    layerId: string
}

const MODELS = [
    { id: 'nano-banana-pro', name: 'Nano Banana Pro', icon: '🍌', speed: '20s' },
    { id: 'gpt-image-1.5', name: 'GPT Image 1.5', icon: '🤖', speed: '120s' },
    { id: 'flux-2-max', name: 'Flux.2 Max', icon: '⚡', speed: '10s' },
]

export function GeneratorOverlay({ layerId }: GeneratorOverlayProps) {
    const { layers, updateLayer } = useCanvasStore()
    const layer = layers.find(l => l.id === layerId)

    const [prompt, setPrompt] = useState(layer?.genPrompt || "")
    const [showModelPicker, setShowModelPicker] = useState(false)
    const [selectedModel, setSelectedModel] = useState(MODELS[0])
    const [analysisStatus, setAnalysisStatus] = useState<'idle' | 'analyzing' | 'done'>('idle')
    const [analysisResult, setAnalysisResult] = useState<string | null>(null)

    if (!layer) return null

    const handleGenerate = () => {
        updateLayer(layerId, { genStatus: 'generating', genPrompt: prompt, genModel: selectedModel.name })

        setTimeout(() => {
            updateLayer(layerId, {
                genStatus: 'success',
                genResultImage: `https://picsum.photos/${Math.round(layer.width || 512)}/${Math.round(layer.height || 512)}?random=${Math.random()}`
            })
        }, 3000)
    }

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const reader = new FileReader()
            reader.onload = (ev) => {
                updateLayer(layerId, { genReferenceImage: ev.target?.result as string })
                // Trigger Vision Analysis
                setAnalysisStatus('analyzing')
                setAnalysisResult(null)

                // Simulate analysis delay
                setTimeout(() => {
                    setAnalysisStatus('done')
                    // Mock analysis result based on random selection
                    const mockResults = [
                        "Blue elephant logo, flat design style",
                        "Tech startup branding, minimalist",
                        "Colorful abstract illustration",
                        "Product photography, white background"
                    ]
                    setAnalysisResult(mockResults[Math.floor(Math.random() * mockResults.length)])
                }, 2000)
            }
            reader.readAsDataURL(file)
        }
    }

    return (
        <div
            className="absolute z-50 bg-white rounded-xl shadow-2xl border border-blue-100 p-3 flex flex-col gap-3 w-[420px]"
            style={{
                left: layer.x + (layer.width || 0) / 2 - 210,
                top: layer.y + (layer.height || 0) + 20
            }}
        >
            {/* Header with Model Picker */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                    <Zap className="w-3 h-3 text-[#ccff00]" />
                    Vision Agent
                </span>

                {/* Model Selector Dropdown */}
                <div className="relative">
                    <button
                        onClick={() => setShowModelPicker(!showModelPicker)}
                        className="flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full hover:bg-blue-100 transition-colors"
                    >
                        <span>{selectedModel.icon}</span>
                        <span>{selectedModel.name}</span>
                        <ChevronDown className="w-3 h-3" />
                    </button>

                    {showModelPicker && (
                        <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-xl w-56 py-1 z-50">
                            <div className="px-3 py-2 border-b border-gray-100">
                                <p className="text-xs font-bold text-gray-500 uppercase">Model Preference</p>
                            </div>
                            {MODELS.map(model => (
                                <button
                                    key={model.id}
                                    onClick={() => {
                                        setSelectedModel(model)
                                        setShowModelPicker(false)
                                        updateLayer(layerId, { genModel: model.name })
                                    }}
                                    className={`w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center justify-between ${selectedModel.id === model.id ? 'bg-blue-50' : ''}`}
                                >
                                    <div className="flex items-center gap-2">
                                        <span>{model.icon}</span>
                                        <span className="text-sm font-medium">{model.name}</span>
                                    </div>
                                    <span className="text-xs text-gray-400">{model.speed}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Vision Analysis Result */}
            {layer.genReferenceImage && (
                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-100">
                    <img src={layer.genReferenceImage} className="w-10 h-10 rounded object-cover border" alt="Reference" />
                    <div className="flex-1">
                        <p className="text-xs font-medium text-gray-700 flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            Reference Uploaded
                        </p>
                        {analysisStatus === 'analyzing' ? (
                            <p className="text-[10px] text-blue-500 flex items-center gap-1">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Analyzing image...
                            </p>
                        ) : analysisResult ? (
                            <p className="text-[10px] text-green-600">✓ {analysisResult}</p>
                        ) : (
                            <p className="text-[10px] text-gray-500">Ready for generation</p>
                        )}
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => {
                        updateLayer(layerId, { genReferenceImage: null })
                        setAnalysisStatus('idle')
                        setAnalysisResult(null)
                    }}>
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            )}

            {/* Prompt Input */}
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <Input
                        value={prompt}
                        onChange={(e) => {
                            setPrompt(e.target.value)
                            updateLayer(layerId, { genPrompt: e.target.value })
                        }}
                        placeholder={layer.genReferenceImage ? "Describe changes to this image..." : "Describe what to imagine..."}
                        className="pr-8 text-sm h-10"
                    />
                    <label className="absolute right-2 top-2 cursor-pointer text-gray-400 hover:text-gray-600">
                        <Upload className="w-5 h-5" />
                        <input type="file" className="hidden" accept="image/*" onChange={handleUpload} />
                    </label>
                </div>
                <Button
                    onClick={handleGenerate}
                    disabled={layer.genStatus === 'generating' || analysisStatus === 'analyzing'}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4"
                >
                    {layer.genStatus === 'generating' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                </Button>
            </div>
        </div>
    )
}
