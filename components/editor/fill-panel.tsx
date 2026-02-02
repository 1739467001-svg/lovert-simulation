"use client"

import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { X, Plus, Image as ImageIcon, ChevronDown, Check, Circle, Layers, Sparkles, Pipette, Ban, Minus, AlignCenter } from "lucide-react"
import { hexToHsva, hsvaToHex, HSVA } from "@/lib/utils/color"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

interface FillPanelProps {
    value: string | any
    onChange: (value: any) => void
    onClose: () => void
    fillType?: 'solid' | 'gradient' | 'image' | 'pattern'
    title?: string
    hideTabs?: boolean
    strokeSettings?: {
        width: number
        onWidthChange: (w: number) => void
    }
}

const PRESET_COLORS = [
    "#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#00FFFF", "#FF00FF",
    "#C0C0C0", "#808080", "#800000", "#808000", "#008000", "#800080", "#008080", "#000080",
    "#FFA500", "#FFC0CB", "#FFD700", "#F0E68C", "#E6E6FA", "#DDA0DD", "#ADD8E6", "#90EE90",
]

const GRADIENT_PRESETS = [
    "linear-gradient(90deg, #A18CD1 0%, #FBC2EB 100%)",
    "linear-gradient(120deg, #84fab0 0%, #8fd3f4 100%)",
    "linear-gradient(120deg, #e0c3fc 0%, #8ec5fc 100%)",
    "linear-gradient(120deg, #f093fb 0%, #f5576c 100%)",
    "linear-gradient(to right, #4facfe 0%, #00f2fe 100%)",
    "linear-gradient(to right, #43e97b 0%, #38f9d7 100%)",
    "linear-gradient(to top, #30cfd0 0%, #330867 100%)",
    "linear-gradient(to right, #b8cbb8 0%, #b8cbb8 0%, #b465da 0%, #cf6cc9 33%, #ee609c 66%, #ee609c 100%)",
    "linear-gradient(to right, #fa709a 0%, #fee140 100%)",
    "linear-gradient(to right, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)",
    "linear-gradient(120deg, #a1c4fd 0%, #c2e9fb 100%)",
    "linear-gradient(120deg, #d4fc79 0%, #96e6a1 100%)"
]

const ALL_GRADIENT_PRESETS = [
    ...GRADIENT_PRESETS,
    "linear-gradient(to top, #5ee7df 0%, #b490ca 100%)",
    "linear-gradient(to top, #cd9cf2 0%, #f6f3ff 100%)",
    "linear-gradient(to right, #f78ca0 0%, #f9748f 19%, #fd868c 60%, #fe9a8b 100%)",
    "linear-gradient(to top, #96fbc4 0%, #f9f586 100%)",
    "linear-gradient(to right, #434343 0%, #000000 100%)",
    "linear-gradient(to right, #868f96 0%, #596164 100%)",
    "linear-gradient(to top, #09203f 0%, #537895 100%)",
    "linear-gradient(to right, #243949 0%, #517fa4 100%)"
]

