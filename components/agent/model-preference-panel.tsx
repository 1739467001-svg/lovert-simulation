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
    { id: 'gemini-3-pro-image-preview', name: 'Gemini 3 Pro Image', description: 'Google Gemini 3 Pro - 高质量图像生成', speed: '15s', category: 'image' },
    { id: 'alibaba-qwen-max', name: 'Qwen Image Max', description: 'Alibaba\'s most professional design model.', speed: '10s', category: 'image' },
    { id: 'volcengine-doubao', name: 'Doubao Seedream', description: 'Doubao Seedream - 火山引擎绘图', speed: '15s', category: 'image' },

    // Video Models
    { id: 'volcengine-doubao-video', name: 'Doubao Seedance', description: 'Doubao-Seedance - AI视频生成', speed: '45s', category: 'video' },

    // 3D Models
    { id: 'volcengine-doubao-3d', name: 'Doubao Seed3D', description: 'Doubao-Seed3D - 图像转3D', speed: '30s', category: '3d' }
]

type TabType = 'image' | 'video' | '3d'

export function ModelPreferencePanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const [activeTab, setActiveTab] = useState<TabType>('image')
    const { selectedModel, setSelectedModel } = useAgentStore()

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
                                className={`w-full flex items-start gap-3 p-3 rounded-lg border transition-all text-left ${isSelected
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
                                        {isSelected && (
                                            <svg className="w-4 h-4 text-[#147DFF]" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 mb-1">{model.description}</p>
                                    <span className="text-[10px] text-gray-400">{model.speed}</span>
                                </div>
                            </button>
                        )
                    })}
                </div>

                {/* Auto Switch Toggle */}
                <div className="px-4 py-3 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-600">自动</span>
                        <button className="w-10 h-5 bg-gray-200 rounded-full relative transition-colors">
                            <span className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform" />
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}
