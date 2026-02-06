"use client"

import React, { useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import {
    MoreHorizontal,
    Download,
    Eraser,
    Type,
    Expand,
    Sparkles,
    Image as ImageIcon,
    Merge
} from "lucide-react"
import { AIEditDialog } from "./ai-edit-dialog"
import { UpscaleDialog } from "./upscale-dialog"
import { ExtendDialog } from "./extend-dialog"

// Custom icons to match Lovart.ai design exactly
const HDIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="7" width="18" height="10" rx="2" />
        <text x="7.5" y="15" fontSize="6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="system-ui, -apple-system">HD</text>
    </svg>
)

const RemoveBgIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="2 2" />
        <path d="M4 4l16 16" strokeWidth="2.5" />
    </svg>
)

const MockupIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 4l3 3v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7l3-3" />
        <path d="M9 4a3 3 0 0 0 6 0" />
    </svg>
)

const EraseIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 21h10" />
        <path d="M5 11l9-9 5 5-9 9H5v-5z" />
    </svg>
)

const EditElementIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {/* 三层图层堆叠效果 */}
        <rect x="3" y="3" width="14" height="14" rx="2" opacity="0.3" />
        <rect x="5" y="5" width="14" height="14" rx="2" opacity="0.6" />
        <rect x="7" y="7" width="14" height="14" rx="2" />
    </svg>
)

const EditTextIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M9 9h6" />
        <path d="M12 9v6" />
    </svg>
)

const ExpandIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 3h6v6" />
        <path d="M9 21H3v-6" />
        <path d="M21 3l-7 7" />
        <path d="M3 21l7-7" />
    </svg>
)

interface ContextToolbarProps {
    x: number
    y: number
    layerName?: string
    layerWidth?: number
    layerHeight?: number
    screenWidth?: number
    screenHeight?: number
    screenX?: number
    screenY?: number
}

