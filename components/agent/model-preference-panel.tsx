"use client"

import { X } from 'lucide-react'
import { useState } from 'react'
import { useAgentStore } from '@/lib/store/agent-store'

interface ModelOption {
    id: string
    name: string
    description: string
    speed: string
    category: 'image' | 'video' | '3d'
}

const MODEL_OPTIONS: ModelOption[] = [
    // Image Models (Gemini Preferred)
    { id: 'gemini-2.5-flash-image', name: 'Gemini 3 Pro Image', description: 'Google Gemini 3 Pro - 高质量图像生成', speed: '15s', category: 'image' },

    // Zaiwen Models (Pinned)
    { id: 'zaiwen-nano-banana', name: 'Nano Banana Pro 4K', description: '最高质量图像生成，支持4K精细画质 - 在问 AI', speed: '30s', category: 'image' },
    { id: 'zaiwen-seedream', name: 'Seedream 4.0 Pro', description: 'Seedream 4.0 最新版 - 电影级视觉效果 - 在问 AI', speed: '20s', category: 'image' },
    { id: 'zaiwen-flux', name: 'FLUX.2 Pro', description: 'FLUX 系列顶级模型 - 极致写实与构图 - 在问 AI', speed: '30s', category: 'image' },

    { id: 'alibaba-qwen-max', name: 'Qwen Image Max', description: 'Alibaba\'s most professional design model.', speed: '10s', category: 'image' },
    { id: 'volcengine-doubao', name: 'Doubao Seedream 5.0', description: 'Doubao-Seedream 5.0 最新版 - 火山引擎绘图', speed: '15s', category: 'image' },
    { id: 'kling-image-o1', name: 'Kling Omni-Image', description: '可灵 Omni-Image (O1) - 多模态智能生成', speed: '25s', category: 'image' },
    { id: 'kling-multi-image2image', name: 'Kling Multi-Ref', description: '可灵多图参考生图 - 最多4张主体图', speed: '22s', category: 'image' },
    { id: 'kling-v2-1', name: 'Kling V2.1', description: '可灵 V2.1 - 最新版本', speed: '20s', category: 'image' },
    { id: 'kling-v2', name: 'Kling V2', description: '可灵 V2 - 高质量生成', speed: '18s', category: 'image' },
    { id: 'kling-v1-5', name: 'Kling V1.5', description: '可灵 V1.5 - 支持角色参考', speed: '15s', category: 'image' },

    // Video Models
    { id: 'kling-video-o1', name: 'Kling Omni-Video', description: '可灵 Omni-Video (O1) - 多模态视频生成', speed: '60s', category: 'video' },
    { id: 'volcengine-doubao-video', name: 'Doubao Seedance 1.5 Pro', description: 'Doubao-Seedance 1.5 Pro 最新版 - 有声视频生成', speed: '300s', category: 'video' },
    { id: 'veo-3.1', name: 'Veo 3.1', description: 'Google 最新 Veo 3.1 视频模型 - 在问 AI', speed: '180s', category: 'video' },
    { id: 'sora-2-pro', name: 'Sora 2', description: 'OpenAI 最新 Sora 2 视频模型 - 在问 AI', speed: '180s', category: 'video' },
    { id: 'veo-3.1-fast', name: 'Veo 3.1 Fast', description: 'Google Veo 3.1 极速版 - 在问 AI', speed: '60s', category: 'video' },
    { id: 'volcengine-doubao-video-2', name: 'Doubao Seedance 2.0', description: '字节跳动最新视频模型', speed: '180s', category: 'video' },
    { id: 'kling-v2-6', name: 'Kling V2.6', description: '可灵 V2.6 - 文生视频（支持声音）', speed: '300s', category: 'video' },
    { id: 'kling-v2-5-turbo', name: 'Kling V2.5 Turbo', description: '可灵 V2.5 Turbo - 快速文生视频', speed: '180s', category: 'video' },
    { id: 'kling-v2-1-master', name: 'Kling V2.1 Master', description: '可灵 V2.1 Master - 高质量文生视频', speed: '180s', category: 'video' },

    // 3D Models
    { id: 'volcengine-doubao-3d', name: 'Doubao Seed3D 1.0', description: 'Doubao-Seed3D 1.0 最新版 - 图像转3D', speed: '180s', category: '3d' }
]

