"use client"

import { useState } from 'react'
import { useAgentStore } from '@/lib/store/agent-store'
import { Sparkles, ChevronDown, Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

const AGENT_OPTIONS = [
    { value: 'universal', labelKey: 'agent.universal' as const, descKey: 'agent.universalDesc' as const },
    { value: 'image', labelKey: 'agent.imageGenerator' as const, descKey: 'agent.imageGeneratorDesc' as const },
    { value: 'video', labelKey: 'agent.videoGenerator' as const, descKey: 'agent.videoGeneratorDesc' as const }
] as const

export function AgentDropdown() {
    const { t } = useI18n()
    const { agentMode, setAgentMode } = useAgentStore()
    const [isOpen, setIsOpen] = useState(false)

    const currentOption = AGENT_OPTIONS.find(opt => opt.value === agentMode) || AGENT_OPTIONS[0]

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#147DFF] text-[#147DFF] rounded-full text-[12px] font-medium hover:bg-[#F0F7FF] transition-all"
            >
                <Sparkles className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>{t(currentOption.labelKey)}</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {isOpen && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsOpen(false)}
                    />
                    <div className="absolute bottom-full left-0 mb-2 w-56 bg-white rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 z-50 overflow-hidden">
                        {AGENT_OPTIONS.map((option) => {
                            const isSelected = agentMode === option.value

                            return (
                                <button
                                    key={option.value}
                                    onClick={() => {
                                        setAgentMode(option.value)
                                        setIsOpen(false)
                                    }}
                                    className={`w-full flex items-start gap-3 p-3 hover:bg-gray-50 transition-colors text-left ${isSelected ? 'bg-[#E6F2FF]' : ''
                                        }`}
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-sm text-gray-900">{t(option.labelKey)}</span>
                                            {isSelected && <Check className="w-4 h-4 text-[#147DFF] shrink-0" />}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">{t(option.descKey)}</p>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </>
            )}
        </div>
    )
}
