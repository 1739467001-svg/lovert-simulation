export type ModelType =
    | "nano-banana-pro"
    | "flux-pro"
    | "gpt-image"
    | "kling"
    | "suno"
    | "gpt-4o"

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
