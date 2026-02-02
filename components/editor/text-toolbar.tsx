"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState, useRef, useEffect } from "react"
import {
    Bold,
    Italic,
    Underline,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Type,
    ChevronDown,
    Palette
} from "lucide-react"
import { FillPanel } from "./fill-panel"

interface TextToolbarProps {
    x: number
    y: number
}

const FONTS = [
    { name: "Source Han Sans CN", label: "思源黑体" },
    { name: "Arial", label: "Arial" },
    { name: "Times New Roman", label: "Times New Roman" },
    { name: "Courier New", label: "Courier New" },
    { name: "Georgia", label: "Georgia" },
    { name: "Verdana", label: "Verdana" },
]

const FONT_SIZES = [
    12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224
]

const COLORS = [
    "#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF",
    "#FFFF00", "#00FFFF", "#FF00FF", "#808080", "#CXCXC"
]

export function TextToolbar({ x, y }: TextToolbarProps) {
    const { selectedIds, layers, updateLayer } = useCanvasStore()
    const selectedLayer = layers.find(l => l.id === selectedIds[0])

    const [fontDropdownOpen, setFontDropdownOpen] = useState(false)
    const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false)
    const [colorDropdownOpen, setColorDropdownOpen] = useState(false)

    const fontRef = useRef<HTMLDivElement>(null)
    const sizeRef = useRef<HTMLDivElement>(null)
    const colorRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (fontRef.current && !fontRef.current.contains(e.target as Node)) {
                setFontDropdownOpen(false)
            }
            if (sizeRef.current && !sizeRef.current.contains(e.target as Node)) {
                setSizeDropdownOpen(false)
            }
            if (colorRef.current && !colorRef.current.contains(e.target as Node)) {
                setColorDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    if (!selectedLayer || selectedLayer.type !== 'text') return null

    const updateTextProp = (prop: string, value: any) => {
        updateLayer(selectedLayer.id, { [prop]: value })
    }

    const toggleStyle = (style: 'bold' | 'italic') => {
        const currentStyle = (selectedLayer.fontStyle || 'normal') as string
        let newStyle = currentStyle

        if (style === 'bold') {
            if (currentStyle.includes('bold')) {
                newStyle = currentStyle.replace('bold', '').trim() || 'normal'
            } else {
                newStyle = currentStyle === 'normal' ? 'bold' : `${currentStyle} bold`
            }
        } else if (style === 'italic') {
            if (currentStyle.includes('italic')) {
                newStyle = currentStyle.replace('italic', '').trim() || 'normal'
            } else {
                newStyle = currentStyle === 'normal' ? 'italic' : `${currentStyle} italic`
            }
        }

        // Normalize spaces
        newStyle = newStyle.replace(/\s+/g, ' ')
        updateTextProp('fontStyle', newStyle)
    }

    return (
        <div
            className="absolute bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.12)] border border-gray-100/50 px-3 py-2 flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200"
            style={{ top: y - 60, left: x, transform: 'translateX(-50%)' }}
        >
            {/* Color Picker */}
            <div ref={colorRef} className="relative">
                <button
                    onClick={() => setColorDropdownOpen(!colorDropdownOpen)}
                    className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
                >
                    <div
                        className="w-5 h-5 rounded-full border border-gray-100 shadow-sm"
                        style={{ backgroundColor: selectedLayer.fill || '#000000' }}
                    />
                </button>
                {colorDropdownOpen && (
                    <div className="absolute top-full left-0 mt-2 z-[60]">
                        <FillPanel
                            value={selectedLayer.fill || '#000000'}
                            fillType={selectedLayer.fillType || 'solid'}
                            onChange={(val: any) => {
                                // If val is string, it's solid color
                                if (typeof val === 'string') {
                                    updateTextProp('fill', val)
                                    updateTextProp('fillType', 'solid')
                                } else {
                                    // Handle object
                                }
                            }}
                            onClose={() => setColorDropdownOpen(false)}
                        />
                    </div>
                )}
            </div>

            <div className="w-px h-6 bg-gray-200 mx-1" />

            {/* Font Family */}
            <div ref={fontRef} className="relative">
                <button
                    onClick={() => setFontDropdownOpen(!fontDropdownOpen)}
                    className="flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg min-w-[120px] justify-between"
                >
                    <span className="truncate max-w-[100px]">
                        {FONTS.find(f => f.name === selectedLayer.fontFamily)?.label || selectedLayer.fontFamily || "Font"}
                    </span>
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>
                {fontDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 py-1 min-w-[160px] z-[60] max-h-[200px] overflow-y-auto">
                        {FONTS.map(font => (
                            <button
                                key={font.name}
                                onClick={() => {
                                    updateTextProp('fontFamily', font.name)
                                    setFontDropdownOpen(false)
                                }}
                                className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                style={{ fontFamily: font.name }}
                            >
                                {font.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Font Size */}
            <div ref={sizeRef} className="relative">
                <button
                    onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
                    className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg min-w-[60px] justify-between"
                >
                    <span>{Math.round(selectedLayer.fontSize || 16)}</span>
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>
                {sizeDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 py-1 min-w-[60px] z-[60] max-h-[200px] overflow-y-auto">
                        {FONT_SIZES.map(size => (
                            <button
                                key={size}
                                onClick={() => {
                                    updateTextProp('fontSize', size)
                                    setSizeDropdownOpen(false)
                                }}
                                className="flex items-center justify-center w-full px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                            >
                                {size}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="w-px h-6 bg-gray-200 mx-1" />

            {/* Styles */}
            <div className="flex items-center gap-1">
                <button
                    onClick={() => toggleStyle('bold')}
                    className={`p-1.5 rounded-lg transition-colors ${selectedLayer.fontStyle?.includes('bold') ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    <Bold className="w-4 h-4" />
                </button>
                <button
                    onClick={() => toggleStyle('italic')}
                    className={`p-1.5 rounded-lg transition-colors ${selectedLayer.fontStyle?.includes('italic') ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    <Italic className="w-4 h-4" />
                </button>
                <button
                    onClick={() => {
                        const newDecor = selectedLayer.textDecoration === 'underline' ? 'none' : 'underline'
                        updateTextProp('textDecoration', newDecor)
                    }}
                    className={`p-1.5 rounded-lg transition-colors ${selectedLayer.textDecoration === 'underline' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    <Underline className="w-4 h-4" />
                </button>
            </div>

            <div className="w-px h-6 bg-gray-200 mx-1" />

            {/* Alignment */}
            <div className="flex items-center gap-1">
                <button
                    onClick={() => updateTextProp('textAlign', 'left')}
                    className={`p-1.5 rounded-lg transition-colors ${selectedLayer.textAlign === 'left' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    <AlignLeft className="w-4 h-4" />
                </button>
                <button
                    onClick={() => updateTextProp('textAlign', 'center')}
                    className={`p-1.5 rounded-lg transition-colors ${selectedLayer.textAlign === 'center' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    <AlignCenter className="w-4 h-4" />
                </button>
                <button
                    onClick={() => updateTextProp('textAlign', 'right')}
                    className={`p-1.5 rounded-lg transition-colors ${selectedLayer.textAlign === 'right' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                    <AlignRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    )
}
