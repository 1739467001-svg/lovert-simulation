"use client"

import { useState } from 'react'
import { ModelType, MODEL_CONFIG } from '@/lib/models/types'
import { useAgentStore } from '@/lib/store/agent-store'
import { Check, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ModelSelector() {
    const { selectedModel, setSelectedModel } = useAgentStore()
    const [open, setOpen] = useState(false)

    const currentModel = MODEL_CONFIG[selectedModel as ModelType]

    // Available models (优先显示 Gemini 3 Pro Image)
    const availableModels = [
        ModelType.NEWCOIN_GEMINI,  // Gemini 3 Pro Image (Nano Banana Pro) - 优先使用
        ModelType.ALIBABA_TONGYI,
        ModelType.ALIBABA_QWEN_MAX,
        ModelType.ALIBABA_QWEN_EDIT,
        ModelType.VOLCENGINE_DOUBAO,
        ModelType.ZAIWEN_NANO_BANANA,
        ModelType.ZAIWEN_SEEDREAM,
        ModelType.ZAIWEN_FLUX,
        ModelType.REPLICATE_FLUX_PRO,
        ModelType.REPLICATE_FLUX_SCHNELL,
        ModelType.OPENAI_DALLE3
    ]

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 text-xs"
                >
                    <span className="font-medium">{currentModel.displayName}</span>
                    <ChevronDown className="w-3 h-3" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
                <div className="px-3 py-2 border-b">
                    <p className="text-xs font-medium text-gray-900">Select AI Model</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Choose the model for image generation</p>
                </div>
                {availableModels.map((modelType) => {
                    const model = MODEL_CONFIG[modelType]
                    const isSelected = selectedModel === modelType

                    return (
                        <DropdownMenuItem
                            key={modelType}
                            onClick={() => {
                                setSelectedModel(modelType)
                                setOpen(false)
                            }}
                            className="flex items-start gap-3 p-3 cursor-pointer"
                        >
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="font-medium text-sm">{model.displayName}</span>
                                        <span className="text-xs text-gray-400 ml-2">{model.provider}</span>
                                    </div>
                                    {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{model.description}</p>
                                <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-400">
                                    <span>Max: {model.maxWidth}×{model.maxHeight}</span>
                                    <span>•</span>
                                    <span>~{model.estimatedTime}</span>
                                </div>
                            </div>
                        </DropdownMenuItem>
                    )
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
