"use client"

import { useState, useRef, useEffect } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { parsePsd } from "@/lib/utils/psd-utils"
import { useI18n } from "@/lib/i18n"
import {
    MousePointer2,
    Hand,
    MapPin,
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
    Image as ImageIcon,
    Video,
    Palette,
    ShoppingBag,
    Stamp,
    Layout,
    Clapperboard,
    Film,
    Layers,
    ArrowLeft
} from "lucide-react"

type ToolType = 'select' | 'hand' | 'mark' | 'rect' | 'circle' | 'triangle' | 'star' |
    'text-rect' | 'text-circle' | 'text-bubble' | 'text-arrow' | 'text-other' |
    'text' | 'pencil' | 'pen' | 'generator' | 'video-generator' |
    'new' | 'upload-image' | 'upload-video' | 'smart-board' | 'text-arrow-left'

interface SubMenuItem {
    id: ToolType
    icon?: any
    labelKey: string
    shortcut?: string
}

const getSubMenus = (t: any): Record<string, SubMenuItem[]> => ({
    select: [
        { id: 'select', icon: MousePointer2, labelKey: 'toolbar.select', shortcut: 'V' },
        { id: 'hand', icon: Hand, labelKey: 'toolbar.hand', shortcut: 'H' },
        { id: 'mark', icon: MapPin, labelKey: 'toolbar.mark', shortcut: 'M' }
    ],
    plus: [
        { id: 'new', labelKey: 'toolbar.new' },
        { id: 'upload-image', icon: ImageIcon, labelKey: 'toolbar.uploadImage' },
        { id: 'upload-video', icon: Video, labelKey: 'toolbar.uploadVideo' },
        { id: 'smart-board', icon: Palette, labelKey: 'toolbar.smartCanvas', shortcut: 'F' }
    ],
    shape: [
        { id: 'rect', icon: Square, labelKey: 'toolbar.rectangle' },
        { id: 'circle', icon: Circle, labelKey: 'toolbar.circle' },
        { id: 'triangle', icon: Triangle, labelKey: 'toolbar.triangle' },
        { id: 'star', icon: Star, labelKey: 'toolbar.star' }
    ],
    shapeText: [
        { id: 'text-rect', icon: Square, labelKey: 'toolbar.rectangle' },
        { id: 'text-circle', icon: Circle, labelKey: 'toolbar.circle' },
        { id: 'text-bubble', icon: MessageSquare, labelKey: 'toolbar.bubble' },
        { id: 'text-arrow-left', icon: ArrowLeft, labelKey: 'toolbar.leftArrow' },
        { id: 'text-arrow', icon: ArrowRight, labelKey: 'toolbar.rightArrow' }
    ],
    pen: [
        { id: 'pencil', icon: Pencil, labelKey: 'toolbar.pencil', shortcut: '⇧P' },
        { id: 'pen', icon: PenTool, labelKey: 'toolbar.pen', shortcut: 'P' }
    ]
})

interface LeftToolbarProps {
    isLayersOpen?: boolean
    onToggleLayers?: () => void
}

