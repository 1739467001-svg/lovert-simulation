"use client"

import { List } from 'lucide-react'
import { useState } from 'react'
import { useAgentStore } from '@/lib/store/agent-store'
import { Tooltip } from '@/components/ui/tooltip'
import { ModelPreferencePanel } from './model-preference-panel'

export function ModelPreferenceButton() {
    const { showModelPreference, toggleModelPreference } = useAgentStore()

    return (
        <div className="relative">
            <Tooltip content="模型偏好" side="top">
                <button
                    onClick={toggleModelPreference}
                    className="h-8 w-8 flex items-center justify-center text-[#999999] hover:text-[#666666] hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <List className="w-[18px] h-[18px]" />
                </button>
            </Tooltip>

            <ModelPreferencePanel
                isOpen={showModelPreference}
                onClose={toggleModelPreference}
            />
        </div>
    )
}
