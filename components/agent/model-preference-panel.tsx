"use client"

import { X, Check } from 'lucide-react'
import { useState } from 'react'
import { useAgentStore } from '@/lib/store/agent-store'
import { useI18n } from '@/lib/i18n'

interface ModelOption {
    id: string
    name: string
    descriptionKey: string
    speed: string
    category: 'image' | 'video' | '3d'
}


const MODEL_OPTIONS: ModelOption[] = [
    // Image Models (Gemini Preferred)
    { id: 'gemini-2.5-flash-image', name: 'Gemini 3 Pro Image', descriptionKey: 'model.geminiFlashImageDesc', speed: '15s', category: 'image' },

    // Zaiwen Models (Pinned)
    { id: 'zaiwen-nano-banana', name: 'Nano Banana Pro 4K', descriptionKey: 'model.nanoBananaDesc', speed: '30s', category: 'image' },
    { id: 'zaiwen-seedream', name: 'Seedream 4.0 Pro', descriptionKey: 'model.seedreamDesc', speed: '20s', category: 'image' },
    { id: 'zaiwen-flux', name: 'FLUX.2 Pro', descriptionKey: 'model.fluxDesc', speed: '30s', category: 'image' },

    { id: 'alibaba-qwen-max', name: 'Qwen Image Max', descriptionKey: 'model.qwenImageMaxDesc', speed: '10s', category: 'image' },
    { id: 'volcengine-doubao', name: 'Doubao Seedream 5.0', descriptionKey: 'model.doubaoSeedreamDesc', speed: '15s', category: 'image' },
    { id: 'kling-image-o1', name: 'Kling Omni-Image', descriptionKey: 'model.klingImageO1Desc', speed: '25s', category: 'image' },
    { id: 'kling-multi-image2image', name: 'Kling Multi-Ref', descriptionKey: 'model.klingMultiRefDesc', speed: '22s', category: 'image' },
    { id: 'kling-v2-1', name: 'Kling V2.1', descriptionKey: 'model.klingV21Desc', speed: '20s', category: 'image' },
    { id: 'kling-v2', name: 'Kling V2', descriptionKey: 'model.klingV2Desc', speed: '18s', category: 'image' },
    { id: 'kling-v1-5', name: 'Kling V1.5', descriptionKey: 'model.klingV15Desc', speed: '15s', category: 'image' },

    // Video Models
    { id: 'kling-video-o1', name: 'Kling Omni-Video', descriptionKey: 'model.klingVideoO1Desc', speed: '60s', category: 'video' },
    { id: 'volcengine-doubao-video', name: 'Doubao Seedance 1.5 Pro', descriptionKey: 'model.doubaoVideoDesc', speed: '300s', category: 'video' },
    { id: 'veo-3.1', name: 'Veo 3.1', descriptionKey: 'model.veo31Desc', speed: '180s', category: 'video' },
    { id: 'sora-2-pro', name: 'Sora 2', descriptionKey: 'model.sora2ProDesc', speed: '180s', category: 'video' },
    { id: 'veo-3.1-fast', name: 'Veo 3.1 Fast', descriptionKey: 'model.veo31FastDesc', speed: '60s', category: 'video' },
    { id: 'volcengine-doubao-video-2', name: 'Doubao Seedance 2.0', descriptionKey: 'model.doubaoVideo2Desc', speed: '180s', category: 'video' },
    { id: 'kling-v2-6', name: 'Kling V2.6', descriptionKey: 'model.klingV26Desc', speed: '300s', category: 'video' },
    { id: 'kling-v2-5-turbo', name: 'Kling V2.5 Turbo', descriptionKey: 'model.klingV25TurboDesc', speed: '180s', category: 'video' },
    { id: 'kling-v2-1-master', name: 'Kling V2.1 Master', descriptionKey: 'model.klingV21MasterDesc', speed: '180s', category: 'video' },

    // 3D Models
    { id: 'volcengine-doubao-3d', name: 'Doubao Seed3D 1.0', descriptionKey: 'model.doubao3dDesc', speed: '180s', category: '3d' }
]

type TabType = 'image' | 'video' | '3d'

export function ModelPreferencePanel({ isOpen, onClose, side = 'top' }: { isOpen: boolean; onClose: () => void; side?: 'top' | 'bottom' }) {
    const [activeTab, setActiveTab] = useState<TabType>('image')
    const { selectedModel, setSelectedModel, autoModelSelection, toggleAutoModelSelection } = useAgentStore()
    const { locale, t } = useI18n()

    if (!isOpen) return null

    const filteredModels = MODEL_OPTIONS.filter(m => m.category === activeTab)

    // Get description based on locale
    const getModelDescription = (descriptionKey: string) => {
        return t(descriptionKey as any)
    }

    return (
        <>
            <div
                className="fixed inset-0 z-[60]"
                onClick={onClose}
            />
            <div className={`absolute ${side === 'top' ? 'bottom-full mb-4' : 'top-full mt-4'} right-0 w-[360px] bg-white rounded-2xl shadow-xl border border-gray-200 z-[70] overflow-hidden animate-in fade-in ${side === 'top' ? 'slide-in-from-bottom-2' : 'slide-in-from-top-2'} duration-200 flex flex-col max-h-[480px]`}>
                {/* Header - Fixed */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
                    <span className="font-semibold text-gray-900 text-base">{t('model.models')}</span>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500 font-medium">{t('model.auto')}</span>
                        <button
                            onClick={toggleAutoModelSelection}
                            className={`w-9 h-5 rounded-full relative transition-colors ${autoModelSelection ? 'bg-gray-900' : 'bg-gray-200'}`}
                        >
                            <span className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${autoModelSelection ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                    </div>
                </div>

                {/* Tabs - Segmented Control */}
                <div className="px-4 pt-3 pb-1 flex-shrink-0">
                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        {(['image', 'video', '3d'] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 py-1.5 text-sm font-medium transition-all rounded-md ${activeTab === tab
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Model List - Scrollable */}
                <div className="p-2 flex-1 overflow-y-auto min-h-[0]">
                    <p className="text-xs font-medium text-gray-400 px-3 py-2 uppercase tracking-wide">{t(`modelTab.${activeTab}` as any)}</p>
                    <div className="flex flex-col gap-1">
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
                                    className={`w-full px-3 py-3 rounded-xl text-left hover:bg-gray-50 flex items-start gap-3 transition-colors group ${autoModelSelection
                                        ? 'opacity-50 cursor-not-allowed'
                                        : isSelected
                                            ? 'bg-gray-50'
                                            : ''
                                        }`}
                                >
                                    {/* Custom Model Icon based on name/id */}
                                    <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-xl">
                                        {model.category === 'image' ? (model.id.includes('flux') ? '🎨' : model.id.includes('qwen') ? '🤖' : '✨') :
                                            model.category === 'video' ? '🎬' : '📦'}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-gray-900 truncate pr-2">{model.name}</span>
                                            {isSelected && !autoModelSelection && (
                                                <div className="bg-black text-white rounded-full p-0.5">
                                                    <Check className="w-3 h-3" strokeWidth={3} />
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{getModelDescription(model.descriptionKey)}</p>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className="text-[10px] font-medium bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-xs">{model.speed}</span>
                                            {isGemini && (
                                                <span className="text-[10px] font-medium bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded">Default</span>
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