export function LeftToolbar({ isLayersOpen, onToggleLayers }: LeftToolbarProps) {
    const { t } = useI18n()
    const SUB_MENUS = getSubMenus(t)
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
                name: t('toolbar.smartCanvas'),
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

        // PSD Handling
        if (type === 'image' && file.name.toLowerCase().endsWith('.psd')) {
            try {
                const newLayers = await parsePsd(file)
                const { layers, setLayers, selectLayer, initialize } = useCanvasStore.getState()

                // If canvas is empty, maybe use initialize?
                // But let's just append for now to be safe.
                // Actually, if we import a PSD, we might want to respect its Z-index order which is relative to itself.
                // Our parsePsd returns layers in bottom-to-top order.
                // Appending them to end of array puts them on TOP of current canvas.

                // If it's a fresh project (layers.length <= 1 (bg)), maybe replace?
                // But let's just append.

                setLayers([...layers, ...newLayers])

                // Select the PSD content (maybe create a group wrapper? parsePsd returns flat list)
                // Let's select the last added layer.
                if (newLayers.length > 0) {
                    // selectLayer(newLayers[newLayers.length - 1].id)
                }

                e.target.value = ''
                return
            } catch (error) {
                console.error("Failed to parse PSD:", error)
                // Fallback or alert?
                alert("Failed to parse PSD file")
                e.target.value = ''
                return
            }
        }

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
                    name: `${t('toolbar.uploadedImage')} ${new Date().toLocaleTimeString()}`,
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
                    name: `${t('toolbar.uploadedVideo')} ${new Date().toLocaleTimeString()}`,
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
                    name: `${t('toolbar.uploadedImage')} ${new Date().toLocaleTimeString()}`,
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
                    name: `${t('toolbar.uploadedVideo')} ${new Date().toLocaleTimeString()}`,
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
        <aside className="fixed left-4 top-1/2 -translate-y-1/2 w-12 bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.08)] border border-gray-100 flex flex-col items-center py-2 gap-1 h-auto pointer-events-auto z-[60]">

            {/* Select Tool with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="select"
                icon={SUB_MENUS.select.find(item => item.id === selectedTools.select)?.icon || MousePointer2}
                label={t(SUB_MENUS.select.find(item => item.id === selectedTools.select)?.labelKey || 'toolbar.select')}
                shortcut={SUB_MENUS.select.find(item => item.id === selectedTools.select)?.shortcut || "V"}
                active={['select', 'hand', 'mark'].includes(tool)}
                expanded={expandedMenu === 'select'}
                selectedTool={selectedTools.select}
                subMenu={SUB_MENUS.select}
                onMainClick={() => handleMainButtonClick('select', true)}
                onSubItemClick={(toolId) => handleToolClick('select', toolId)}
                onClose={() => setExpandedMenu(null)}
                t={t}
            />

            {/* Plus Button with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="plus"
                icon={Plus}
                label={t('toolbar.new')}
                active={false}
                expanded={expandedMenu === 'plus'}
                selectedTool={selectedTools.plus}
                subMenu={SUB_MENUS.plus}
                onMainClick={() => handleMainButtonClick('plus', true)}
                onSubItemClick={(toolId) => handleToolClick('plus', toolId)}
                onClose={() => setExpandedMenu(null)}
                t={t}
            />

            <div className="w-8 h-px bg-gray-100 my-1" />

            {/* Shape Tool with Combined Menu */}
            <ShapeToolbarButton
                active={['rect', 'circle', 'triangle', 'star', 'text-rect', 'text-circle', 'text-bubble', 'text-arrow', 'text-arrow-left'].includes(tool)}
                expanded={expandedMenu === 'shape'}
                selectedTool={selectedTools.shape}
                onMainClick={() => handleMainButtonClick('shape', true)}
                onSubItemClick={(toolId) => handleToolClick('shape', toolId)}
                onClose={() => setExpandedMenu(null)}
                t={t}
            />

            {/* Text Tool (No Submenu) */}
            <ToolbarButton
                icon={Type}
                label={t('toolbar.text')}
                shortcut="T"
                active={tool === 'text'}
                onClick={() => handleMainButtonClick('text', false)}
            />

            {/* Pen Tool with Submenu */}
            <ToolbarButtonWithMenu
                menuKey="pen"
                icon={Pencil}
                label={t('toolbar.pencil')}
                active={['pencil', 'pen'].includes(tool)}
                expanded={expandedMenu === 'pen'}
                selectedTool={selectedTools.pen}
                subMenu={SUB_MENUS.pen}
                onMainClick={() => handleMainButtonClick('pen', true)}
                onSubItemClick={(toolId) => handleToolClick('pen', toolId)}
                onClose={() => setExpandedMenu(null)}
                t={t}
            />

            <ToolbarButton
                icon={ImageIcon}
                label={t('toolbar.imageGenerator')}
                active={tool === 'generator'}
                onClick={() => handleMainButtonClick('generator', false)}
            />

            {/* Video Generator (No Submenu) */}
            <ToolbarButton
                icon={Film}
                label={t('toolbar.videoGenerator')}
                active={tool === 'video-generator'}
                onClick={() => handleMainButtonClick('video-generator', false)}
            />

            {/* Hidden File Inputs */}
            <input
                type="file"
                ref={imageInputRef}
                className="hidden"
                accept=".jpg,.jpeg,.png,.gif,.webp,.svg,.psd"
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
            ${active ? 'bg-gray-100 text-black' : className || 'text-gray-500 hover:bg-gray-100 hover:text-black'}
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
    t: any
}

