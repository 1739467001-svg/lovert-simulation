"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState, useRef, useEffect } from "react"
import {
    Download,
    ChevronDown,
    Layers,
    Copy,
    AlignLeft,
    AlignCenter,
    AlignRight,
    AlignStartVertical,
    AlignCenterVertical,
    AlignEndVertical,
    ArrowLeftRight,
    ArrowUpDown,
    LayoutGrid
} from "lucide-react"

// Icons for the toolbar
const GroupIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
        <path d="M10 6h4M6 10v4M18 10v4M10 18h4" strokeDasharray="2 2" />
    </svg>
)

const MergeIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M9 12h6M12 9v6" />
    </svg>
)

interface LayerToolbarProps {
    x: number
    y: number
}

export function LayerToolbar({ x, y }: LayerToolbarProps) {
    const { selectedIds, layers, updateLayer } = useCanvasStore()
    const [alignDropdownOpen, setAlignDropdownOpen] = useState(false)
    const [distributeDropdownOpen, setDistributeDropdownOpen] = useState(false)
    const alignRef = useRef<HTMLDivElement>(null)
    const distributeRef = useRef<HTMLDivElement>(null)

    // Check if we have multiple layers selected (for exploded layers)
    const selectedLayers = layers.filter(l => selectedIds.includes(l.id))
    const hasMultipleLayers = selectedLayers.length > 1
    // Don't show toolbar if any layer is still generating
    const isAnyGenerating = selectedLayers.some(l => l.genStatus === 'generating')

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (alignRef.current && !alignRef.current.contains(e.target as Node)) {
                setAlignDropdownOpen(false)
            }
            if (distributeRef.current && !distributeRef.current.contains(e.target as Node)) {
                setDistributeDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Alignment functions
    const alignLayers = (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
        if (selectedLayers.length < 2) return

        const bounds = selectedLayers.reduce((acc, layer) => ({
            minX: Math.min(acc.minX, layer.x),
            maxX: Math.max(acc.maxX, layer.x + (layer.width || 0)),
            minY: Math.min(acc.minY, layer.y),
            maxY: Math.max(acc.maxY, layer.y + (layer.height || 0))
        }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity })

        selectedLayers.forEach(layer => {
            let newX = layer.x
            let newY = layer.y

            switch (alignment) {
                case 'left':
                    newX = bounds.minX
                    break
                case 'center':
                    newX = bounds.minX + (bounds.maxX - bounds.minX) / 2 - (layer.width || 0) / 2
                    break
                case 'right':
                    newX = bounds.maxX - (layer.width || 0)
                    break
                case 'top':
                    newY = bounds.minY
                    break
                case 'middle':
                    newY = bounds.minY + (bounds.maxY - bounds.minY) / 2 - (layer.height || 0) / 2
                    break
                case 'bottom':
                    newY = bounds.maxY - (layer.height || 0)
                    break
            }

            updateLayer(layer.id, { x: newX, y: newY })
        })

        setAlignDropdownOpen(false)
    }

    // Distribution functions
    const distributeLayers = (type: 'horizontal' | 'vertical' | 'auto') => {
        if (selectedLayers.length < 3) return

        const sortedByX = [...selectedLayers].sort((a, b) => a.x - b.x)
        const sortedByY = [...selectedLayers].sort((a, b) => a.y - b.y)

        if (type === 'horizontal' || type === 'auto') {
            const totalWidth = sortedByX.reduce((sum, l) => sum + (l.width || 0), 0)
            const startX = sortedByX[0].x
            const endX = sortedByX[sortedByX.length - 1].x + (sortedByX[sortedByX.length - 1].width || 0)
            const availableSpace = endX - startX - totalWidth
            const gap = availableSpace / (sortedByX.length - 1)

            let currentX = startX
            sortedByX.forEach((layer, i) => {
                updateLayer(layer.id, { x: currentX })
                currentX += (layer.width || 0) + gap
            })
        }

        if (type === 'vertical') {
            const totalHeight = sortedByY.reduce((sum, l) => sum + (l.height || 0), 0)
            const startY = sortedByY[0].y
            const endY = sortedByY[sortedByY.length - 1].y + (sortedByY[sortedByY.length - 1].height || 0)
            const availableSpace = endY - startY - totalHeight
            const gap = availableSpace / (sortedByY.length - 1)

            let currentY = startY
            sortedByY.forEach((layer, i) => {
                updateLayer(layer.id, { y: currentY })
                currentY += (layer.height || 0) + gap
            })
        }

        setDistributeDropdownOpen(false)
    }

    if (!hasMultipleLayers || isAnyGenerating) return null

    return (
        <div
            className="absolute bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.12)] border border-gray-100/50 px-3 py-2 flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200"
            style={{ top: y - 60, left: x, transform: 'translateX(-50%)' }}
        >
            {/* Create Group */}
            <button
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="创建编组"
            >
                <GroupIcon />
                <span className="text-xs font-medium">创建编组</span>
            </button>

            {/* Merge Layers */}
            <button
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="合并图层"
            >
                <MergeIcon />
                <span className="text-xs font-medium">合并图层</span>
            </button>

            {/* Divider */}
            <div className="w-px h-6 bg-gray-200 mx-1" />

            {/* Alignment Dropdown */}
            <div ref={alignRef} className="relative">
                <button
                    onClick={() => {
                        setAlignDropdownOpen(!alignDropdownOpen)
                        setDistributeDropdownOpen(false)
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <AlignLeft className="w-4 h-4" />
                    <ChevronDown className="w-3 h-3" />
                </button>

                {alignDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 py-1 min-w-[140px] z-[60]">
                        <button
                            onClick={() => alignLayers('left')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <AlignLeft className="w-4 h-4" />
                            <span>左对齐</span>
                            <span className="ml-auto text-xs text-gray-400">⌥ A</span>
                        </button>
                        <button
                            onClick={() => alignLayers('center')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <AlignCenter className="w-4 h-4" />
                            <span>水平居中</span>
                            <span className="ml-auto text-xs text-gray-400">⌥ H</span>
                        </button>
                        <button
                            onClick={() => alignLayers('right')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <AlignRight className="w-4 h-4" />
                            <span>右对齐</span>
                            <span className="ml-auto text-xs text-gray-400">⌥ D</span>
                        </button>
                        <div className="h-px bg-gray-100 my-1" />
                        <button
                            onClick={() => alignLayers('top')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <AlignStartVertical className="w-4 h-4" />
                            <span>顶部对齐</span>
                            <span className="ml-auto text-xs text-gray-400">⌥ W</span>
                        </button>
                        <button
                            onClick={() => alignLayers('middle')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <AlignCenterVertical className="w-4 h-4" />
                            <span>垂直居中</span>
                            <span className="ml-auto text-xs text-gray-400">⌥ V</span>
                        </button>
                        <button
                            onClick={() => alignLayers('bottom')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <AlignEndVertical className="w-4 h-4" />
                            <span>底部对齐</span>
                            <span className="ml-auto text-xs text-gray-400">⌥ S</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Distribution Dropdown */}
            <div ref={distributeRef} className="relative">
                <button
                    onClick={() => {
                        setDistributeDropdownOpen(!distributeDropdownOpen)
                        setAlignDropdownOpen(false)
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <ArrowLeftRight className="w-4 h-4" />
                    <ChevronDown className="w-3 h-3" />
                </button>

                {distributeDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 py-1 min-w-[140px] z-[60]">
                        <button
                            onClick={() => distributeLayers('horizontal')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <ArrowLeftRight className="w-4 h-4" />
                            <span>水平间距</span>
                            <span className="ml-auto text-xs text-gray-400">⇧ H</span>
                        </button>
                        <button
                            onClick={() => distributeLayers('vertical')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <ArrowUpDown className="w-4 h-4" />
                            <span>垂直间距</span>
                            <span className="ml-auto text-xs text-gray-400">⇧ V</span>
                        </button>
                        <button
                            onClick={() => distributeLayers('auto')}
                            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <LayoutGrid className="w-4 h-4" />
                            <span>自动排列</span>
                            <span className="ml-auto text-xs text-gray-400">⇧ A</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Download */}
            <button
                onClick={() => {
                    const { setTriggerDownload } = useCanvasStore.getState()
                    setTriggerDownload()
                }}
                className="flex items-center gap-1 px-2 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="下载"
            >
                <Download className="w-4 h-4" />
            </button>
        </div>
    )
}
