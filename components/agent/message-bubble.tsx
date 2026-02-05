"use client"

import React from 'react'
import { AgentType } from '@/lib/agent/personas-v3'
import { AgentAvatar } from './agent-avatar'
import { Lightbulb, Loader2, Download, RotateCcw, Copy, Check } from 'lucide-react'
import { CollapsibleStep, ImageGallery, FeatureList, ModelTag } from './collapsible-step'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useI18n } from '@/lib/i18n'


// Types for streaming messages
export interface StreamStep {
    step: 'thinking' | 'understanding' | 'searching' | 'gallery' | 'analysis' | 'generating' | 'complete' | 'error'
    title?: string
    content?: string
    features?: string[]
    images?: string[]
    imageUrl?: string
    videoUrl?: string
    modelUrl?: string
    modelName?: string
    isCollapsible?: boolean
    isExpanded?: boolean
    isLoading?: boolean
    estimatedTime?: number  // 预计时间（秒）
    startTime?: number      // 开始时间戳
    projectId?: string      // 对话 ID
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
    // User message actions
    onRetry?: (content: string, images?: string[], messageIndex?: number) => void
    onCopy?: (content: string) => void
    messageIndex?: number // Index for rollback support
}

export function MessageBubble({
    role,
    content,
    type = 'text',
    agentType = AgentType.COCO,
    images,
    timestamp,
    isThinking,
    streamSteps,
    onRetry,
    onCopy,
    messageIndex
}: MessageBubbleProps) {
    const [copied, setCopied] = React.useState(false)
    const { t } = useI18n()

    // Get localized text
    const getText = (key: string) => {
        return t(`message.${key}` as any)
    }

    const handleCopy = () => {
        if (content) {
            navigator.clipboard.writeText(content)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
            onCopy?.(content)
        }
    }

    const handleRetry = () => {
        if (content || (images && images.length > 0)) {
            onRetry?.(content || '', images, messageIndex)
        }
    }

    if (role === 'user') {
        return (
            <div className="flex flex-row-reverse mb-4 group">
                <div className="max-w-[90%]">
                    <div className="p-4 rounded-[20px] bg-[#F7F7F7] text-[#333333] text-sm leading-relaxed shadow-sm relative">
                        {/* User uploaded images as "Pills" - 显示在前面，与文本在同一行 */}
                        {images && images.length > 0 && (
                            <>
                                {images.map((img, idx) => (
                                    <span
                                        key={idx}
                                        className="inline-flex items-center gap-1 bg-white border border-gray-200 rounded px-1.5 py-0.5 shadow-sm mr-1.5 align-middle"
                                    >
                                        <span className="w-4 h-4 rounded-sm overflow-hidden border border-gray-100 inline-block">
                                            <img
                                                src={img}
                                                alt="preview"
                                                className="w-full h-full object-cover"
                                            />
                                        </span>
                                        <span className="text-xs font-medium text-gray-600">image</span>
                                    </span>
                                ))}
                            </>
                        )}
                        {/* 文本内容 - 紧跟在图片后面 */}
                        {content && <span>{content}</span>}
                    </div>
                    {/* Action buttons - 悬停时显示 */}
                    <div className="flex justify-end gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                            onClick={handleRetry}
                            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title={getText('resend')}
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>{getText('retry')}</span>
                        </button>
                        <button
                            onClick={handleCopy}
                            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-md transition-colors"
                            title={getText('copyContent')}
                        >
                            {copied ? (
                                <>
                                    <Check className="w-3 h-3" />
                                    <span>{getText('copied')}</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3 h-3" />
                                    <span>{getText('copy')}</span>
                                </>
                            )}
                        </button>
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
                    <div className="text-gray-700 text-sm leading-relaxed prose prose-sm max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {content || ''}
                        </ReactMarkdown>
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
                    <div className="text-sm text-gray-600 leading-relaxed prose prose-sm max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {content || ''}
                        </ReactMarkdown>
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
                                        title={getText('downloadImage')}
                                    >
                                        <Download className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                        {content && (
                            <div className="text-sm text-gray-700 leading-relaxed px-1 prose prose-sm max-w-none">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {content}
                                </ReactMarkdown>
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
    const { t } = useI18n()

    // Get localized text
    const getText = (key: string) => {
        return t(`message.${key}` as any)
    }

    switch (step.step) {
        case 'thinking':
            return (
                <div className="text-sm text-gray-700 leading-relaxed prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {step.content || ''}
                    </ReactMarkdown>
                    {step.isLoading && (
                        <span className="inline-flex items-center gap-1 ml-2 text-blue-500">
                            <Loader2 className="w-3 h-3 animate-spin" />
                        </span>
                    )}
                </div>
            )

        case 'understanding':
            return (
                <div className="text-sm text-gray-700 leading-relaxed prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {step.content || ''}
                    </ReactMarkdown>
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
            return <GeneratingPlaceholder step={step} />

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
                                        title={getText('downloadImage')}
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
                                    {getText('downloadVideo')}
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
                                    <h4 className="text-sm font-medium text-gray-900">{getText('modelGenerated')}</h4>
                                    <p className="text-xs text-gray-500 truncate">{step.modelUrl.split('/').pop() || 'model.glb'}</p>
                                </div>
                                <button
                                    onClick={() => handleDownload(step.modelUrl!, 'lovart-model.glb')}
                                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    {getText('downloadModel')}
                                </button>
                            </div>
                        </div>
                    )}

                    {step.content && (
                        <div className="text-sm text-gray-700 leading-relaxed prose prose-sm max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {step.content}
                            </ReactMarkdown>
                        </div>
                    )}

                    {/* 对话 ID 显示 */}
                    {step.projectId && (
                        <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                            <span className="text-[10px] text-gray-400">{getText('conversationId')}:</span>
                            <code className="text-[10px] text-gray-500 bg-gray-50 px-2 py-1 rounded font-mono select-all">
                                {step.projectId}
                            </code>
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(step.projectId!)
                                    // 可以添加一个 toast 提示
                                }}
                                className="text-[10px] text-blue-500 hover:text-blue-600 transition-colors"
                                title={getText('copyId')}
                            >
                                {getText('copy')}
                            </button>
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

// 生成中占位符组件 - 支持动态时间
function GeneratingPlaceholder({ step }: { step: StreamStep }) {
    const [elapsedTime, setElapsedTime] = React.useState(0)
    const { t } = useI18n()

    // Get localized text
    const getText = (key: string) => {
        return t(`message.${key}` as any)
    }

    React.useEffect(() => {
        const timer = setInterval(() => {
            setElapsedTime(prev => prev + 1)
        }, 1000)

        return () => clearInterval(timer)
    }, [])

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    const estimatedTime = step.estimatedTime || 120 // 默认 2 分钟
    const estimatedMins = Math.ceil(estimatedTime / 60)

    // 判断是否是视频生成
    const isVideo = step.content?.includes('视频') || step.content?.includes('video') || step.modelName?.toLowerCase().includes('video') || step.modelName?.toLowerCase().includes('seedance')
    const is3D = step.content?.includes('3D') || step.content?.includes('3d') || step.modelName?.toLowerCase().includes('3d')

    // 根据类型选择图标和文案
    const icon = isVideo ? (
        <svg className="w-8 h-8 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
    ) : is3D ? (
        <svg className="w-8 h-8 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
    ) : (
        <svg className="w-8 h-8 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
        </svg>
    )

    const title = isVideo ? getText('videoGenerating') : is3D ? getText('modelGenerating') : getText('imageGenerating')
    const subtitle = isVideo ? `${getText('usingModel')} ${step.modelName || 'video model'} ${getText('generatingVideo')}` :
        is3D ? `${getText('usingModel')} ${step.modelName || '3D model'} ${getText('generating3d')}` :
            `${getText('usingModel')} ${step.modelName || 'image model'} ${getText('generatingVideo')}`

    return (
        <div className="space-y-3">
            <p className="text-sm text-gray-700">{step.content}</p>
            {step.modelName && <ModelTag modelName={step.modelName} />}

            {/* 生成中占位符 - 参考设计图效果 */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="aspect-square bg-gradient-to-br from-gray-50 via-gray-100 to-gray-50 relative flex items-center justify-center">
                    {/* 闪烁动画背景 */}
                    <div className="absolute inset-0 animate-shimmer"
                        style={{
                            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                            backgroundSize: '200% 100%'
                        }}
                    />

                    {/* 中心内容 */}
                    <div className="relative z-10 text-center px-6">
                        {/* 图标 */}
                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg">
                            {icon}
                        </div>

                        {/* 文字信息 */}
                        <div className="space-y-2">
                            <p className="text-base font-semibold text-gray-900">{title}</p>
                            <p className="text-sm text-gray-600">{subtitle}</p>
                        </div>
                    </div>
                </div>

                {/* 底部进度条和时间 */}
                <div className="px-4 py-3 bg-gray-50/80 backdrop-blur-sm border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-gray-600 flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            {subtitle}
                        </span>
                        <span className="text-gray-500 font-medium">
                            {formatTime(elapsedTime)} / {estimatedMins}分钟
                        </span>
                    </div>

                    {/* 进度条 */}
                    <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 rounded-full animate-progress"
                            style={{
                                backgroundSize: '200% 100%'
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}
