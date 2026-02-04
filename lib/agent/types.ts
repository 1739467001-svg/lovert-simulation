export type ModelType =
    | "nano-banana-pro"
    | "flux-pro"
    | "gpt-image"
    | "kling"
    | "suno"
    | "gpt-4o"
    | "replicate-flux-pro"
    | "zaiwen-flux"
    | "zaiwen-nano-banana"
    | "zaiwen-seedream"
    | "veo-3.1"
    | "sora-2-pro"
    | "veo-3.1-fast"

export type TaskStatus = "pending" | "processing" | "completed" | "failed"

export interface AgentTask {
    id: string
    name: string
    description: string
    model: ModelType
    status: TaskStatus
    result?: any
}

export interface AgentStep {
    id: string
    title: string
    description: string
    tasks: AgentTask[]
    status: TaskStatus
}

export interface DesignIntent {
    originalPrompt: string
    category: "poster" | "video" | "3d" | "brand"
    steps: AgentStep[]
}
