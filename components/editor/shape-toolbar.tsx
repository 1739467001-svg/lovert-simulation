"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState, useRef, useEffect } from "react"
import {
    ChevronDown,
    Link2,
    Unlink2,
    Download,
} from "lucide-react"
import { FillPanel } from "./fill-panel"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"

export function ShapeToolbar() {
    const { selectedIds, layers, updateLayer, zoom, stagePos, setTriggerDownload } = useCanvasStore()
    const selectedLayer = layers.find(l => l.id === selectedIds[0])

    const [fillDropdownOpen, setFillDropdownOpen] = useState(false)
    const [strokeDropdownOpen, setStrokeDropdownOpen] = useState(false)
    const [isRatioLocked, setIsRatioLocked] = useState(true)

    // Local state for inputs to avoid jitter
    const [widthVal, setWidthVal] = useState("0")
    const [heightVal, setHeightVal] = useState("0")

    // Refs for click outside
    const fillRef = useRef<HTMLDivElement>(null)
    const strokeRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (selectedLayer) {
            const w = Math.round((selectedLayer.width || 0) * (selectedLayer.scaleX || 1))
            const h = Math.round((selectedLayer.height || 0) * (selectedLayer.scaleY || 1))
            setWidthVal(w.toString())
            setHeightVal(h.toString())
        }
    }, [selectedLayer])

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (fillRef.current && !fillRef.current.contains(e.target as Node)) {
                setFillDropdownOpen(false)
            }
            if (strokeRef.current && !strokeRef.current.contains(e.target as Node)) {
                setStrokeDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    if (!selectedLayer) return null

    const isPath = selectedLayer.type === 'path'
    const isShape = ['rect', 'circle', 'triangle', 'star', 'text-rect', 'text-circle', 'text-bubble', 'text-arrow', 'text-arrow-left', 'text-other'].includes(selectedLayer.type)

    if (!isPath && !isShape) return null

    const updateProp = (prop: string, value: any) => {
        updateLayer(selectedLayer.id, { [prop]: value })
    }

    const handleWidthChange = (val: string) => {
        setWidthVal(val)
        const newW = parseInt(val)
        if (!isNaN(newW) && newW > 0) {
            const currentW = (selectedLayer.width || 0) * (selectedLayer.scaleX || 1)
            const currentH = (selectedLayer.height || 0) * (selectedLayer.scaleY || 1)

            const updates: any = {
                width: newW,
                scaleX: 1,
            }

            if (isRatioLocked && currentW > 0) {
                const ratio = currentH / currentW
                const newH = Math.round(newW * ratio)
                updates.height = newH
                updates.scaleY = 1
                setHeightVal(newH.toString())
            } else {
                updates.height = currentH
                updates.scaleY = 1
            }
            updateLayer(selectedLayer.id, updates)
        }
    }

    const handleHeightChange = (val: string) => {
        setHeightVal(val)
        const newH = parseInt(val)
        if (!isNaN(newH) && newH > 0) {
            const currentW = (selectedLayer.width || 0) * (selectedLayer.scaleX || 1)
            const currentH = (selectedLayer.height || 0) * (selectedLayer.scaleY || 1)

            const updates: any = {
                height: newH,
                scaleY: 1
            }

            if (isRatioLocked && currentH > 0) {
                const ratio = currentW / currentH
                const newW = Math.round(newH * ratio)
                updates.width = newW
                updates.scaleX = 1
                setWidthVal(newW.toString())
            } else {
                updates.width = currentW
                updates.scaleX = 1
            }

            updateLayer(selectedLayer.id, updates)
        }
    }

    // Calculate position internally
    const screenX = selectedLayer.x * zoom + stagePos.x
    const screenY = selectedLayer.y * zoom + stagePos.y
    const screenWidth = (selectedLayer.width || 0) * zoom
    const screenHeight = (selectedLayer.height || 0) * zoom

    const isCentered = ['circle', 'triangle', 'star', 'text-circle'].includes(selectedLayer.type)
    const left = isCentered ? screenX : screenX + screenWidth / 2
    const top = isCentered ? screenY - screenHeight / 2 : screenY

    return (
        <div
            className="absolute bg-white rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-gray-100 px-3 py-2 flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200"
            style={{
                top: top - 60,
                left: left,
                transform: 'translateX(-50%)'
            }}
        >
            {/* Fill Color */}
            {!isPath && (
                <div ref={fillRef} className="relative">
                    <button
                        onClick={() => setFillDropdownOpen(!fillDropdownOpen)}
                        className="flex items-center gap-1.5 hover:bg-gray-100 p-1.5 rounded-lg transition-colors"
                        title="填充"
                    >
                        <div
                            className="w-5 h-5 rounded-full border border-black/10 shadow-sm"
                            style={{
                                backgroundColor: selectedLayer.fill === 'transparent' ? 'transparent' : (selectedLayer.fill || 'transparent'),
                                backgroundImage: selectedLayer.fill === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)' : 'none',
                                backgroundSize: '6px 6px'
                            }}
                        />
                        <ChevronDown className="w-3 h-3 text-gray-400" />
                    </button>
                    {fillDropdownOpen && (
                        <div className="absolute top-full left-0 mt-2 z-[60]">
                            <FillPanel
                                title="填充"
                                value={selectedLayer.fill || 'transparent'}
                                fillType={selectedLayer.fillType || 'solid'}
                                onChange={(val: any) => {
                                    if (typeof val === 'string') {
                                        updateProp('fill', val)
                                        updateProp('fillType', 'solid')
                                    }
                                }}
                                onClose={() => setFillDropdownOpen(false)}
                            />
                        </div>
                    )}
                </div>
            )}

            {/* Stroke Color & Config Merged */}
            <div ref={strokeRef} className="relative">
                <button
                    onClick={() => setStrokeDropdownOpen(!strokeDropdownOpen)}
                    className="flex items-center gap-1.5 hover:bg-gray-100 p-1.5 rounded-lg transition-colors group"
                    title="描边"
                >
                    <div className="relative w-5 h-5 flex items-center justify-center">
                        {/* Circle Ring Icon */}
                        <div
                            className="absolute inset-0 rounded-full border-[3px] shadow-sm ring-1 ring-black/5 box-border"
                            style={{ borderColor: selectedLayer.stroke || '#000000' }}
                        />
                    </div>
                    <ChevronDown className="w-3 h-3 text-gray-400 group-hover:text-gray-600" />
                </button>
                {strokeDropdownOpen && (
                    <div className="absolute top-full left-0 mt-2 z-[60]">
                        <FillPanel
                            title="描边"
                            hideTabs={true}
                            value={selectedLayer.stroke || '#000000'}
                            fillType={'solid'}
                            strokeSettings={{
                                width: selectedLayer.strokeWidth || 0,
                                onWidthChange: (w) => updateProp('strokeWidth', w)
                            }}
                            onChange={(val: any) => {
                                if (typeof val === 'string') {
                                    updateProp('stroke', val)
                                }
                            }}
                            onClose={() => setStrokeDropdownOpen(false)}
                        />
                    </div>
                )}
            </div>

            <div className="w-px h-5 bg-gray-200 mx-1" />

            {/* Width Input */}
            <div className="flex items-center bg-gray-50 rounded-md px-2 py-1 h-8">
                <span className="text-xs text-gray-400 font-medium mr-1.5">W</span>
                <input
                    className="w-10 bg-transparent text-xs font-medium text-gray-700 outline-none text-center"
                    value={widthVal}
                    onChange={(e) => handleWidthChange(e.target.value)}
                />
            </div>

            {/* Link Toggle */}
            <button
                onClick={() => setIsRatioLocked(!isRatioLocked)}
                className={`p-1.5 rounded-md hover:bg-gray-100 transition-colors ${isRatioLocked ? 'text-blue-500' : 'text-gray-400'}`}
            >
                {isRatioLocked ? <Link2 className="w-3.5 h-3.5" /> : <Unlink2 className="w-3.5 h-3.5" />}
            </button>

            {/* Height Input */}
            <div className="flex items-center bg-gray-50 rounded-md px-2 py-1 h-8">
                <span className="text-xs text-gray-400 font-medium mr-1.5">H</span>
                <input
                    className="w-10 bg-transparent text-xs font-medium text-gray-700 outline-none text-center"
                    value={heightVal}
                    onChange={(e) => handleHeightChange(e.target.value)}
                />
            </div>

            <div className="w-px h-5 bg-gray-200 mx-1" />

            {/* Download */}
            <button
                onClick={() => setTriggerDownload()}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 hover:text-gray-900 transition-colors"
                title="Download Selection"
            >
                <Download className="w-4 h-4" />
            </button>
        </div>
    )
}