export function ContextToolbar({ x, y, layerName, layerWidth, layerHeight, screenWidth, screenHeight, screenX, screenY }: ContextToolbarProps) {
    const [isAIEditDialogOpen, setIsAIEditDialogOpen] = useState(false)
    const [isUpscaleDialogOpen, setIsUpscaleDialogOpen] = useState(false)
    const [isExtendDialogOpen, setIsExtendDialogOpen] = useState(false)
    const { selectedIds, removeBackground, mockupTargetId, mockupState, layers, isTextEditing, setIsExpanding } = useCanvasStore()

    if (selectedIds.length === 0) return null

    const selectedLayer = layers.find(l => l.id === selectedIds[0])
    const isVideo = selectedLayer?.type === 'video'

    // 🔥 Mockup 模式：只显示简化的工具栏
    const isInMockupMode = mockupTargetId === selectedIds[0] && (mockupState === 'ready' || mockupState === 'mockup_mode')
    const { isExpanding } = useCanvasStore()

    const handleRemoveBg = async () => {
        if (selectedIds.length > 0) {
            await removeBackground(selectedIds[0])
        }
    }

    const containerLeft = screenX ?? (x - (screenWidth || 0) / 2)
    const containerTop = screenY ?? y
    const containerWidth = screenWidth ?? 0
    const containerHeight = screenHeight ?? 0
    // Place meta pills just above the image, and keep toolbar clearly above them
    const metaOffsetY = -26
    const toolbarOffsetY = metaOffsetY - 60

    return (
        <>
            {/* Image-attached UI (top labels + toolbar) */}
            {!isUpscaleDialogOpen && !isExpanding && (
                <div
                    className="absolute pointer-events-none"
                    style={{
                        left: containerLeft,
                        top: containerTop,
                        width: containerWidth || undefined,
                        height: containerHeight || undefined
                    }}
                >
                    {/* Top-left: icon only (no filename) */}
                    <div
                        className="absolute flex items-center gap-1.5 text-xs text-gray-600 whitespace-nowrap z-40 animate-in fade-in slide-in-from-bottom-1 duration-200 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full shadow-sm pointer-events-none"
                        style={{
                            top: metaOffsetY,
                            left: 12,
                        }}
                    >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span className="font-medium text-[11px]">
                            {isInMockupMode ? 'Mockup' : (isVideo ? '视频' : '图片')}
                        </span>
                    </div>

                    {/* Top-right: dimensions */}
                    {layerWidth && layerHeight && (
                        <div
                            className="absolute text-xs text-gray-600 whitespace-nowrap z-40 animate-in fade-in slide-in-from-bottom-1 duration-200 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full shadow-sm pointer-events-none"
                            style={{
                                top: metaOffsetY,
                                right: 12,
                            }}
                        >
                            <span className="font-medium text-[11px]">{Math.round(layerWidth)} × {Math.round(layerHeight)}</span>
                        </div>
                    )}

                    {/* Main Toolbar */}
                    <div className="absolute left-1/2 flex justify-center" style={{ top: toolbarOffsetY, transform: 'translateX(-50%)' }}>
                        <div
                            className="bg-white rounded-[18px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-[#E2E5EA] px-2.5 py-1.5 flex items-center gap-0.5 z-[120] pointer-events-auto animate-in fade-in slide-in-from-bottom-2 duration-200 w-max"
                        >
                            {isInMockupMode ? (
                                // Mockup 模式：只显示 Mock up 和 栅格化
                                <>
                                    <ContextButton
                                        icon={MockupIcon}
                                        label="Mock up"
                                        onClick={() => {
                                            // 已经在 Mockup 模式，不做任何操作
                                        }}
                                    />
                                    <ContextButton
                                        icon={() => (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                                <path d="M3 9h18" />
                                                <path d="M9 21V9" />
                                            </svg>
                                        )}
                                        label="栅格化"
                                        onClick={() => {
                                            const {
                                                setMockupState,
                                                setMockupTargetId,
                                                setMockupElements,
                                                setMockupAppliedLayerId,
                                                setMockupDesignId,
                                                mockupAppliedLayerId,
                                                mockupDesignId,
                                                layers,
                                                updateLayer
                                            } = useCanvasStore.getState()

                                            // 如果已经应用了 Mockup，恢复原始图像
                                            if (mockupAppliedLayerId) {
                                                const appliedLayer = layers.find(l => l.id === mockupAppliedLayerId)
                                                if (appliedLayer && appliedLayer.mockupOriginalSrc) {
                                                    console.log('[Mockup] Restoring original image')
                                                    updateLayer(mockupAppliedLayerId, {
                                                        src: appliedLayer.mockupOriginalSrc,
                                                        mockupOriginalSrc: undefined
                                                    })
                                                }

                                                // 显示设计图层
                                                if (mockupDesignId) {
                                                    updateLayer(mockupDesignId, { visible: true })
                                                }
                                            }

                                            // 退出 Mockup 模式
                                            setMockupState('idle')
                                            setMockupTargetId(null)
                                            setMockupElements([])
                                            setMockupAppliedLayerId(null)
                                            setMockupDesignId(null)
                                            console.log('[Mockup] Exited Mockup mode and restored original image')
                                        }}
                                    />
                                </>
                            ) : (
                                // 正常模式：显示所有工具
                                <>
                                    {/* Merge Layers (Multiple Selection) */}
                                    {selectedIds.length > 1 && (
                                        <ContextButton
                                            icon={Merge}
                                            label="合并图层"
                                            onClick={() => {
                                                const { mergeLayers } = useCanvasStore.getState()
                                                mergeLayers(selectedIds)
                                            }}
                                        />
                                    )}

                                    {/* 放大 */}
                                    <ContextButton
                                        icon={HDIcon}
                                        label={isVideo ? "高清放大" : "放大"}
                                        onClick={() => setIsUpscaleDialogOpen(true)}
                                    />

                                    {/* 移除背景 */}
                                    <ContextButton icon={RemoveBgIcon} label="移除背景" onClick={handleRemoveBg} />

                                    {/* Image-specific AI tools */}
                                    {!isVideo && (
                                        <>
                                            {/* AI 编辑 */}
                                            <ContextButton
                                                icon={() => <Sparkles className="w-[18px] h-[18px]" strokeWidth={2} />}
                                                label="AI 编辑"
                                                onClick={() => setIsAIEditDialogOpen(true)}
                                            />

                                            {/* Mockup 按钮 */}
                                            <ContextButton
                                                icon={MockupIcon}
                                                label="Mockup"
                                                onClick={async () => {
                                                    if (selectedIds.length > 0) {
                                                        const {
                                                            setMockupTargetId,
                                                            setMockupState,
                                                            loadMockupElements,
                                                            updateLayer,
                                                            layers,
                                                            setMockupDepthData,
                                                            mockupAppliedLayerId,
                                                            applyMockup,
                                                            mockupDesignId
                                                        } = useCanvasStore.getState()

                                                        // 如果已经应用了 Mockup，点击"Mock up"按钮触发 AI 生成
                                                        if (mockupAppliedLayerId && mockupDesignId) {
                                                            console.log('[Mockup] Triggering AI generation...')
                                                            setMockupState('processing')
                                                            updateLayer(mockupAppliedLayerId, { genStatus: 'generating' })

                                                            // 调用 AI 生成 API
                                                            await applyMockup(mockupDesignId, mockupAppliedLayerId)

                                                            updateLayer(mockupAppliedLayerId, { genStatus: 'idle' })
                                                            return
                                                        }

                                                        // 首次点击：设置为 ready 状态，显示"拖动设计图到图片上"
                                                        setMockupTargetId(selectedIds[0])
                                                        setMockupState('ready')
                                                        updateLayer(selectedIds[0], { genStatus: 'idle' })

                                                        // 后台加载元素检测（不阻塞 UI）
                                                        loadMockupElements(selectedIds[0]).catch(err => {
                                                            console.warn('[Mockup] Element detection failed:', err)
                                                        })
                                                    }
                                                }}
                                            />

                                            {/* 擦除 */}
                                            <ContextButton
                                                icon={EraseIcon}
                                                label="擦除"
                                                onClick={() => {
                                                    const { setIsErasing } = useCanvasStore.getState()
                                                    setIsErasing(true)
                                                }}
                                            />

                                            {/* 编辑元素 */}
                                            <ContextButton
                                                icon={EditElementIcon}
                                                label="编辑元素"
                                                badge="New"
                                                onClick={() => {
                                                    const { explodeLayer } = useCanvasStore.getState()
                                                    if (selectedIds[0]) {
                                                        explodeLayer(selectedIds[0])
                                                    }
                                                }}
                                            />

                                            {/* 编辑文字 */}
                                            <ContextButton
                                                icon={EditTextIcon}
                                                label="编辑文字"
                                                isActive={isTextEditing}
                                                onClick={() => {
                                                    const { setIsTextEditing } = useCanvasStore.getState()
                                                    // Toggle state
                                                    setIsTextEditing(!isTextEditing)
                                                }}
                                            />

                                            <ContextButton
                                                icon={ExpandIcon}
                                                label="扩展"
                                                onClick={() => setIsExpanding(true)}
                                            />
                                        </>
                                    )}

                                    {/* 更多 */}
                                    <ContextButton icon={() => <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={2} />} label="更多" iconOnly />

                                    {/* 下载 */}
                                    <ContextButton
                                        icon={() => <Download className="w-[18px] h-[18px]" strokeWidth={2} />}
                                        label="下载"
                                        iconOnly
                                        onClick={() => {
                                            const { setTriggerDownload } = useCanvasStore.getState()
                                            setTriggerDownload()
                                        }}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <AIEditDialog
                isOpen={isAIEditDialogOpen}
                onClose={() => setIsAIEditDialogOpen(false)}
                selectedIds={selectedIds}
            />
            <UpscaleDialog
                isOpen={isUpscaleDialogOpen}
                onClose={() => setIsUpscaleDialogOpen(false)}
                layerId={selectedIds[0]}
            />
            <ExtendDialog
                isOpen={isExtendDialogOpen}
                onClose={() => setIsExtendDialogOpen(false)}
                layerId={selectedIds[0]}
            />
        </>
    )
}

interface ContextButtonProps {
    icon: React.FC
    label: string
    onClick?: () => void
    iconOnly?: boolean
    badge?: string
    isActive?: boolean
}

function ContextButton({ icon: Icon, label, onClick, iconOnly, badge, isActive }: ContextButtonProps) {
    return (
        <button
            onClick={onClick}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-all duration-150 group ${iconOnly ? 'px-2.5 py-1.5' : 'px-2.5 py-1 min-w-[56px]'} ${isActive ? 'text-[#2563EB] bg-[#EEF4FF] hover:bg-[#E6F0FF]' : 'text-[#3A3F45] hover:bg-[#F5F6F8]'}
                }`}
            title={label}
        >
            <div className="relative flex items-center justify-center">
                <Icon />
                {badge && (
                    <span className="absolute -top-1 -right-2.5 text-[8px] font-semibold text-[#2F76FF] whitespace-nowrap bg-white px-1 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08)] border border-[#D9E4FF]">
                        {badge}
                    </span>
                )}
            </div>
            {!iconOnly && (
                <span className="text-[10px] font-medium leading-tight whitespace-nowrap">{label}</span>
            )}
        </button>
    )
}

// Quick Edit Tab Button - Shown below the selection
export function QuickEditTab({ x, y, width }: { x: number, y: number, width?: number }) {
    const { layers, selectedIds, generativeFill, setIsQuickEditing, isExpanding } = useCanvasStore()
    const [isEditing, setIsEditing] = useState(false)
    const [inputValue, setInputValue] = useState("")
    const [isGenerating, setIsGenerating] = useState(false)

    const selectedLayer = layers.find(l => selectedIds.includes(l.id))
    const isBusy = selectedLayer?.genStatus === 'generating' || isGenerating

    const handleQuickEdit = async () => {
        if (!inputValue.trim() || !selectedLayer) return

        setIsGenerating(true)
        setIsQuickEditing(true)
        try {
            // Generate full mask (white = edit entire area)
            const width = selectedLayer.width || 512
            const height = selectedLayer.height || 512
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext('2d')

            if (ctx) {
                ctx.fillStyle = 'white'
                ctx.fillRect(0, 0, width, height)
                const maskData = canvas.toDataURL('image/png')

                await generativeFill(selectedLayer.id, maskData, inputValue)
            }

            setIsEditing(false)
            setIsQuickEditing(false)
            setInputValue("")
        } catch (e) {
            console.error("Quick edit failed:", e)
        } finally {
            setIsGenerating(false)
            setIsQuickEditing(false)
        }
    }

    const handleClose = () => {
        setIsEditing(false)
        setIsQuickEditing(false)
        setInputValue("")
    }

    // Close when clicking outside
    React.useEffect(() => {
        if (!isEditing) return

        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement
            // Check if click is outside the edit panel
            if (!target.closest('[data-quick-edit-panel]')) {
                handleClose()
            }
        }

        // Add a small delay to avoid immediate closure
        const timer = setTimeout(() => {
            document.addEventListener('mousedown', handleClickOutside)
        }, 100)

        return () => {
            clearTimeout(timer)
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [isEditing])

    if (!selectedLayer || selectedLayer.type !== 'image') return null
    if (isExpanding) return null

    return (
        <div
            className="absolute z-[100] pointer-events-auto h-fit"
            style={{
                top: y,
                left: x,
                transform: 'translateX(-50%)',
                width: width ? `${width}px` : '320px'
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
        >
            {isEditing ? (
                <div
                    data-quick-edit-panel
                    className="bg-white rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-gray-100 overflow-hidden"
                >
                    <textarea
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault()
                                handleQuickEdit()
                            }
                            if (e.key === 'Escape') handleClose()
                        }}
                        onKeyUp={(e) => e.stopPropagation()}
                        placeholder="Describe your edit here"
                        className="w-full resize-none border-none outline-none text-[14px] px-5 pt-4 pb-2 text-gray-900 placeholder:text-gray-300 min-h-[80px] leading-relaxed"
                        autoFocus
                    />
                    <div className="flex items-center justify-end px-4 pb-4 pt-0">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleQuickEdit();
                            }}
                            disabled={isBusy || !inputValue.trim()}
                            className="flex items-center gap-2 bg-[#6B7280] hover:bg-[#4B5563] disabled:bg-gray-200 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-[13px] font-medium transition-colors shadow-sm"
                        >
                            {isBusy ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    <span className="font-medium">运行</span>
                                    <Sparkles className="w-3.5 h-3.5" strokeWidth={2.5} />
                                    <span className="text-[13px] font-medium">10</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsEditing(true);
                        setIsQuickEditing(true);
                    }}
                    className="bg-white border border-gray-100 shadow-[0_4px_12px_rgb(0,0,0,0.08)] px-4 py-1.5 rounded-xl text-[11px] font-bold text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 group"
                >
                    <Sparkles className="w-3.5 h-3.5 text-gray-500" />
                    <span>快捷编辑</span>
                </button>
            )}
        </div>
    )
}
