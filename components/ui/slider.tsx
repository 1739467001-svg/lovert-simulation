"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SliderProps {
    value: number[]
    min: number
    max: number
    step: number
    onValueChange: (value: number[]) => void
    className?: string
}

export function Slider({ value, min, max, step, onValueChange, className }: SliderProps) {
    const [isDragging, setIsDragging] = React.useState(false)
    const trackRef = React.useRef<HTMLDivElement>(null)

    const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDragging(true)
        updateValue(e)
        document.addEventListener("pointermove", handlePointerMove)
        document.addEventListener("pointerup", handlePointerUp)
    }

    const handlePointerMove = (e: PointerEvent) => {
        updateValue(e)
    }

    const handlePointerUp = () => {
        setIsDragging(false)
        document.removeEventListener("pointermove", handlePointerMove)
        document.removeEventListener("pointerup", handlePointerUp)
    }

    const updateValue = (e: React.MouseEvent | React.TouchEvent | PointerEvent) => {
        if (!trackRef.current) return
        const rect = trackRef.current.getBoundingClientRect()
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX

        const percentage = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
        const newValue = min + (percentage / 100) * (max - min)

        // Snap to step
        const steppedValue = Math.round(newValue / step) * step

        onValueChange([Math.max(min, Math.min(max, steppedValue))])
    }

    const percentage = ((value[0] - min) / (max - min)) * 100

    return (
        <div
            ref={trackRef}
            className={cn("relative flex w-full touch-none select-none items-center h-4 cursor-pointer", className)}
            onMouseDown={handlePointerDown}
            onTouchStart={handlePointerDown}
        >
            <div className="relative h-1 w-full grow overflow-hidden rounded-full bg-gray-100">
                <div
                    className="absolute h-full bg-blue-500 transition-all duration-75"
                    style={{ width: `${percentage}%` }}
                />
            </div>
            <div
                className={cn(
                    "absolute block h-3.5 w-3.5 rounded-full border border-blue-500 bg-white ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 shadow-sm",
                    isDragging && "scale-110"
                )}
                style={{ left: `calc(${percentage}% - 7px)` }}
            />
        </div>
    )
}
