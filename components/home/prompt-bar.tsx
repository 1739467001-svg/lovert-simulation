"use client"

import { Button } from "@/components/ui/button"
import { ImagePlus, Mic, Sparkles, Send } from "lucide-react"
import { useState } from "react"

interface PromptBarProps {
    onGenerate: (prompt: string, model: string) => void
    isGenerating?: boolean
}

export function PromptBar({ onGenerate, isGenerating }: PromptBarProps) {
    const [prompt, setPrompt] = useState("")
    const [model, setModel] = useState("nano-banana-pro")

    const handleGenerate = () => {
        if (!prompt.trim()) return
        onGenerate(prompt, model)
        setPrompt("")
    }

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-40">
            <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden p-2 flex flex-col gap-2">
                {/* Model Selector Strip */}
                <div className="flex items-center gap-2 px-2 pb-2 border-b border-gray-100">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Model:</span>
                    <select
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        className="bg-gray-50 border-none text-sm font-medium focus:ring-0 rounded-md py-1 px-2 cursor-pointer hover:bg-gray-100 outline-none"
                    >
                        <option value="nano-banana-pro">Nano Banana Pro 🍌</option>
                        <option value="flux-pro">Flux Pro</option>
                        <option value="midjourney-v6">Midjourney v6</option>
                        <option value="dall-e-3">DALL-E 3</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-black">
                        <ImagePlus className="w-5 h-5" />
                    </Button>
                    <input
                        type="text"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                        placeholder="Describe what you want to create..."
                        disabled={isGenerating}
                        className="flex-1 bg-transparent border-none focus:outline-none text-gray-900 placeholder:text-gray-400 h-10"
                    />
                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-black">
                        <Mic className="w-5 h-5" />
                    </Button>
                    <Button
                        size="icon"
                        onClick={handleGenerate}
                        disabled={isGenerating || !prompt.trim()}
                        className={`rounded-xl transition-all ${isGenerating ? 'bg-gray-200' : 'bg-[#ccff00] text-black hover:bg-[#b3e600]'}`}
                    >
                        {isGenerating ? <Sparkles className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                    </Button>
                </div>
            </div>
        </div>
    )
}
