"use client"

import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState } from "react"
import { Loader2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Expand } from "lucide-react"
import { Input } from "@/components/ui/input"

interface ExtendDialogProps {
    isOpen: boolean
    onClose: () => void
    layerId: string | null
}

export function ExtendDialog({ isOpen, onClose, layerId }: ExtendDialogProps) {
    const { extendLayer } = useCanvasStore()
    const [isProcessing, setIsProcessing] = useState(false)
    const [selectedDirection, setSelectedDirection] = useState<'all' | 'up' | 'down' | 'left' | 'right'>('all')
    const [zoomOut, setZoomOut] = useState(1.5)
    const [prompt, setPrompt] = useState("")

    const handleExtend = async () => {
        if (!layerId) return

        setIsProcessing(true)
        try {
            await extendLayer(layerId, selectedDirection, zoomOut, prompt)
            onClose()
        } catch (error) {
            console.error('Extend failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={() => !isProcessing && onClose()}
            title="扩展画面 (Outpaint)"
        >
            <div className="grid gap-6 py-4 text-white">
                <div className="space-y-3">
                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        Direction
                    </label>
                    <div className="grid grid-cols-3 gap-2 w-fit mx-auto">
                        <div />
                        <DirectionButton
                            direction="up"
                            icon={ArrowUp}
                            current={selectedDirection}
                            onClick={() => setSelectedDirection('up')}
                        />
                        <div />
                        <DirectionButton
                            direction="left"
                            icon={ArrowLeft}
                            current={selectedDirection}
                            onClick={() => setSelectedDirection('left')}
                        />
                        <DirectionButton
                            direction="all"
                            icon={Expand}
                            current={selectedDirection}
                            onClick={() => setSelectedDirection('all')}
                            className="bg-blue-500/20 border-blue-500 text-blue-400"
                        />
                        <DirectionButton
                            direction="right"
                            icon={ArrowRight}
                            current={selectedDirection}
                            onClick={() => setSelectedDirection('right')}
                        />
                        <div />
                        <DirectionButton
                            direction="down"
                            icon={ArrowDown}
                            current={selectedDirection}
                            onClick={() => setSelectedDirection('down')}
                        />
                        <div />
                    </div>
                </div>

                <div className="space-y-3">
                    <div className="flex justify-between">
                        <label className="text-sm font-medium leading-none">Zoom Out Scale</label>
                        <span className="text-xs text-gray-400">{zoomOut}x</span>
                    </div>
                    <input
                        type="range"
                        value={zoomOut}
                        onChange={(e) => setZoomOut(parseFloat(e.target.value))}
                        min="1.1"
                        max="2.0"
                        step="0.1"
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                </div>

                <div className="space-y-3">
                    <label className="text-sm font-medium leading-none">Prompt (Optional)</label>
                    <Input
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Describe what to fill..."
                        className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500"
                    />
                </div>

                <Button
                    onClick={handleExtend}
                    disabled={isProcessing}
                    className="w-full bg-white text-black hover:bg-gray-200"
                >
                    {isProcessing ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Extending...
                        </>
                    ) : (
                        'Generate Expansion'
                    )}
                </Button>
            </div>
        </Modal>
    )
}

function DirectionButton({ direction, icon: Icon, current, onClick, className }: any) {
    const isSelected = current === direction
    return (
        <Button
            variant="outline"
            size="icon"
            onClick={onClick}
            className={`w-12 h-12 bg-zinc-900 border-zinc-800 hover:bg-zinc-800 hover:text-white ${isSelected ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/20' : 'text-gray-500'} ${className}`}
        >
            <Icon className="w-6 h-6" />
        </Button>
    )
}