function ToolbarButtonWithMenu({
    icon: Icon,
    label,
    shortcut,
    active,
    expanded,
    selectedTool,
    subMenu,
    onMainClick,
    onSubItemClick,
    onClose,
    t
}: ToolbarButtonWithMenuProps) {
    return (
        <div className="relative">
            <button
                onClick={onMainClick}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all group relative
                ${active ? 'bg-gray-100 text-black' : 'text-gray-500 hover:bg-gray-100 hover:text-black'}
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
                    <div className="absolute left-14 top-0 bg-white rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.08)] border-0 py-1.5 z-50 min-w-[160px] overflow-hidden">
                        {subMenu.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => onSubItemClick(item.id)}
                                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50 text-left transition-colors group/item"
                            >
                                {item.icon && <item.icon className={`w-4 h-4 ${active && selectedTool === item.id ? 'text-black' : 'text-gray-500 group-hover/item:text-black'}`} />}
                                <span className={`flex-1 text-[13px] font-medium ${!item.icon ? 'px-1' : ''} ${active && selectedTool === item.id ? 'text-black' : 'text-gray-600 group-hover/item:text-black'}`}>
                                    {t(item.labelKey)}
                                </span>
                                {item.shortcut && (
                                    <span className="text-xs text-gray-400">{item.shortcut}</span>
                                )}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}

function ShapeToolbarButton({
    active,
    expanded,
    selectedTool,
    onMainClick,
    onSubItemClick,
    onClose,
    t
}: Omit<ToolbarButtonWithMenuProps, 'menuKey' | 'icon' | 'label' | 'subMenu'>) {
    const SUB_MENUS = getSubMenus(t)
    // Current Icon logic: Find icon in shape or shapeText
    let CurrentIcon = Square
    const allShapeTools = [...SUB_MENUS.shape, ...SUB_MENUS.shapeText]
    const found = allShapeTools.find(t => t.id === selectedTool)
    if (found?.icon) CurrentIcon = found.icon

    return (
        <div className="relative">
            <button
                onClick={onMainClick}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all group relative
                ${active ? 'bg-gray-100 text-black' : 'text-gray-500 hover:bg-gray-100 hover:text-black'}
                `}
                title={t('toolbar.shape')}
            >
                <CurrentIcon className="w-5 h-5" />
            </button>

            {/* Expanded Menu */}
            {expanded && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={onClose}
                    />
                    <div className="absolute left-14 top-0 bg-white rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.12)] border-0 p-3 z-50 min-w-[200px]">
                        {/* 形状 Section */}
                        <div className="text-xs text-gray-400 mb-2 px-1">{t('toolbar.shape')}</div>
                        <div className="flex bg-gray-50/50 rounded-lg p-1.5 mb-3 gap-1">
                            {SUB_MENUS.shape.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => onSubItemClick(item.id)}
                                    className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors
                                    ${selectedTool === item.id ? 'bg-white shadow-sm text-black' : 'text-gray-500 hover:bg-gray-200'}
                                    `}
                                    title={t(item.labelKey)}
                                >
                                    {item.icon && <item.icon className="w-4 h-4" />}
                                </button>
                            ))}
                        </div>

                        {/* 形状文本 Section */}
                        <div className="text-xs text-gray-400 mb-2 px-1">{t('toolbar.shapeText')}</div>
                        <div className="flex bg-gray-50/50 rounded-lg p-1.5 gap-1">
                            {SUB_MENUS.shapeText.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => onSubItemClick(item.id)}
                                    className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors
                                    ${selectedTool === item.id ? 'bg-white shadow-sm text-black' : 'text-gray-500 hover:bg-gray-200'}
                                    `}
                                    title={t(item.labelKey)}
                                >
                                    {item.icon && <item.icon className="w-4 h-4" />}
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
