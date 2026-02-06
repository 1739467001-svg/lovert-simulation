"use client"

import React, { useEffect, useRef, useState } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import {
    Copy,
    Clipboard,
    ChevronUp,
    ChevronDown,
    ChevronsUp,
    ChevronsDown,
    Send,
    Group,
    Eye,
    EyeOff,
    Lock,
    Unlock,
    Download,
    Trash2,
    ChevronRight
} from 'lucide-react'

interface ContextMenuProps {
    x: number
    y: number
    onClose: () => void
}

// 全局剪贴板存储
let clipboardLayer: any = null

export function ContextMenu({ x, y, onClose }: ContextMenuProps) {
    const {
        layers,
        selectedIds,
        removeLayer,
        duplicateLayer,
        moveUp,
        moveDown,
        bringToFront,
        sendToBack,
        toggleLock,
        toggleVisibility,
        addLayer,
        groupLayers,
        ungroupLayers
    } = useCanvasStore()
    const menuRef = useRef<HTMLDivElement>(null)
    const [exportSubmenuOpen, setExportSubmenuOpen] = useState(false)
    const [position, setPosition] = useState({ x, y })

    const selectedId = selectedIds[0]
    const selectedLayer = layers.find(l => l.id === selectedId)

    // 智能定位：确保菜单始终在可视区域内
    useEffect(() => {
        if (menuRef.current) {
            const menu = menuRef.current
            const menuRect = menu.getBoundingClientRect()
            const viewportWidth = window.innerWidth
            const viewportHeight = window.innerHeight

            let adjustedX = x
            let adjustedY = y

            // 检查右边界
            if (x + menuRect.width > viewportWidth) {
                adjustedX = viewportWidth - menuRect.width - 10
            }

            // 检查底部边界
            if (y + menuRect.height > viewportHeight) {
                adjustedY = viewportHeight - menuRect.height - 10
            }

            // 检查左边界
            if (adjustedX < 10) {
                adjustedX = 10
            }

            // 检查顶部边界
            if (adjustedY < 10) {
                adjustedY = 10
            }

            setPosition({ x: adjustedX, y: adjustedY })
        }
    }, [x, y])

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose()
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [onClose])

    if (selectedIds.length === 0) return null

    // 复制到剪贴板
    const handleCopy = () => {
        if (selectedLayer) {
            clipboardLayer = { ...selectedLayer }
            console.log('已复制图层到剪贴板')
        }
        onClose()
    }

    // 从剪贴板粘贴
    const handlePaste = () => {
        if (clipboardLayer) {
            const { id, visible, locked, ...layerData } = clipboardLayer
            addLayer({
                ...layerData,
                name: layerData.name ? `${layerData.name} (副本)` : `粘贴图层 ${new Date().toLocaleTimeString()}`,
                x: layerData.x + 20,
                y: layerData.y + 20
            })
            console.log('已粘贴图层')
        }
        onClose()
    }

    // 导出图层
    const handleExport = async (format: 'png' | 'jpg' | 'svg' | 'mp4') => {
        if (!selectedLayer) return

        try {
            // 如果是视频层且请求导出为 mp4 或默认格式
            if (selectedLayer.type === 'video' && (format === 'mp4' || format as string === 'png')) {
                const videoUrl = selectedLayer.src;
                if (!videoUrl) return;

                const link = document.createElement('a');
                link.href = videoUrl;
                link.download = `video-${selectedLayer.id}.mp4`;
                // 确保跨域下载尝试（视浏览器支持情况）
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                console.log('已开始下载视频');
                onClose();
                return;
            }

            // 创建临时 canvas
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            if (!ctx) return

            // 根据图层类型导出
            if (selectedLayer.type === 'image' && selectedLayer.src) {
                const img = new Image()
                img.crossOrigin = 'anonymous'
                img.src = selectedLayer.src.startsWith('http')
                    ? `/api/image-proxy?url=${encodeURIComponent(selectedLayer.src)}`
                    : selectedLayer.src

                await new Promise((resolve, reject) => {
                    img.onload = resolve
                    img.onerror = reject
                })

                canvas.width = selectedLayer.width || img.width
                canvas.height = selectedLayer.height || img.height
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
            } else if (selectedLayer.type === 'rect') {
                canvas.width = selectedLayer.width || 100
                canvas.height = selectedLayer.height || 100
                ctx.fillStyle = selectedLayer.fill || '#000000'
                ctx.fillRect(0, 0, canvas.width, canvas.height)
            } else if (selectedLayer.type === 'circle') {
                const radius = selectedLayer.radius || 50
                canvas.width = radius * 2
                canvas.height = radius * 2
                ctx.fillStyle = selectedLayer.fill || '#000000'
                ctx.beginPath()
                ctx.arc(radius, radius, radius, 0, Math.PI * 2)
                ctx.fill()
            } else if (selectedLayer.type === 'text') {
                const text = selectedLayer.text || ''
                const fontSize = selectedLayer.fontSize || 16
                ctx.font = `${fontSize}px ${selectedLayer.fontFamily || 'Arial'}`
                const metrics = ctx.measureText(text)
                canvas.width = metrics.width + 20
                canvas.height = fontSize + 20
                ctx.font = `${fontSize}px ${selectedLayer.fontFamily || 'Arial'}`
                ctx.fillStyle = selectedLayer.fill || '#000000'
                ctx.fillText(text, 10, fontSize + 5)
            }

            // 导出
            const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png'
            const dataUrl = canvas.toDataURL(mimeType, 0.95)

            // 下载
            const link = document.createElement('a')
            link.download = `layer-${selectedLayer.id}.${format}`
            link.href = dataUrl
            link.click()

            console.log(`已导出为 ${format.toUpperCase()}`)
        } catch (error) {
            console.error('导出失败:', error)
        }

        onClose()
    }

    // 发送到对话
    const handleSendToChat = () => {
        // TODO: 实现发送到 AI 对话功能
        console.log('发送到对话功能待实现')
        onClose()
    }

    // 创建编组
    const handleCreateGroup = () => {
        if (selectedIds.length >= 2) {
            groupLayers(selectedIds)
            console.log('已创建编组')
        } else if (selectedIds.length === 1 && selectedLayer?.type === 'group') {
            // 如果选中的是编组，则解散编组
            ungroupLayers(selectedIds[0])
            console.log('已解散编组')
        }
        onClose()
    }

    return (
        <div
            ref={menuRef}
            className="fixed z-[100] bg-white rounded-xl shadow-2xl border border-gray-100 py-1.5 w-56 animate-in fade-in zoom-in-95 duration-100"
            style={{ top: position.y, left: position.x }}
        >
            <MenuItem
                icon={Copy}
                label="复制"
                shortcut="⌘ C"
                onClick={handleCopy}
            />
            <MenuItem
                icon={Clipboard}
                label="粘贴"
                shortcut="⌘ V"
                onClick={handlePaste}
                disabled={!clipboardLayer}
            />

            <MenuSeparator />

            <MenuItem
                icon={ChevronUp}
                label="上移一层"
                shortcut="⌘ ]"
                onClick={() => { moveUp(selectedId); onClose(); }}
            />
            <MenuItem
                icon={ChevronDown}
                label="下移一层"
                shortcut="⌘ ["
                onClick={() => { moveDown(selectedId); onClose(); }}
            />
            <MenuItem
                icon={ChevronsUp}
                label="移动至顶层"
                shortcut="]"
                onClick={() => { bringToFront(selectedId); onClose(); }}
            />
            <MenuItem
                icon={ChevronsDown}
                label="移动至底层"
                shortcut="["
                onClick={() => { sendToBack(selectedId); onClose(); }}
            />

            <MenuSeparator />

            <MenuItem
                icon={Send}
                label="发送至对话"
                shortcut="⌘ ↵"
                onClick={handleSendToChat}
            />
            <MenuItem
                icon={Group}
                label={selectedIds.length >= 2 ? "创建编组" : selectedLayer?.type === 'group' ? "解散编组" : "创建编组"}
                shortcut="⌘ G"
                onClick={handleCreateGroup}
                disabled={selectedIds.length === 1 && selectedLayer?.type !== 'group'}
            />

            <MenuSeparator />

            <MenuItem
                icon={selectedLayer?.visible ? Eye : EyeOff}
                label={selectedLayer?.visible ? "隐藏" : "显示"}
                shortcut="⇧ ⌘ H"
                onClick={() => { toggleVisibility(selectedId); onClose(); }}
            />
            <MenuItem
                icon={selectedLayer?.locked ? Unlock : Lock}
                label={selectedLayer?.locked ? "解锁" : "锁定"}
                shortcut="⇧ ⌘ L"
                onClick={() => { toggleLock(selectedId); onClose(); }}
            />

            <div
                className="relative"
                onMouseEnter={() => setExportSubmenuOpen(true)}
                onMouseLeave={() => setExportSubmenuOpen(false)}
            >
                <MenuItem
                    icon={Download}
                    label="导出"
                    hasSubmenu
                    onClick={() => { }}
                />
                {exportSubmenuOpen && (
                    <div
                        className="absolute top-0 ml-1 bg-white rounded-xl shadow-xl border border-gray-100 py-1 w-32 z-[101]"
                        style={{
                            // 如果右侧空间不足，显示在左侧
                            left: position.x + 224 + 128 > window.innerWidth ? 'auto' : '100%',
                            right: position.x + 224 + 128 > window.innerWidth ? '100%' : 'auto',
                            marginRight: position.x + 224 + 128 > window.innerWidth ? '4px' : '0'
                        }}
                    >
                        {selectedLayer?.type === 'video' ? (
                            <MenuItem label="MP4" onClick={() => handleExport('mp4')} />
                        ) : (
                            <>
                                <MenuItem label="PNG" onClick={() => handleExport('png')} />
                                <MenuItem label="JPG" onClick={() => handleExport('jpg')} />
                                <MenuItem label="SVG" onClick={() => handleExport('svg')} disabled />
                            </>
                        )}
                    </div>
                )}
            </div>

            <MenuSeparator />

            <MenuItem
                icon={Trash2}
                label="删除"
                variant="danger"
                onClick={() => { removeLayer(selectedId); onClose(); }}
            />
        </div>
    )
}

function MenuItem({
    icon: Icon,
    label,
    shortcut,
    onClick,
    variant = 'default',
    hasSubmenu = false,
    disabled = false
}: {
    icon?: any,
    label: string,
    shortcut?: string,
    onClick: () => void,
    variant?: 'default' | 'danger',
    hasSubmenu?: boolean,
    disabled?: boolean
}) {
    return (
        <button
            onClick={disabled ? undefined : onClick}
            disabled={disabled}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-sm transition-colors
                ${disabled ? 'opacity-40 cursor-not-allowed' : ''}
                ${variant === 'danger' ? 'text-red-500 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'}`}
        >
            <div className="flex items-center gap-2.5">
                {Icon && <Icon className="w-4 h-4 opacity-70" />}
                <span className={Icon ? "" : "ml-6"}>{label}</span>
            </div>
            <div className="flex items-center gap-1">
                {shortcut && <span className="text-[10px] text-gray-400 font-medium tracking-tighter">{shortcut}</span>}
                {hasSubmenu && <ChevronRight className="w-3 h-3 text-gray-400 ml-1" />}
            </div>
        </button>
    )
}

function MenuSeparator() {
    return <div className="h-px bg-gray-100 my-1 mx-2" />
}
