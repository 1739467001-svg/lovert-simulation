"use client"

import { useState, useRef, useEffect } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import {
    MousePointer2,
    Hand,
    Bookmark,
    Square,
    Circle,
    Triangle,
    Star,
    MessageSquare,
    ArrowRight,
    Type,
    PenTool,
    Pencil,
    Sparkles,
    Plus,
    Image,
    Video,
    Palette,
    Hexagon
} from "lucide-react"

type ToolType = 'select' | 'hand' | 'mark' | 'rect' | 'circle' | 'triangle' | 'star' |
    'text-rect' | 'text-circle' | 'text-bubble' | 'text-arrow' | 'text-other' |
    'text' | 'pencil' | 'pen' | 'generator' | 'video-generator' |
    'new' | 'upload-image' | 'upload-video' | 'smart-board'

interface SubMenuItem {
    id: ToolType
    icon: any
    label: string
    shortcut?: string
}

const SUB_MENUS: Record<string, SubMenuItem[]> = {
    select: [
        { id: 'select', icon: MousePointer2, label: 'Select', shortcut: 'V' },
        { id: 'hand', icon: Hand, label: 'Hand tool', shortcut: 'H' },
        { id: 'mark', icon: Bookmark, label: 'Mark', shortcut: 'M' }
    ],
    plus: [
        { id: 'new', icon: Plus, label: '新建' },
        { id: 'upload-image', icon: Image, label: '上传图片' },
        { id: 'upload-video', icon: Video, label: '上传视频' },
        { id: 'smart-board', icon: Palette, label: '智能画板', shortcut: 'F' }
    ],
    shape: [
        { id: 'rect', icon: Square, label: '矩形' },
        { id: 'circle', icon: Circle, label: '圆形' },
        { id: 'triangle', icon: Triangle, label: '三角形' },
        { id: 'star', icon: Star, label: '星形' }
    ],
    shapeText: [
        { id: 'text-rect', icon: Square, label: '矩形' },
        { id: 'text-circle', icon: Circle, label: '圆形' },
        { id: 'text-bubble', icon: MessageSquare, label: '对话框' },
        { id: 'text-arrow', icon: ArrowRight, label: '箭头' },
        { id: 'text-other', icon: Star, label: '其他' }
    ],
    pen: [
        { id: 'pencil', icon: Pencil, label: '铅笔', shortcut: 'P' },
        { id: 'pen', icon: PenTool, label: '钢笔', shortcut: 'P' }
    ]
}

