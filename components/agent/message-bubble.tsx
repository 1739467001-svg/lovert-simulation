"use client"

import { AgentType } from '@/lib/agent/personas'
import { AgentAvatar } from './agent-avatar'
import { Lightbulb, Loader2, Download } from 'lucide-react'
import { CollapsibleStep, ImageGallery, FeatureList, ModelTag } from './collapsible-step'

// Types for streaming messages
export interface StreamStep {
    step: 'thinking' | 'understanding' | 'searching' | 'gallery' | 'analysis' | 'generating' | 'complete' | 'error'
    title?: string
    content?: string
    features?: string[]
    images?: string[]
    imageUrl?: string
    modelName?: string
    isCollapsible?: boolean
    isExpanded?: boolean
    isLoading?: boolean
}

interface MessageBubbleProps {
    role: 'user' | 'agent'
    content?: string
    type?: 'text' | 'reasoning' | 'gallery' | 'image' | 'stream'
    agentType?: AgentType
    images?: string[]
    timestamp?: string
    isThinking?: boolean
    // For streaming messages
    streamSteps?: StreamStep[]
}

export function MessageBubble({
    role,
    content,
    type = 'text',
    agentType = AgentType.COCO,
    images,
    timestamp,
    isThinking,
    streamSteps
}: MessageBubbleProps) {

    if (role === 'user') {
        return (
            <div className="flex flex-row-reverse mb-4">
                <div className="max-w-[90%]">
                    <div className="p-4 rounded-[20px] bg-[#F7F7F7] text-[#333333] text-sm leading-relaxed shadow-sm">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-1">
                            {/* User uploaded images as "Pills" */}
                            {images && images.length > 0 && (
                                <>
                                    {images.map((img, idx) => (
                                        <div
                                            key={idx}
                                            className="inline-flex items-center gap-2 bg-white border border-gray-200 rounded-lg pl-1.5 pr-2.5 py-1.5 shadow-sm shrink-0"
                                        >
                                            <div className="w-8 h-6 rounded-[4px] overflow-hidden border border-gray-100 flex-shrink-0">
                                                <img
                                                    src={img}
                                                    alt="preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <span className="text-[13px] font-medium text-gray-600">image</span>
                                        </div>
                                    ))}
                                </>
                            )}
                            <span>{content}</span>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Stream message type - renders multiple steps progressively
    if (type === 'stream' && streamSteps) {
        return (
            <div className="w-full">
                <div className="space-y-3">
                    {timestamp && (
                        <span className="text-[10px] text-gray-400 block mb-1">{timestamp}</span>
                    )}

                    {streamSteps.map((step, idx) => (
                        <StreamStepRenderer key={idx} step={step} />
                    ))}
                </div>
            </div>
        )
    }

    // Agent messages (legacy types)
    return (
        <div className="w-full">
            <div className="space-y-2">
                {timestamp && (
                    <span className="text-[10px] text-gray-400 block mb-1">{timestamp}</span>
                )}

                {/* Text Message */}
                {type === 'text' && (
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                        {content}
                        {isThinking && (
                            <div className="flex items-center gap-2 mt-2 text-gray-400 text-xs font-medium">
                                <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
                                <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse delay-75" />
                                <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse delay-150" />
                                <span className="ml-1">Thinking...</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Reasoning Message */}
                {type === 'reasoning' && (
                    <div className="text-sm text-gray-600 leading-relaxed">
                        {content}
                    </div>
                )}

                {/* Gallery Message */}
                {type === 'gallery' && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 px-1">
                            <Lightbulb className="w-4 h-4 text-orange-500" />
                            <span className="text-xs font-bold text-gray-900">{content}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {images?.map((img, idx) => (
                                <div
                                    key={idx}
                                    className="aspect-square bg-gray-100 rounded-lg overflow-hidden relative group cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                                >
                                    <img
                                        src={img}
                                        className="w-full h-full object-cover"
                                        alt={`Reference ${idx + 1}`}
                                        loading="lazy"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Image Message */}
                {type === 'image' && images && (
                    <div className="space-y-4">
                        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm group relative overflow-hidden">
                            <div className="relative">
                                <img
                                    src={images[0]}
                                    className="w-full rounded-lg"
                                    alt="Generated"
                                    loading="lazy"
                                />
                                {/* Download Button Overlay */}
                                <div className="absolute inset-0 flex items-end justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-t from-black/20 to-transparent">
                                    <button
                                        onClick={() => handleDownload(images[0], 'lovart-design.png')}
                                        className="w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white text-gray-800 rounded-lg shadow-lg transition-all"
                                        title="下载图片"
                                    >
                                        <Download className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                        {content && (
                            <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed px-1">
                                {content}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

// Helper to download image
const handleDownload = async (url: string, filename: string) => {
    try {
        const response = await fetch(url)
        const blob = await response.blob()
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(link.href)
    } catch (error) {
        console.error('Download failed:', error)
    }
}

// Component to render individual stream steps
function StreamStepRenderer({ step }: { step: StreamStep }) {
    switch (step.step) {
        case 'thinking':
            return (
                <div className="text-sm text-gray-700 leading-relaxed">
                    {step.content}
                    {step.isLoading && (
                        <span className="inline-flex items-center gap-1 ml-2 text-blue-500">
                            <Loader2 className="w-3 h-3 animate-spin" />
                        </span>
                    )}
                </div>
            )

        case 'understanding':
            return (
                <div className="text-sm text-gray-700 leading-relaxed">
                    {step.content}
                </div>
            )

        case 'searching':
            return (
                <CollapsibleStep
                    title={step.title || '收集图片灵感'}
                    isExpanded={step.isExpanded}
                    isLoading={step.isLoading}
                />
            )

        case 'gallery':
            return (
                <CollapsibleStep
                    title={step.title || '搜索参考图片'}
                    isExpanded={true}
                >
                    {step.images && step.images.length > 0 && (
                        <ImageGallery images={step.images} />
                    )}
                </CollapsibleStep>
            )

        case 'analysis':
            return (
                <div className="space-y-3">
                    <FeatureList
                        intro={step.content}
                        features={step.features || []}
                    />
                </div>
            )

        case 'generating':
            return (
                <div className="space-y-2">
                    <p className="text-sm text-gray-700">{step.content}</p>
                    {step.modelName && <ModelTag modelName={step.modelName} />}
                </div>
            )

        case 'complete':
            return (
                <div className="space-y-4">
                    {step.modelName && <ModelTag modelName={step.modelName} />}
                    {step.title && (
                        <h4 className="font-semibold text-gray-900">{step.title}</h4>
                    )}

                    {/* Image Result */}
                    {step.imageUrl && (
                        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm group relative overflow-hidden">
                            <div className="relative">
                                <img
                                    src={step.imageUrl}
                                    className="w-full rounded-lg"
                                    alt="Generated design"
                                    loading="lazy"
                                />
                                {/* Download Overlay */}
                                <div className="absolute inset-0 flex items-end justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-t from-black/20 to-transparent">
                                    <button
                                        onClick={() => handleDownload(step.imageUrl!, 'lovart-design.png')}
                                        className="w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white text-gray-800 rounded-lg shadow-lg transition-all"
                                        title="下载图片"
                                    >
                                        <Download className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Video Result */}
                    {step.videoUrl && (
                        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm">
                            <video
                                src={step.videoUrl}
                                controls
                                className="w-full rounded-lg"
                                playsInline
                            />
                            <div className="flex justify-end mt-2">
                                <button
                                    onClick={() => handleDownload(step.videoUrl!, 'lovart-video.mp4')}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    下载视频
                                </button>
                            </div>
                        </div>
                    )}

                    {/* 3D Model Result */}
                    {step.modelUrl && (
                        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-medium text-gray-900">3D 模型已生成</h4>
                                    <p className="text-xs text-gray-500 truncate">{step.modelUrl.split('/').pop() || 'model.glb'}</p>
                                </div>
                                <button
                                    onClick={() => handleDownload(step.modelUrl!, 'lovart-model.glb')}
                                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    下载模型
                                </button>
                            </div>
                        </div>
                    )}

                    {step.content && (
                        <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                            {step.content}
                        </div>
                    )}
                </div>
            )

        case 'error':
            return (
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
                    {step.content || '处理过程中出现错误'}
                </div>
            )

        default:
            return null
    }
}
