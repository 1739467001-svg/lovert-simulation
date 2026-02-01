import { create } from 'zustand'
import { AgentType } from '../agent/personas-v3'
import { getAgentGenerationModel } from '../agent/config'

type AgentModeType = 'universal' | 'image' | 'video'



export interface PendingAttachment {
    url: string
    type: 'image'
    autoExecute?: boolean
    prompt?: string
    silent?: boolean
    targetLayerId?: string
    backgroundImage?: string // The scene layer
    fusionRect?: { x: number, y: number, width: number, height: number } // Relative position
}

interface AgentState {
    selectedAgent: AgentType
    agentMode: AgentModeType
    selectedModel: string
    autoModelSelection: boolean  // 自动模型选择开关

    // Mode toggles
    thinkingMode: boolean
    fastMode: boolean
    networkMode: boolean
    mode3D: boolean

    // UI states
    showHistory: boolean
    showFiles: boolean
    showModelPreference: boolean
    expandSidebar: boolean

    // Actions
    setSelectedAgent: (agent: AgentType) => void
    setAgentMode: (mode: AgentModeType) => void
    setSelectedModel: (model: string) => void
    toggleAutoModelSelection: () => void
    toggleThinkingMode: () => void
    toggleFastMode: () => void
    toggleNetworkMode: () => void
    toggleMode3D: () => void
    toggleHistory: () => void
    toggleFiles: () => void
    toggleModelPreference: () => void
    toggleSidebar: () => void
    setSidebarExpanded: (expanded: boolean) => void

    // Inter-component Communication
    pendingAttachments: PendingAttachment[] // List of base64 or URLs to attached
    addPendingAttachment: (attachment: PendingAttachment) => void
    clearPendingAttachments: () => void

    chatHistory: any[]
    setChatHistory: (history: any[] | ((prev: any[]) => any[])) => void
}

export const useAgentStore = create<AgentState>((set, get) => ({
    selectedAgent: AgentType.COCO,
    agentMode: 'universal',
    selectedModel: 'gemini-3-pro-image-preview',  // 默认使用 Gemini 3 Pro Image
    autoModelSelection: false,  // 默认关闭自动选择

    thinkingMode: false,
    fastMode: false,
    networkMode: false,
    mode3D: false,

    showHistory: false,
    showFiles: false,
    showModelPreference: false,
    expandSidebar: true, // Default expanded

    setSelectedAgent: (agent) => {
        // 当切换 agent 时，自动更新为该 agent 配置的默认模型
        const defaultModel = getAgentGenerationModel(agent)
        set({ 
            selectedAgent: agent,
            selectedModel: defaultModel
        })
        console.log(`[AgentStore] Switched to ${agent} agent with model ${defaultModel}`)
    },
    setAgentMode: (mode) => set({ agentMode: mode }),
    setSelectedModel: (model) => set({ selectedModel: model }),
    toggleAutoModelSelection: () => set((state) => ({ autoModelSelection: !state.autoModelSelection })),
    toggleThinkingMode: () => set((state) => ({ thinkingMode: !state.thinkingMode })),
    toggleFastMode: () => set((state) => ({ fastMode: !state.fastMode })),
    toggleNetworkMode: () => set((state) => ({ networkMode: !state.networkMode })),
    toggleMode3D: () => set((state) => ({ mode3D: !state.mode3D })),
    toggleHistory: () => set((state) => ({ showHistory: !state.showHistory })),
    toggleFiles: () => set((state) => ({ showFiles: !state.showFiles })),
    toggleModelPreference: () => set((state) => ({ showModelPreference: !state.showModelPreference })),
    toggleSidebar: () => set((state) => ({ expandSidebar: !state.expandSidebar })),
    setSidebarExpanded: (expanded) => set({ expandSidebar: expanded }),

    pendingAttachments: [],
    addPendingAttachment: (attachment) => set((state) => ({ pendingAttachments: [...state.pendingAttachments, attachment] })),
    clearPendingAttachments: () => set({ pendingAttachments: [] }),

    chatHistory: [],
    setChatHistory: (history) => set((state) => ({
        chatHistory: typeof history === 'function' ? history(state.chatHistory) : history
    })),
}))
