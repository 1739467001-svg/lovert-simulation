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

export function ModelPreferencePanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const [activeTab, setActiveTab] = useState<TabType>('image')
    const { selectedModel, setSelectedModel, autoModelSelection, toggleAutoModelSelection } = useAgentStore()

    if (!isOpen) return null

    const filteredModels = MODEL_OPTIONS.filter(m => m.category === activeTab)

    return (
        <>
            <div
                className="fixed inset-0 z-40"
                onClick={onClose}
            />
            <div className="absolute bottom-full right-0 mb-2 w-[320px] bg-white rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 z-50 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <h3 className="font-semibold text-sm text-gray-900">模型偏好</h3>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-1 px-4 py-3 border-b border-gray-100">
                    <button
                        onClick={() => setActiveTab('image')}
                        className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${activeTab === 'image'
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        Image
                    </button>
                    <button
                        onClick={() => setActiveTab('video')}
                        className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${activeTab === 'video'
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        Video
                    </button>
                    <button
                        onClick={() => setActiveTab('3d')}
                        className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${activeTab === '3d'
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        3D
                    </button>
                </div>

                {/* Model List */}
                <div className="max-h-[400px] overflow-y-auto p-3 space-y-2">
                    {filteredModels.map((model) => {
                        const isSelected = selectedModel === model.id

                        return (
                            <button
                                key={model.id}
                                onClick={() => {
                                    setSelectedModel(model.id)
                                    onClose()
                                }}
                                disabled={autoModelSelection}
                                className={`w-full flex items-start gap-3 p-3 rounded-lg border transition-all text-left ${autoModelSelection
                                    ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50'
                                    : isSelected
                                        ? 'border-[#147DFF] bg-[#E6F2FF]'
                                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 shrink-0 flex items-center justify-center">
                                    <span className="text-white text-xs font-bold">
                                        {model.name.charAt(0)}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-semibold text-sm text-gray-900">{model.name}</span>
                                        {isSelected && !autoModelSelection && (
                                            <svg className="w-4 h-4 text-[#147DFF]" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 mb-2">{model.description}</p>
                                    <span className="inline-block px-2 py-0.5 text-[11px] font-medium text-[#FF4D4F] border border-[#FF4D4F] rounded">{model.speed}</span>
                                </div>
                            </button>
                        )
                    })}
                </div>

                {/* Auto Switch Toggle */}
                <div className="px-4 py-3 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <span className="text-xs font-medium text-gray-700">自动选择模型</span>
                            <span className="text-[10px] text-gray-400">AI 自动选择最合适的模型</span>
                        </div>
                        <button
                            onClick={toggleAutoModelSelection}
                            className={`w-10 h-5 rounded-full relative transition-colors ${autoModelSelection ? 'bg-[#147DFF]' : 'bg-gray-200'
                                }`}
                        >
                            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${autoModelSelection ? 'left-[22px]' : 'left-0.5'
                                }`} />
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}
