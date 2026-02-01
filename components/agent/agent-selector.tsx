"use client"

import { useState } from 'react'
import { AgentType, AGENT_PERSONAS } from '@/lib/agent/personas-v3'
import { useAgentStore } from '@/lib/store/agent-store'
import { AgentAvatar } from './agent-avatar'
import { Check, ChevronDown } from 'lucide-react'

export function AgentSelector() {
    const { selectedAgent, setSelectedAgent } = useAgentStore()
    const [open, setOpen] = useState(false)

    const currentAgent = AGENT_PERSONAS[selectedAgent as AgentType]

    return (
        <div className="relative">
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-xs font-medium hover:bg-blue-100 transition-colors"
            >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" />
                    <path d="M2 17L12 22L22 17" />
                    <path d="M2 12L12 17L22 12" />
                </svg>
                <span>Agent</span>
                <ChevronDown className="w-3 h-3" />
            </button>

            {open && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setOpen(false)}
                    />
                    <div className="absolute bottom-full left-0 mb-2 w-72 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
                        {Object.values(AgentType).map((agentType) => {
                            const agent = AGENT_PERSONAS[agentType]
                            const isSelected = selectedAgent === agentType

                            return (
                                <button
                                    key={agentType}
                                    onClick={() => {
                                        setSelectedAgent(agentType)
                                        setOpen(false)
                                    }}
                                    className="w-full flex items-start gap-3 p-3 hover:bg-gray-50 transition-colors text-left"
                                >
                                    <AgentAvatar agentType={agentType} size="sm" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-sm text-gray-900">{agent.name}</span>
                                            {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">{agent.role}</p>
                                        <p className="text-xs text-gray-400 mt-1 line-clamp-2">{agent.description}</p>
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