type TabType = 'image' | 'video' | '3d'

export function ModelPreferencePanel({ isOpen, onClose, side = 'top' }: { isOpen: boolean; onClose: () => void; side?: 'top' | 'bottom' }) {
    const [activeTab, setActiveTab] = useState<TabType>('image')
    const { selectedModel, setSelectedModel, autoModelSelection, toggleAutoModelSelection } = useAgentStore()

    if (!isOpen) return null

    const filteredModels = MODEL_OPTIONS.filter(m => m.category === activeTab)

    return (
        <>
            <div
                className="fixed inset-0 z-[60]"
                onClick={onClose}
            />
            <div className={`absolute ${side === 'top' ? 'bottom-full mb-4' : 'top-full mt-4'} right-0 w-[340px] bg-white rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-gray-100 z-[70] overflow-hidden animate-in fade-in ${side === 'top' ? 'slide-in-from-bottom-2' : 'slide-in-from-top-2'} duration-200`}>
                {/* Header with Auto Toggle */}
                <div className="flex items-center justify-between px-5 py-4">
                    <h3 className="font-bold text-[15px] text-gray-900">模型偏好</h3>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">自动</span>
                        <button
                            onClick={toggleAutoModelSelection}
                            className={`w-9 h-5 rounded-full relative transition-colors ${autoModelSelection ? 'bg-black' : 'bg-gray-200'
                                }`}
                        >
                            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${autoModelSelection ? 'left-[18px]' : 'left-0.5'
                                }`} />
                        </button>
                    </div>
                </div>

                {/* Pill Tabs */}
                <div className="px-4 pb-4">
                    <div className="flex p-1 bg-gray-100 rounded-xl">
                        {(['image', 'video', '3d'] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeTab === tab
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Model List */}
                <div className="max-h-[310px] overflow-y-auto pb-4 custom-scrollbar">

                    <div className="px-2 space-y-1">
                        {filteredModels.map((model) => {
                            const isSelected = selectedModel === model.id
                            const isGemini = model.id === 'gemini-2.5-flash-image'

                            return (
                                <button
                                    key={model.id}
                                    onClick={() => {
                                        setSelectedModel(model.id)
                                        if (!autoModelSelection) onClose()
                                    }}
                                    disabled={autoModelSelection}
                                    className={`w-full flex items-start gap-3 p-3 rounded-xl transition-colors text-left group ${autoModelSelection
                                        ? 'opacity-50 cursor-not-allowed'
                                        : isSelected
                                            ? 'bg-gray-50'
                                            : 'hover:bg-gray-50'
                                        }`}
                                >
                                    {/* Custom Model Icon based on name/id */}
                                    <div className="w-8 h-8 rounded-lg bg-gray-100 shrink-0 flex items-center justify-center">
                                        {isGemini ? (
                                            <svg className="w-5 h-5 text-gray-900" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 2L14.5 9.5H22L16 14L18.5 21.5L12 17L5.5 21.5L8 14L2 9.5H9.5L12 2Z" />
                                            </svg>
                                        ) : (
                                            <div className="flex flex-col gap-0.5">
                                                <div className="w-3 h-0.5 bg-gray-900" />
                                                <div className="w-3 h-0.5 bg-gray-900 opacity-60" />
                                                <div className="w-3 h-0.5 bg-gray-900 opacity-30" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <div className="flex items-center gap-1.5 mb-0.5">
                                            <span className="font-bold text-sm text-gray-900 truncate">{model.name}</span>
                                            {isGemini && (
                                                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-500 text-[10px] font-bold whitespace-nowrap">默认模型</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-400 leading-snug line-clamp-2 mb-2">{model.description}</p>
                                        <div className="flex items-center justify-between">
                                            <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-gray-500 bg-gray-100 rounded leading-none shrink-0">{model.speed}</span>
                                            {isSelected && !autoModelSelection && (
                                                <div className="w-4 h-4 rounded bg-black flex items-center justify-center">
                                                    <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>
        </>
    )
}
