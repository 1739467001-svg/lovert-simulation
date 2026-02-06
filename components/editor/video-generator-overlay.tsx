"use client"

import { useState, useEffect, useRef } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import {
    Loader2,
    ChevronDown,
    Plus,
    Monitor,
    Smartphone,
    Square
} from 'lucide-react'

interface VideoGeneratorOverlayProps {
    layerId: string
}

// 视频模型列表
const VIDEO_MODELS = [
    { id: 'kling-video-o1', name: 'Kling O1', badge: '最强推荐' },
    { id: 'kling-v2-6', name: 'Kling 2.6', badge: '高清' },
    { id: 'kling-v2-5-turbo', name: 'Kling 2.5 Turbo', badge: '快速' },
    { id: 'veo-3.1', name: 'Veo 3.1', badge: 'Google' },
    { id: 'veo-3.1-fast', name: 'Veo 3.1 Fast', badge: 'Google' },
    { id: 'sora-2-pro', name: 'Sora 2 Pro', badge: 'OpenAI' },
    { id: 'volcengine-doubao-video', name: 'Doubao Seedance 2.0', badge: '最新版' },
]

// 视频比例选项
const ASPECT_RATIOS = [
    { id: '16:9', label: '16:9', icon: Monitor, width: 1920, height: 1080 },
    { id: '9:16', label: '9:16', icon: Smartphone, width: 1080, height: 1920 },
    { id: '1:1', label: '1:1', icon: Square, width: 1080, height: 1080 },
]

// 时长选项
const DURATIONS = [
    { id: '5', label: '5s' },
    { id: '10', label: '10s' },
]

// 生成模式
const MODES = [
    { id: 'std', label: 'std' },
    { id: 'pro', label: 'pro' },
]

// 输出类型
const OUTPUT_TYPES = [
    { id: 'image', label: '图像' },
    { id: 'video', label: '视频' },
]