export function FillPanel({ value, onChange, onClose, fillType = 'solid', title, hideTabs, strokeSettings }: FillPanelProps) {
    const [mode, setMode] = useState<'solid' | 'gradient' | 'image' | 'pattern'>(hideTabs ? 'solid' : fillType)
    const [gradientType, setGradientType] = useState<'linear' | 'radial'>('linear')
    const [hsva, setHsva] = useState<HSVA>({ h: 0, s: 0, v: 0, a: 1 })
    const [showMorePresets, setShowMorePresets] = useState(false)
    const [showAlignMenu, setShowAlignMenu] = useState(false)

    // Derived colors
    const hueColor = `hsl(${hsva.h}, 100%, 50%)`
    const currentColor = hsvaToHex(hsva)

    useEffect(() => {
        if (typeof value === 'string' && value.startsWith('#')) {
            setHsva(hexToHsva(value))
            if (mode !== 'solid') setMode('solid')
            setGradientType('linear')
        } else if (value && value.fillType) {
            setMode(value.fillType)
            if (value.gradientType) setGradientType(value.gradientType)
        }
    }, [value])

    const handleHsvaChange = (newHsva: Partial<HSVA>) => {
        const merged = { ...hsva, ...newHsva }
        setHsva(merged)
        if (mode === 'solid') onChange(hsvaToHex(merged))
    }

    const handleHexChange = (hex: string) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
            setHsva({ ...hexToHsva(hex), a: hsva.a })
            if (mode === 'solid') onChange(hex)
        }
    }

    // Refs for Dragging
    const svRef = useRef<HTMLDivElement>(null)
    const hueRef = useRef<HTMLDivElement>(null)
    const alphaRef = useRef<HTMLDivElement>(null)

    // Helper for dragging
    const handleDrag = (
        e: React.MouseEvent,
        ref: React.RefObject<HTMLDivElement | null>,
        callback: (rect: DOMRect, x: number, y: number) => void
    ) => {
        if (!ref.current) return
        const startRect = ref.current.getBoundingClientRect()

        callback(startRect, e.clientX, e.clientY)

        const moveHandler = (em: MouseEvent) => callback(startRect, em.clientX, em.clientY)
        const upHandler = () => {
            document.removeEventListener('mousemove', moveHandler)
            document.removeEventListener('mouseup', upHandler)
        }
        document.addEventListener('mousemove', moveHandler)
        document.addEventListener('mouseup', upHandler)
    }

    const onSvDown = (e: React.MouseEvent) => handleDrag(e, svRef, (rect, cx, cy) => {
        const x = Math.max(0, Math.min(rect.width, cx - rect.left))
        const y = Math.max(0, Math.min(rect.height, cy - rect.top))
        handleHsvaChange({ s: (x / rect.width) * 100, v: 100 - (y / rect.height) * 100 })
    })

    const onHueDown = (e: React.MouseEvent) => handleDrag(e, hueRef, (rect, cx) => {
        const x = Math.max(0, Math.min(rect.width, cx - rect.left))
        handleHsvaChange({ h: (x / rect.width) * 360 })
    })

    const onAlphaDown = (e: React.MouseEvent) => handleDrag(e, alphaRef, (rect, cx) => {
        const x = Math.max(0, Math.min(rect.width, cx - rect.left))
        handleHsvaChange({ a: Math.min(1, Math.max(0, x / rect.width)) })
    })

    return (
        <div className="relative">
            <div className="w-[280px] bg-white rounded-2xl shadow-xl border border-gray-100 flex flex-col overflow-hidden text-sm font-sans select-none animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
                    <span className="font-semibold text-gray-800 text-sm">{title || '填充'}</span>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                        <X className="w-4 h-4 text-gray-500" />
                    </button>
                </div>

                {/* Stroke Settings (Width) */}
                {strokeSettings && (
                    <div className="px-4 pt-3 space-y-2">
                        <div className="flex items-center gap-2 relative">
                            {/* Width Input Block */}
                            <div className="flex-1 flex items-center bg-gray-50 rounded-lg border border-transparent hover:border-gray-200 transition-colors h-8 px-2">
                                <AlignLeft className="w-3.5 h-3.5 text-gray-400 mr-2" />
                                <input
                                    className="flex-1 bg-transparent text-xs font-medium text-gray-700 outline-none w-full"
                                    value={strokeSettings.width}
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value)
                                        if (!isNaN(val)) strokeSettings.onWidthChange(val)
                                    }}
                                />
                                <span className="text-[10px] text-gray-400 font-medium ml-1">px</span>
                            </div>

                            {/* Alignment Menu */}
                            <div
                                onClick={() => setShowAlignMenu(!showAlignMenu)}
                                className="flex-1 flex items-center justify-between bg-gray-50 rounded-lg border border-transparent hover:border-gray-200 transition-colors h-8 px-2 cursor-pointer relative"
                            >
                                <span className="text-xs text-gray-600 font-medium">居中</span>
                                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                                {showAlignMenu && (
                                    <div className="absolute top-full right-0 mt-1 w-24 bg-white rounded-lg shadow-xl border border-gray-100 py-1 z-50">
                                        {['内部', '居中', '外部'].map((opt) => (
                                            <div key={opt} className="px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer">
                                                {opt}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Tabs - Hidden if hideTabs is true */}
                {!hideTabs && (
                    <div className="px-4 pt-3">
                        <div className="flex bg-gray-50 p-1 rounded-xl">
                            <button
                                onClick={() => { setMode('solid'); setShowMorePresets(false); }}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
                                    mode === 'solid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                )}
                            >
                                <Circle className="w-3.5 h-3.5 fill-current" />
                                <span>纯色</span>
                            </button>
                            <button
                                onClick={() => setMode('gradient')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
                                    mode === 'gradient' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                )}
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>渐变</span>
                            </button>
                            <button
                                onClick={() => { setMode('image'); setShowMorePresets(false); }}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
                                    (mode === 'image' || mode === 'pattern') ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                )}
                            >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>图片</span>
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-4 space-y-4">
                    {mode === 'solid' && (
                        <>
                            {/* Saturation Box */}
                            <div
                                ref={svRef}
                                className="w-full h-[140px] rounded-xl cursor-crosshair relative shadow-inner ring-1 ring-black/5 overflow-hidden"
                                style={{
                                    backgroundColor: hueColor,
                                    backgroundImage: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)`
                                }}
                                onMouseDown={onSvDown}
                            >
                                <div
                                    className="absolute w-3 h-3 rounded-full border-2 border-white shadow-md -translate-x-1/2 -translate-y-1/2 pointer-events-none ring-1 ring-black/10"
                                    style={{
                                        left: `${hsva.s}%`,
                                        top: `${100 - hsva.v}%`,
                                        backgroundColor: currentColor
                                    }}
                                />
                            </div>

                            {/* Sliders */}
                            <div className="space-y-3">
                                {/* Hue */}
                                <div className="flex items-center gap-3">
                                    <div
                                        ref={hueRef}
                                        className="flex-1 h-3 rounded-full cursor-pointer relative ring-1 ring-black/5"
                                        style={{
                                            background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)'
                                        }}
                                        onMouseDown={onHueDown}
                                    >
                                        <div
                                            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border border-gray-200 rounded-full shadow-sm -translate-x-1/2 pointer-events-none"
                                            style={{ left: `${(hsva.h / 360) * 100}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Alpha Slider Only */}
                                <div className="flex items-center gap-3">
                                    <div className="flex-1 h-3 rounded-full bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjgiIGZpbGw9IiNmZmYiLz48cGF0aCBkPSJNMCAwaDR2LTRIMHptNCA0aDR2LTRINHoiIGZpbGw9IiNjY2MiLz48L3N2Zz4=')] relative overflow-hidden ring-1 ring-black/5">
                                        <div
                                            ref={alphaRef}
                                            className="absolute inset-0 cursor-pointer"
                                            style={{
                                                background: `linear-gradient(to right, transparent, ${hueColor})`
                                            }}
                                            onMouseDown={onAlphaDown}
                                        >
                                            <div
                                                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border border-gray-200 rounded-full shadow-sm -translate-x-1/2 pointer-events-none"
                                                style={{ left: `${hsva.a * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Presets - Only 7 */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold text-gray-500">预设</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {PRESET_COLORS.slice(0, 7).map((c, i) => (
                                        <button
                                            key={i}
                                            className="w-6 h-6 rounded-full border border-gray-200 cursor-pointer hover:scale-110 transition-transform shadow-sm ring-1 ring-black/5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            style={{ background: c }}
                                            onClick={() => handleHsvaChange(hexToHsva(c))}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* New Row: Pick / Hex / Alpha% (Moved to Bottom) */}
                            <div className="flex items-center gap-2 p-1.5 bg-gray-50 rounded-xl">
                                {/* Eyedropper */}
                                <button className="p-1.5 hover:bg-white rounded-lg text-gray-500 hover:text-gray-900 transition-colors hover:shadow-sm">
                                    <Pipette className="w-4 h-4" />
                                </button>

                                {/* Hex Input - White BG */}
                                <div className="flex-1 flex items-center bg-white rounded-lg border border-transparent focus-within:border-blue-500 transition-colors px-2 py-1 h-7 shadow-sm">
                                    <span className="text-gray-400 text-xs mr-2 select-none">#</span>
                                    <input
                                        className="w-full bg-transparent text-xs font-medium text-gray-700 outline-none uppercase"
                                        value={currentColor.replace('#', '')}
                                        onChange={(e) => handleHexChange('#' + e.target.value)}
                                    />
                                </div>

                                {/* Alpha % Input - White BG */}
                                <div className="w-16 flex items-center bg-white rounded-lg border border-transparent focus-within:border-blue-500 transition-colors px-2 py-1 h-7 shadow-sm">
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        className="w-full bg-transparent text-xs font-medium text-gray-700 outline-none text-right"
                                        value={Math.round(hsva.a * 100)}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value)
                                            if (!isNaN(val)) handleHsvaChange({ a: Math.min(100, Math.max(0, val)) / 100 })
                                        }}
                                    />
                                    <span className="text-gray-400 text-xs ml-1 select-none">%</span>
                                </div>
                            </div>

                        </>
                    )}

                    {mode === 'gradient' && (
                        <div className="space-y-4">
                            {/* Linear / Radial Toggle */}
                            <div className="flex gap-2 p-1 bg-gray-50 rounded-lg">
                                <button
                                    onClick={() => setGradientType('linear')}
                                    className={cn(
                                        "flex-1 h-7 text-xs font-medium rounded-md transition-all shadow-sm",
                                        gradientType === 'linear' ? "bg-white text-gray-800" : "text-gray-500 hover:text-gray-700"
                                    )}
                                >
                                    线性
                                </button>
                                <button
                                    onClick={() => setGradientType('radial')}
                                    className={cn(
                                        "flex-1 h-7 text-xs font-medium rounded-md transition-all shadow-sm",
                                        gradientType === 'radial' ? "bg-white text-gray-800" : "text-gray-500 hover:text-gray-700"
                                    )}
                                >
                                    径向
                                </button>
                            </div>

                            {/* Color Stops Controls */}
                            <div className="space-y-2">
                                <div className="flex justify-between items-center px-1">
                                    <span className="text-xs text-gray-500">颜色</span>
                                    <div className="flex gap-1.5 text-gray-400">
                                        <button className="hover:text-gray-600 transition-colors"><Plus className="w-3.5 h-3.5" /></button>
                                        <button className="hover:text-gray-600 transition-colors"><Minus className="w-3.5 h-3.5" /></button>
                                    </div>
                                </div>
                                {/* Gradient Bar */}
                                <div className="relative h-4 rounded-md shadow-inner ring-1 ring-black/5" style={{ background: 'linear-gradient(90deg, #A18CD1 0%, #FBC2EB 100%)' }}>
                                    <div className="absolute -top-1 -bottom-1 left-0 w-2.5 bg-white border-2 border-blue-500 rounded-full shadow-lg cursor-ew-resize"></div>
                                    <div className="absolute -top-1 -bottom-1 right-0 w-2.5 bg-white border-2 border-blue-500 rounded-full shadow-lg cursor-ew-resize"></div>
                                </div>
                            </div>

                            {/* Angle */}
                            <div className="flex items-center gap-3">
                                <span className="text-xs text-gray-500 w-10 text-center">旋转</span>
                                <Slider
                                    value={[90]}
                                    min={0}
                                    max={360}
                                    step={1}
                                    onValueChange={() => { }}
                                    className="flex-1"
                                />
                                <div className="w-10 border border-gray-200 rounded-md bg-gray-50 px-1 py-1 text-[11px] text-center font-mono">90°</div>
                            </div>

                            {/* Presets - 12 Items (2 Rows) */}
                            <div>
                                <div className="flex items-center justify-between mb-2 px-1">
                                    <span className="text-xs font-semibold text-gray-500">预设</span>
                                    <button
                                        className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                                        onClick={() => setShowMorePresets(!showMorePresets)}
                                    >
                                        更多
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {GRADIENT_PRESETS.slice(0, 12).map((g, i) => (
                                        <div
                                            key={i}
                                            className="w-7 h-7 rounded-full border border-gray-200 cursor-pointer hover:scale-110 transition-transform shadow-sm ring-1 ring-black/5"
                                            style={{ background: g }}
                                            onClick={() => { }}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {(mode === 'image' || mode === 'pattern') && (
                        <div className="flex flex-col gap-3">
                            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 hover:bg-gray-50 hover:border-blue-400 cursor-pointer transition-all group flex flex-col items-center">
                                <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-3 group-hover:bg-blue-100 transition-colors shadow-sm">
                                    <ImageIcon className="w-6 h-6" />
                                </div>
                                <span className="text-sm font-medium text-gray-700">上传图片</span>
                                <span className="text-xs text-gray-400 mt-1">支持 JPG, PNG</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* "All Presets" Side Panel - only for gradient */}
            {showMorePresets && mode === 'gradient' && (
                <div className="absolute left-[296px] top-0 bottom-0 w-[240px] bg-white rounded-2xl shadow-xl border border-gray-100 animate-in fade-in slide-in-from-left-4 duration-200 overflow-hidden flex flex-col z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
                        <span className="font-semibold text-gray-800 text-sm">所有预设</span>
                        <button onClick={() => setShowMorePresets(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                            <X className="w-4 h-4 text-gray-500" />
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 content-start">
                        <div className="grid grid-cols-5 gap-2.5 justify-items-center">
                            {ALL_GRADIENT_PRESETS.map((g, i) => (
                                <div
                                    key={i}
                                    className="w-8 h-8 rounded-full border border-gray-200 cursor-pointer hover:scale-110 transition-transform shadow-sm ring-1 ring-black/5 flex-shrink-0"
                                    style={{ background: g }}
                                    onClick={() => { }}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

function AlignLeft({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
            <line x1="21" x2="3" y1="6" y2="6" />
            <line x1="15" x2="3" y1="12" y2="12" />
            <line x1="17" x2="3" y1="18" y2="18" />
        </svg>
    )
}
