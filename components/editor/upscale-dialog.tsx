"use client"

import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useState } from "react"
import { Loader2, Zap } from "lucide-react"

interface UpscaleDialogProps {
    isOpen: boolean
    onClose: () => void
    layerId: string | null
}

export function UpscaleDialog({ isOpen, onClose, layerId }: UpscaleDialogProps) {
    const { upscaleLayer } = useCanvasStore()
    const [isProcessing, setIsProcessing] = useState(false)

    const handleUpscale = async (scale: 2 | 4) => {
        if (!layerId) return

        setIsProcessing(true)
        try {
            await upscaleLayer(layerId, scale)
            onClose()
        } catch (error) {
            console.error('Upscale failed:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={() => !isProcessing && onClose()}
            title="高清放大 (Upscale)"
        >
            <div className="grid grid-cols-2 gap-4 py-4">
                <Button
                    variant="outline"
                    className="h-32 flex flex-col gap-2 relative overflow-hidden group hover:border-blue-500 hover:bg-blue-50/50 transition-all bg-zinc-900 border-zinc-800"
                    onClick={() => handleUpscale(2)}
                    disabled={isProcessing}
                >
                    <div className="absolute top-2 right-2 text-xs font-bold bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded group-hover:bg-blue-900/50 group-hover:text-blue-400">2x</div>
                    <div className="text-3xl font-bold text-zinc-300 group-hover:text-blue-400">200%</div>
                    <span className="text-xs text-zinc-500 text-center">Standard Upscale<br />Details Enhanced</span>
                </Button>

                <Button
                    variant="outline"
                    className="h-32 flex flex-col gap-2 relative overflow-hidden group hover:border-purple-500 hover:bg-purple-50/50 transition-all bg-zinc-900 border-zinc-800"
                    onClick={() => handleUpscale(4)}
                    disabled={isProcessing}
                >
                    <div className="absolute top-0 right-0 p-1.5">
                        <Zap className="w-4 h-4 text-purple-500 fill-purple-500" />
                    </div>
                    <div className="absolute top-2 right-2 text-xs font-bold bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded group-hover:bg-purple-900/50 group-hover:text-purple-400">4x</div>
                    <div className="text-3xl font-bold text-zinc-300 group-hover:text-purple-400">400%</div>
                    <span className="text-xs text-zinc-500 text-center">Ultra HD Upscale<br />Maximum Clarity</span>
                </Button>
            </div>

            {isProcessing && (
                <div className="flex items-center justify-center gap-2 text-sm text-zinc-400 pb-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing image... this may take a moment</span>
                </div>
            )}
        </Modal>
    )
}