export function VideoGeneratorOverlay({ layerId }: VideoGeneratorOverlayProps) {
    const { layers, updateLayer, zoom, stagePos } = useCanvasStore()
    const layer = layers.find(l => l.id === layerId)

    const [prompt, setPrompt] = useState('')
    const [selectedModel, setSelectedModel] = useState(VIDEO_MODELS[5]) // Kling 2.6
    const [selectedRatio, setSelectedRatio] = useState(ASPECT_RATIOS[0])
    const [selectedDuration, setSelectedDuration] = useState(DURATIONS[0])
    const [selectedMode, setSelectedMode] = useState(MODES[1]) // 默认 pro
    const [selectedOutputType, setSelectedOutputType] = useState(OUTPUT_TYPES[1]) // 默认视频
    const [showModelPicker, setShowModelPicker] = useState(false)
    const [showModePopup, setShowModePopup] = useState(false)
    const [showSizePopup, setShowSizePopup] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [progress, setProgress] = useState(0)

    const [activeTab, setActiveTab] = useState<'frame' | 'motion' | null>('frame') // 默认选中首尾帧

    // 按钮引用
    const modelButtonRef = useRef<HTMLButtonElement>(null)
    const configButtonRef = useRef<HTMLButtonElement>(null)
    const cardRef = useRef<HTMLDivElement>(null)

    // 弹窗位置
    const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 })

    if (!layer) return null

    const layerWidth = layer.width || 0
    const layerHeight = layer.height || 0

    // 计算屏幕坐标（考虑缩放和平移）
    const scaleX = layer.scaleX || 1
    const scaleY = layer.scaleY || 1
    const screenX = layer.x * zoom + stagePos.x
    const screenY = layer.y * zoom + stagePos.y
    const screenWidth = (layer.width || 0) * scaleX * zoom
    const screenHeight = (layer.height || 0) * scaleY * zoom

    // 计算弹窗位置，确保不超出卡片右边界
    const calculatePopupPosition = (buttonRect: DOMRect, popupWidth: number) => {
        if (!cardRef.current) return { top: buttonRect.top, left: buttonRect.left }

        const cardRect = cardRef.current.getBoundingClientRect()
        const cardRight = cardRect.right

        let left = buttonRect.left
        // 如果弹窗会超出卡片右边界，则向左调整
        if (left + popupWidth > cardRight) {
            left = cardRight - popupWidth
        }

        return { top: buttonRect.top, left }
    }

    const applyVideoRatio = (ratio: (typeof ASPECT_RATIOS)[number]) => {
        const currentWidth = layer.width || 0
        const currentHeight = layer.height || 0
        const nextX = layer.x + (currentWidth - ratio.width) / 2
        const nextY = layer.y + (currentHeight - ratio.height) / 2
        updateLayer(layerId, {
            width: ratio.width,
            height: ratio.height,
            x: nextX,
            y: nextY,
            genRatio: ratio.id
        } as any)
    }

    useEffect(() => {
        if (!layer) return

        // Legacy frames created with 1000x1000 should default to 16:9 (1920x1080)
        if (layerWidth === 1000 && layerHeight === 1000) {
            applyVideoRatio(ASPECT_RATIOS[0])
            return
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
    }, [layerId, layerWidth, layerHeight, layer?.genRatio])

    // 生成视频
    const handleGenerate = async () => {
        if (!prompt) {
            alert('请输入提示词')
            return
        }

        setIsGenerating(true)
        setProgress(0)
        updateLayer(layerId, { genStatus: 'generating' })

        try {
            // 模拟进度
            const progressInterval = setInterval(() => {
                setProgress(prev => Math.min(prev + 1, 95))
            }, 1000)

            // 调用视频生成 API
            const response = await fetch('/api/generate/kling-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt,
                    model: selectedModel.id,
                    aspectRatio: selectedRatio.id,
                    duration: selectedDuration.id,
                    mode: selectedMode.id,
                    addAudio: true,
                })
            })

            clearInterval(progressInterval)

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || '视频生成失败')
            }

            const data = await response.json()
            setProgress(100)

            // 更新图层为视频
            updateLayer(layerId, {
                type: 'video',
                src: data.videoUrl,
                genStatus: 'success',
                genPrompt: prompt,
                genModel: selectedModel.name,
                width: selectedRatio.width,
                height: selectedRatio.height,
                videoDuration: selectedDuration.id,
            })

            console.log('视频生成成功:', data.videoUrl)
        } catch (error: any) {
            console.error('视频生成失败:', error)
            updateLayer(layerId, { genStatus: 'idle' })
            alert(`视频生成失败: ${error.message}`)
        } finally {
            setIsGenerating(false)
            setProgress(0)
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
                    {/* 提示词输入区域 */}
                    <div className="px-5 pt-5 pb-3">
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="今天我们要创作什么..."
                            className="w-full bg-transparent text-gray-900 placeholder-gray-400 px-0 py-0 outline-none text-[15px] resize-none border-none leading-relaxed font-medium"
                            disabled={isGenerating}
                            rows={2}
                            style={{
                                minHeight: '56px',
                                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.metaKey) {
                                    e.preventDefault()
                                    handleGenerate()
                                }
                            }}
                        />

                        {/* 首帧/尾帧按钮 - 根据 Tab 切换显示 */}
                        {activeTab === 'frame' ? (
                            <div className="relative h-[80px] mt-2 mb-2 ml-1 w-[160px] group cursor-pointer">
                                {/* 尾帧 (Last Frame) - Stacked underneath -> Slides right */}
                                <div className="absolute left-0 top-0 z-0 transition-all duration-300 ease-out 
                                          group-hover:left-[80px] group-hover:top-0 group-hover:rotate-0 
                                          left-4 top-1 rotate-[6deg]">
                                    <button className="flex flex-col items-center justify-center w-[72px] h-[72px] rounded-lg bg-white/95 border-[0.5px] border-[#C1C5CC] shadow-[0_4px_20px_rgba(0,0,0,0.07),0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#F0F0F0] hover:border-[#147DFF] transition-colors duration-200">
                                        <Plus className="w-5 h-5 text-[#A8A8A8] hover:text-[#525252] mb-0.5 transition-colors" />
                                        <span className="text-[10px] text-[#A8A8A8] hover:text-[#525252] font-medium transition-colors">尾帧</span>
                                    </button>
                                </div>
                                {/* 首帧 (First Frame) - On top -> Stays left */}
                                <div className="absolute left-0 top-0 z-10 transition-all duration-300 ease-out 
                                          group-hover:rotate-0 
                                          rotate-[-4deg]">
                                    <button className="flex flex-col items-center justify-center w-[72px] h-[72px] rounded-lg bg-white/95 border-[0.5px] border-[#C1C5CC] shadow-[0_4px_20px_rgba(0,0,0,0.07),0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#F0F0F0] hover:border-[#147DFF] transition-colors duration-200">
                                        <Plus className="w-5 h-5 text-[#A8A8A8] hover:text-[#525252] mb-0.5 transition-colors" />
                                        <span className="text-[10px] text-[#A8A8A8] hover:text-[#525252] font-medium transition-colors">首帧</span>
                                    </button>
                                </div>
                            </div>
                        ) : activeTab === 'motion' ? (
                            <div className="flex items-center gap-3 mt-2 mb-2">
                                <button className="flex flex-col items-center justify-center w-[72px] h-[72px] rounded-lg bg-white/95 border-[0.5px] border-[#C1C5CC] shadow-[0_4px_20px_rgba(0,0,0,0.07),0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#F0F0F0] hover:border-[#147DFF] transition-colors duration-200">
                                    <Plus className="w-5 h-5 text-[#A8A8A8] hover:text-[#525252] mb-0.5 transition-colors" />
                                    <span className="text-[10px] text-[#A8A8A8] hover:text-[#525252] font-medium transition-colors">视频</span>
                                </button>
                                <button className="flex flex-col items-center justify-center w-[72px] h-[72px] rounded-lg bg-white/95 border-[0.5px] border-[#C1C5CC] shadow-[0_4px_20px_rgba(0,0,0,0.07),0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#F0F0F0] hover:border-[#147DFF] transition-colors duration-200">
                                    <Plus className="w-5 h-5 text-[#A8A8A8] hover:text-[#525252] mb-0.5 transition-colors" />
                                    <span className="text-[10px] text-[#A8A8A8] hover:text-[#525252] font-medium transition-colors">图片</span>
                                </button>
                            </div>
                        ) : null}
                    </div>

                    {/* 底部操作栏 */}
                    <div className="px-5 pb-5 flex items-center justify-between pt-2">
                        {/* 左侧：功能按钮 */}
                        <div className="flex items-center gap-1">
                            <div className="flex items-center p-0.5 rounded-full">
                                <button
                                    onClick={() => setActiveTab(activeTab === 'frame' ? null : 'frame')}
                                    className={`px-3 h-8 text-[13px] font-medium rounded-full transition-all border ${activeTab === 'frame'
                                        ? 'bg-white border-gray-200 text-[#2F3640] shadow-sm'
                                        : 'bg-transparent border-transparent text-[#2F3640] hover:bg-gray-50'
                                        }`}
                                >
                                    首尾帧
                                </button>
                                <button
                                    onClick={() => {
                                        const newActiveTab = activeTab === 'motion' ? null : 'motion'
                                        setActiveTab(newActiveTab)
                                    }}
                                    className={`px-3 h-8 text-[13px] font-medium rounded-full transition-all border ${activeTab === 'motion'
                                        ? 'bg-white border-gray-200 text-[#2F3640] shadow-sm'
                                        : 'bg-transparent border-transparent text-[#2F3640] hover:bg-gray-50'
                                        }`}
                                >
                                    动作控制
                                </button>
                            </div>

                            {/* 模型选择器 */}
                            <div className="relative ml-2">
                                <button
                                    ref={modelButtonRef}
                                    onClick={() => {
                                        if (modelButtonRef.current) {
                                            const rect = modelButtonRef.current.getBoundingClientRect()
                                            const pos = calculatePopupPosition(rect, 256)
                                            setPopupPosition(pos)
                                        }
                                        setShowModelPicker(!showModelPicker)
                                    }}
                                    className="flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium text-[#2F3640] bg-transparent hover:bg-gray-50 border border-transparent hover:border-gray-200 rounded-lg transition-all"
                                >
                                    <span>{selectedModel.name}</span>
                                    <ChevronDown className="w-3 h-3 text-gray-400" />
                                </button>
                            </div>
                        </div>

                        {/* 右侧：配置和生成按钮 */}
                        <div className="flex items-center gap-3">
                            <button
                                ref={configButtonRef}
                                onClick={() => {
                                    if (configButtonRef.current) {
                                        const rect = configButtonRef.current.getBoundingClientRect()
                                        const popupWidth = activeTab === 'motion' ? 256 : 288
                                        const pos = calculatePopupPosition(rect, popupWidth)
                                        setPopupPosition(pos)
                                    }
                                    if (activeTab === 'motion') {
                                        setShowModePopup(!showModePopup)
                                    } else {
                                        setShowSizePopup(!showSizePopup)
                                    }
                                }}
                                className="text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors flex items-center gap-1"
                            >
                                {activeTab === 'motion'
                                    ? `${selectedOutputType.label} · ${selectedMode.label}`
                                    : `${selectedRatio.label} · ${selectedDuration.label}`
                                }
                                <ChevronDown className="w-3 h-3 opacity-50" />
                            </button>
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
                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
                                        </svg>
                                        <span>49</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* 进度条 */}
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

            {/* 模型选择器弹窗 - 在按钮正上方显示 */}
            {showModelPicker && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowModelPicker(false)}
                    />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-50 w-64"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        {VIDEO_MODELS.map(model => (
                            <button
                                key={model.id}
                                onClick={() => {
                                    setSelectedModel(model)
                                    setShowModelPicker(false)
                                }}
                                className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between transition-colors ${selectedModel.id === model.id ? 'bg-blue-50' : ''
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <svg className="w-4 h-4 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="12" cy="12" r="3" />
                                        <path d="M12 1v6m0 6v6m9-9h-6m-6 0H3" />
                                    </svg>
                                    <span className="text-sm text-gray-900">{model.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {model.badge && (
                                        <span className="text-xs text-blue-500">{model.badge}</span>
                                    )}
                                    {selectedModel.id === model.id && (
                                        <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </>
            )}

            {/* 模式选择弹窗 - 在按钮正上方显示 */}
            {showModePopup && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => {
                            setShowModePopup(false)
                        }}
                    />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50 w-64"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        <div className="mb-3">
                            <div className="text-xs text-gray-500 mb-2">mode</div>
                            <div className="flex gap-2">
                                {MODES.map(mode => (
                                    <button
                                        key={mode.id}
                                        onClick={() => setSelectedMode(mode)}
                                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedMode.id === mode.id
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {mode.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 mb-2">人物朝向</div>
                            <div className="flex gap-2">
                                {OUTPUT_TYPES.map(type => (
                                    <button
                                        key={type.id}
                                        onClick={() => setSelectedOutputType(type)}
                                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedOutputType.id === type.id
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {type.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* 尺寸和时长选择弹窗 - 在按钮正上方显示 */}
            {showSizePopup && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowSizePopup(false)}
                    />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50 w-72"
                        style={{
                            left: `${popupPosition.left}px`,
                            top: `${popupPosition.top - 10}px`,
                            transform: 'translateY(-100%)'
                        }}
                    >
                        <div className="mb-4">
                            <div className="text-xs text-gray-500 mb-3">Size</div>
                            <div className="grid grid-cols-3 gap-2">
                                {ASPECT_RATIOS.map(ratio => {
                                    const Icon = ratio.icon
                                    return (
                                        <button
                                            key={ratio.id}
                                            onClick={() => {
                                                setSelectedRatio(ratio)
                                                applyVideoRatio(ratio)
                                                setShowSizePopup(false)
                                            }}
                                            className={`flex flex-col items-center justify-center gap-2 py-3 rounded-lg border-2 transition-all ${selectedRatio.id === ratio.id
                                                ? 'border-blue-500 bg-blue-50'
                                                : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                        >
                                            <Icon className={`w-5 h-5 ${selectedRatio.id === ratio.id ? 'text-blue-500' : 'text-gray-600'
                                                }`} />
                                            <span className={`text-xs font-medium ${selectedRatio.id === ratio.id ? 'text-blue-500' : 'text-gray-700'
                                                }`}>{ratio.label}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 mb-3">Duration</div>
                            <div className="flex gap-2">
                                {DURATIONS.map(duration => (
                                    <button
                                        key={duration.id}
                                        onClick={() => setSelectedDuration(duration)}
                                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedDuration.id === duration.id
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {duration.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </>
    )
}