export function LeftToolbar() {
    const { tool, setTool, addLayer } = useCanvasStore()
    const [expandedMenu, setExpandedMenu] = useState<string | null>(null)
    const [selectedTools, setSelectedTools] = useState<Record<string, ToolType>>({
        select: 'select',
        plus: 'new',
        shape: 'rect',
        shapeText: 'text-rect',
        pen: 'pencil'
    })
    const imageInputRef = useRef<HTMLInputElement>(null)
    const videoInputRef = useRef<HTMLInputElement>(null)

    const handleToolClick = (menuKey: string, toolId: ToolType) => {
        if (toolId === 'upload-image') {
            imageInputRef.current?.click()
        } else if (toolId === 'upload-video') {
            videoInputRef.current?.click()
        } else if (toolId === 'smart-board') {
            // Calculate center position for gen_frame
            const width = 600
            const height = 400
            const { zoom, stagePos } = useCanvasStore.getState()
            const viewportCenterX = (window.innerWidth / 2 - stagePos.x) / zoom
            const viewportCenterY = (window.innerHeight / 2 - stagePos.y) / zoom

            addLayer({
                type: 'gen_frame',
                x: viewportCenterX - width / 2,
                y: viewportCenterY - height / 2,
                width,
                height,
                fill: '#F9FAFB',
                rotation: 0,
                scaleX: 1,
                scaleY: 1
            })
        } else {
            setTool(toolId)
        }
        setSelectedTools(prev => ({ ...prev, [menuKey]: toolId }))
        setExpandedMenu(null)
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
        const file = e.target.files?.[0]
        if (!file) return

        // Helper function to calculate center position
        const getCenteredPosition = (width: number, height: number) => {
            const { zoom, stagePos } = useCanvasStore.getState()
            // Calculate the center of the visible viewport in canvas coordinates
            const viewportCenterX = (window.innerWidth / 2 - stagePos.x) / zoom
            const viewportCenterY = (window.innerHeight / 2 - stagePos.y) / zoom
            return {
                x: viewportCenterX - width / 2,
                y: viewportCenterY - height / 2
            }
        }

        // Helper function to get image dimensions
        const getImageDimensions = (url: string): Promise<{ width: number; height: number }> => {
            return new Promise((resolve, reject) => {
                const img = new globalThis.Image()
                img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
                img.onerror = reject
                img.src = url
            })
        }

        // 1. Upload to server for persistence
        const formData = new FormData()
        formData.append('file', file)

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            })

            if (!response.ok) throw new Error('Upload failed')

            const data = await response.json()
            const url = data.url

            if (type === 'image') {
                // Get actual image dimensions
                const { width, height } = await getImageDimensions(url)
                const { x, y } = getCenteredPosition(width, height)
                addLayer({
                    type: 'image',
                    x,
                    y,
                    width,
                    height,
                    src: url,
                    rotation: 0,
                    scaleX: 1,
                    scaleY: 1
                })
            } else {
                const width = 480
                const height = 270
                const { x, y } = getCenteredPosition(width, height)
                addLayer({
                    type: 'video',
                    x,
                    y,
                    width,
                    height,
                    src: url,
                    rotation: 0,
                    scaleX: 1,
                    scaleY: 1
                })
            }
        } catch (error) {
            console.error('Upload error:', error)
            // Fallback to object URL if upload fails (for local testing)
            const fallbackUrl = URL.createObjectURL(file)

            if (type === 'image') {
                // Get actual image dimensions from object URL
                const { width, height } = await getImageDimensions(fallbackUrl)
                const { x, y } = getCenteredPosition(width, height)
                addLayer({
                    type: 'image',
                    x,
                    y,
                    width,
                    height,
                    src: fallbackUrl,
                    rotation: 0,
                    scaleX: 1,
                    scaleY: 1
                })
            } else {
                const width = 480
                const height = 270
                const { x, y } = getCenteredPosition(width, height)
                addLayer({
                    type: 'video',
                    x,
                    y,
                    width,
                    height,
                    src: fallbackUrl,
                    rotation: 0,
                    scaleX: 1,
                    scaleY: 1
                })
            }
        }

        // Reset input
        e.target.value = ''
    }

    const handleMainButtonClick = (menuKey: string, hasSubmenu: boolean) => {
        if (hasSubmenu) {
            setExpandedMenu(expandedMenu === menuKey ? null : menuKey)
        } else {
            setTool(menuKey as ToolType)
        }
    }

    return (
        <aside className="w-14 bg-white/90 backdrop-blur shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-gray-100/50 rounded-2xl flex flex-col items-center py-3 gap-2">
            {/* Select Tool with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="select"
                icon={MousePointer2}
                label="Select"
                shortcut="V"
                active={['select', 'hand', 'mark'].includes(tool)}
                expanded={expandedMenu === 'select'}
                selectedTool={selectedTools.select}
                subMenu={SUB_MENUS.select}
                onMainClick={() => handleMainButtonClick('select', true)}
                onSubItemClick={(toolId) => handleToolClick('select', toolId)}
                onClose={() => setExpandedMenu(null)}
            />

            {/* Plus Button with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="plus"
                icon={Plus}
                label="新建"
                active={false}
                expanded={expandedMenu === 'plus'}
                selectedTool={selectedTools.plus}
                subMenu={SUB_MENUS.plus}
                onMainClick={() => handleMainButtonClick('plus', true)}
                onSubItemClick={(toolId) => handleToolClick('plus', toolId)}
                onClose={() => setExpandedMenu(null)}
            />

            <div className="w-8 h-px bg-gray-100 my-1" />

            {/* Shape Tool with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="shape"
                icon={Square}
                label="形状"
                active={['rect', 'circle', 'triangle', 'star'].includes(tool)}
                expanded={expandedMenu === 'shape'}
                selectedTool={selectedTools.shape}
                subMenu={SUB_MENUS.shape}
                onMainClick={() => handleMainButtonClick('shape', true)}
                onSubItemClick={(toolId) => handleToolClick('shape', toolId)}
                onClose={() => setExpandedMenu(null)}
            />

            {/* Shape Text Tool with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="shapeText"
                icon={MessageSquare}
                label="形状文本"
                active={['text-rect', 'text-circle', 'text-bubble', 'text-arrow', 'text-other'].includes(tool)}
                expanded={expandedMenu === 'shapeText'}
                selectedTool={selectedTools.shapeText}
                subMenu={SUB_MENUS.shapeText}
                onMainClick={() => handleMainButtonClick('shapeText', true)}
                onSubItemClick={(toolId) => handleToolClick('shapeText', toolId)}
                onClose={() => setExpandedMenu(null)}
            />

            {/* Text Tool (No Submenu) */}
            <ToolbarButton
                icon={Type}
                label="文字"
                shortcut="T"
                active={tool === 'text'}
                onClick={() => handleMainButtonClick('text', false)}
            />

            {/* Pen Tool with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="pen"
                icon={Pencil}
                label="铅笔"
                active={['pencil', 'pen'].includes(tool)}
                expanded={expandedMenu === 'pen'}
                selectedTool={selectedTools.pen}
                subMenu={SUB_MENUS.pen}
                onMainClick={() => handleMainButtonClick('pen', true)}
                onSubItemClick={(toolId) => handleToolClick('pen', toolId)}
                onClose={() => setExpandedMenu(null)}
            />

            {/* Generator Tool (No Submenu) */}
            <ToolbarButton
                icon={Sparkles}
                label="图像生成器"
                shortcut="A"
                active={tool === 'generator'}
                onClick={() => handleMainButtonClick('generator', false)}
                className="bg-black text-white hover:bg-gray-800"
            />

            {/* Video Generator (No Submenu) */}
            <ToolbarButton
                icon={Video}
                label="视频生成器"
                active={tool === 'video-generator'}
                onClick={() => handleMainButtonClick('video-generator', false)}
                className="bg-black text-white hover:bg-gray-800"
            />

            {/* Hidden File Inputs */}
            <input
                type="file"
                ref={imageInputRef}
                className="hidden"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'image')}
            />
            <input
                type="file"
                ref={videoInputRef}
                className="hidden"
                accept="video/*"
                onChange={(e) => handleFileChange(e, 'video')}
            />
        </aside>
    )
}

