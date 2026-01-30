"use client"

import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { X, Plus, Image as ImageIcon, ChevronDown, Check } from "lucide-react"
import { hexToHsva, hsvaToHex, HSVA } from "@/lib/utils/color"

interface FillPanelProps {
    value: string | any
    onChange: (value: any) => void
    onClose: () => void
    fillType?: 'solid' | 'gradient' | 'image' | 'pattern'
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
    "linear-gradient(to right, #b8cbb8 0%, #b8cbb8 0%, #b465da 0%, #cf6cc9 33%, #ee609c 66%, #ee609c 100%)"
]

export function FillPanel({ value, onChange, onClose, fillType = 'solid' }: FillPanelProps) {
    const [mode, setMode] = useState<'solid' | 'gradient' | 'image' | 'pattern'>(fillType)
    const [hsva, setHsva] = useState<HSVA>({ h: 0, s: 0, v: 0, a: 1 })

    // Derived colors
    const hueColor = `hsl(${hsva.h}, 100%, 50%)`
    const currentColor = hsvaToHex(hsva)
    const rgbaColor = `rgba(${parseInt(currentColor.slice(1, 3), 16)}, ${parseInt(currentColor.slice(3, 5), 16)}, ${parseInt(currentColor.slice(5, 7), 16)}, ${hsva.a})`

    useEffect(() => {
        if (typeof value === 'string' && value.startsWith('#')) {
            setHsva(hexToHsva(value))
            if (mode !== 'solid') setMode('solid')
        } else if (value && value.fillType) {
            setMode(value.fillType)
        }
    }, [])

    const handleHsvaChange = (newHsva: Partial<HSVA>) => {
        const merged = { ...hsva, ...newHsva }
        setHsva(merged)
        if (mode === 'solid') onChange(hsvaToHex(merged))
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

    // Handlers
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
        <div className="w-[260px] bg-white rounded-lg shadow-xl border border-gray-200 flex flex-col overflow-hidden text-sm font-sans select-none">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                <span className="font-semibold text-gray-800 text-sm">填充</span>
                <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-md transition-colors">
                    <X className="w-3.5 h-3.5 text-gray-500" />
                </button>
            </div>

            {/* Tabs */}
            <div className="px-3 pt-2">
                <div className="flex bg-gray-100 p-0.5 rounded-md">
                    {(['solid', 'gradient', 'image'] as const).map((m) => (
                        <button
                            key={m}
                            onClick={() => setMode(m)}
                            className={`flex-1 py-1 rounded-sm text-xs font-medium transition-all ${(mode === m || (mode === 'pattern' && m === 'image'))
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {m === 'solid' && '纯色'}
                            {m === 'gradient' && '渐变'}
                            {m === 'image' && '图片'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-3 space-y-3">
                {mode === 'solid' && (
                    <>
                        {/* Saturation Box */}
                        <div
                            ref={svRef}
                            className="w-full h-[130px] rounded-md cursor-crosshair relative shadow-inner ring-1 ring-black/5"
                            style={{
                                backgroundColor: hueColor,
                                backgroundImage: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)`
                            }}
                            onMouseDown={onSvDown}
                        >
                            <div
                                className="absolute w-3 h-3 rounded-full border border-white shadow-sm -translate-x-1/2 -translate-y-1/2 pointer-events-none ring-1 ring-black/20"
                                style={{
                                    left: `${hsva.s}%`,
                                    top: `${100 - hsva.v}%`
                                }}
                            />
                        </div>

                        {/* Sliders */}
                        <div className="space-y-2.5">
                            {/* Hue */}
                            <div
                                ref={hueRef}
                                className="h-2.5 rounded-full cursor-pointer relative shadow-inner"
                                style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
                                onMouseDown={onHueDown}
                            >
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow border border-gray-200 pointer-events-none"
                                    style={{ left: `calc(${(hsva.h / 360) * 100}% - 6px)` }}
                                />
                            </div>

                            {/* Opacity */}
                            <div className="relative h-2.5 rounded-full cursor-pointer shadow-inner bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjgiIGZpbGw9IiNmZmYiLz48cGF0aCBkPSJNMCAwSDRWNEgwem00IDRIOVg4SDR6IiBmaWxsPSIjY2NjIi8+PC9zdmc+')]">
                                <div
                                    ref={alphaRef}
                                    className="absolute inset-0 rounded-full"
                                    style={{ background: `linear-gradient(to right, transparent, ${currentColor})` }}
                                    onMouseDown={onAlphaDown}
                                />
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow border border-gray-200 pointer-events-none"
                                    style={{ left: `calc(${hsva.a * 100}% - 6px)` }}
                                />
                            </div>
                        </div>

                        {/* Presets (Quick Colors) */}
                        <div className="flex justify-between items-center gap-1.5 pt-0.5">
                            {/* No Color */}
                            <button
                                className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform bg-white relative shadow-sm overflow-hidden group"
                                onClick={() => onChange('transparent')}
                            >
                                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjgiIGZpbGw9IiNmZmYiLz48cGF0aCBkPSJNMCAwSDRWNEgwem00IDRIOVg4SDR6IiBmaWxsPSIjY2NjIi8+PC9zdmc+')] opacity-50" />
                                <div className="absolute inset-0 border-t-2 border-red-500 rotate-45 transform origin-center translate-y-[10px]"></div>
                            </button>

                            {/* Standard Colors */}
                            <button className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform bg-black shadow-sm" onClick={() => { setHsva({ h: 0, s: 0, v: 0, a: 1 }); onChange('#000000') }} />
                            <button className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform bg-white shadow-sm" onClick={() => { setHsva({ h: 0, s: 0, v: 100, a: 1 }); onChange('#FFFFFF') }} />
                            <button className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform bg-[#00FF00] shadow-sm" onClick={() => { setHsva(hexToHsva('#00FF00')); onChange('#00FF00') }} />
                            <button className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform bg-[#A020F0] shadow-sm" onClick={() => { setHsva(hexToHsva('#A020F0')); onChange('#A020F0') }} />
                            <button className="w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform bg-[#E6E6FA] shadow-sm" onClick={() => { setHsva(hexToHsva('#E6E6FA')); onChange('#E6E6FA') }} />
                        </div>

                        {/* Inputs (Eyedropper + Hex + %) */}
                        <div className="flex gap-2 items-center pt-0.5">
                            {/* Eyedropper (Pipette Icon) - Bold */}
                            <button className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-md transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m19 5-3-3" /><path d="m2 22 3-3" /><path d="m20 9-4.7 4.7" /><path d="M12 21a9 9 0 0 1-5.6-2.4L3 15" /></svg>
                            </button>

                            <div className="flex-1 flex items-center border border-gray-200 rounded-md bg-gray-50 px-2 h-7 shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
                                <span className="text-gray-400 mr-1.5 text-xs font-mono select-none">#</span>
                                <Input
                                    className="w-full h-full px-0 border-none bg-transparent focus-visible:ring-0 uppercase font-mono text-gray-700 text-xs"
                                    value={currentColor.replace('#', '')}
                                    onChange={(e) => {
                                        const val = '#' + e.target.value
                                        if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                                            const newHsva = hexToHsva(val)
                                            setHsva(newHsva)
                                            onChange(val)
                                        }
                                    }}
                                />
                            </div>
                            <div className="w-[70px] flex items-center border border-gray-200 rounded-md bg-gray-50 px-2 h-7 shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all">
                                <Input
                                    value={Math.round(hsva.a * 100)}
                                    className="w-full h-full px-0 border-none bg-transparent focus-visible:ring-0 text-right pr-1 font-mono text-gray-700 text-xs"
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value)
                                        if (!isNaN(val)) {
                                            handleHsvaChange({ a: Math.min(100, Math.max(0, val)) / 100 })
                                        }
                                    }}
                                />
                                <span className="text-gray-400 text-xs select-none">%</span>
                            </div>
                        </div>
                    </>
                )}

                {mode === 'gradient' && (
                    <div className="space-y-3">
                        <div className="flex gap-2 p-0.5 bg-gray-50 rounded-md">
                            <Button variant="ghost" size="sm" className="flex-1 h-6 text-[10px] bg-white shadow-sm font-medium text-gray-700">线性</Button>
                            <Button variant="ghost" size="sm" className="flex-1 h-6 text-[10px] text-gray-500 font-medium">径向</Button>
                        </div>

                        {/* Gradient Bar */}
                        <div className="relative h-3 rounded-sm shadow-inner ring-1 ring-black/5" style={{ background: 'linear-gradient(90deg, #A18CD1 0%, #FBC2EB 100%)' }}>
                            <div className="absolute -top-0.5 -bottom-0.5 left-0 w-1.5 bg-white border border-blue-500 rounded-full shadow cursor-ew-resize"></div>
                            <div className="absolute -top-0.5 -bottom-0.5 right-0 w-1.5 bg-white border border-blue-500 rounded-full shadow cursor-ew-resize"></div>
                        </div>

                        {/* Angle */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 w-10 text-center">旋转</span>
                            <div className="flex-1 relative h-1 bg-gray-200 rounded-full">
                                <div className="absolute top-1/2 -translate-y-1/2 left-1/2 w-2.5 h-2.5 bg-white border border-gray-300 rounded-full shadow"></div>
                            </div>
                            <div className="w-10 border border-gray-200 rounded bg-gray-50 px-1 py-0.5 text-[10px] text-center">90°</div>
                        </div>

                        {/* Presets */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-bold text-gray-500 tracking-wider">预设</span>
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                                {GRADIENT_PRESETS.map((g, i) => (
                                    <div
                                        key={i}
                                        className="aspect-square rounded-full border border-gray-200 cursor-pointer hover:scale-105 transition-transform shadow-sm"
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
                        <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 hover:bg-gray-50 hover:border-blue-400 cursor-pointer transition-all group flex flex-col items-center">
                            <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-2 group-hover:bg-blue-100 transition-colors">
                                <ImageIcon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-medium text-gray-700">上传图片</span>
                            <span className="text-[10px] text-gray-400 mt-0.5">支持 JPG, PNG</span>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="aspect-square bg-gray-100 rounded-md animate-pulse" />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
