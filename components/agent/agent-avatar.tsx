"use client"

import { AgentType, AGENT_PERSONAS } from '@/lib/agent/personas-v3'
import { Building2, Sparkles, Video, Palette, Users, Wand2 } from 'lucide-react'

interface AgentAvatarProps {
    agentType: AgentType
    size?: 'sm' | 'md' | 'lg'
}

const AGENT_ICONS = {
    [AgentType.COCO]: Building2,
    [AgentType.LUMEN]: Sparkles,
    [AgentType.CAMERON]: Video,
    [AgentType.VIREO]: Palette,
    [AgentType.POSTER]: Users,
    [AgentType.IPMAN]: Wand2
}

export function AgentAvatar({ agentType, size = 'md' }: AgentAvatarProps) {
    const Icon = AGENT_ICONS[agentType]

    const sizeClasses = {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-12 h-12'
    }

    const iconSizes = {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-6 h-6'
    }

    return (
        <div className={`${sizeClasses[size]} rounded-full bg-black flex items-center justify-center shrink-0`}>
            <Icon className={`${iconSizes[size]} text-[#CCFF00]`} />
        </div>
    )
}