interface ToolbarButtonProps {
    icon: any
    label: string
    shortcut?: string
    active?: boolean
    onClick: () => void
    className?: string
}

function ToolbarButton({ icon: Icon, label, shortcut, active, onClick, className }: ToolbarButtonProps) {
    return (
        <button
            onClick={onClick}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all group relative
            ${active ? 'bg-black text-white shadow-md' : className || 'text-gray-500 hover:bg-gray-100 hover:text-black'}
            `}
            title={label}
        >
            <Icon className="w-5 h-5" />

            {/* Tooltip */}
            <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50 flex items-center gap-2 shadow-xl">
                {label}
                {shortcut && <span className="text-gray-400">{shortcut}</span>}
            </span>
        </button>
    )
}

interface ToolbarButtonWithMenuProps {
    menuKey: string
    icon: any
    label: string
    shortcut?: string
    active: boolean
    expanded: boolean
    selectedTool: ToolType
    subMenu: SubMenuItem[]
    onMainClick: () => void
    onSubItemClick: (toolId: ToolType) => void
    onClose: () => void
}

function ToolbarButtonWithMenu({
    icon: Icon,
    label,
    shortcut,
    active,
    expanded,
    subMenu,
    onMainClick,
    onSubItemClick,
    onClose
}: ToolbarButtonWithMenuProps) {
    return (
        <div className="relative">
            <button
                onClick={onMainClick}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all group relative
                ${active ? 'bg-black text-white shadow-md' : 'text-gray-500 hover:bg-gray-100 hover:text-black'}
                `}
                title={label}
            >
                <Icon className="w-5 h-5" />

                {/* Tooltip */}
                {!expanded && (
                    <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50 flex items-center gap-2 shadow-xl">
                        {label}
                        {shortcut && <span className="text-gray-400">{shortcut}</span>}
                    </span>
                )}
            </button>

            {/* Submenu */}
            {expanded && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={onClose}
                    />
                    <div className="absolute left-14 top-0 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] border border-gray-100/50 py-1.5 z-50 min-w-[160px] overflow-hidden">
                        {subMenu.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => onSubItemClick(item.id)}
                                className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 text-left text-sm transition-colors"
                            >
                                <item.icon className="w-4 h-4 text-gray-600" />
                                <span className="flex-1 text-gray-700 font-medium">{item.label}</span>
                                {item.shortcut && (
                                    <span className="text-xs text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">{item.shortcut}</span>
                                )}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}
