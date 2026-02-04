/**
 * Agent Configuration System
 * 为每个 Agent 定义专用模型和配置
 * 
 * 注意：这里定义的是默认模型，用户可以在前端选择其他模型
 */

import { AgentType } from './personas-v3'
import { ModelType } from '../models/types'

export interface AgentModelConfig {
    // 分析阶段使用的模型（理解用户需求和图片）
    analysisModel: string
    analysisProvider: 'gemini' | 'volcengine' | 'alibaba'

    // 生成阶段使用的默认模型（用户可以在前端覆盖）
    generationModel: ModelType

    // 是否需要图片理解能力
    requiresVision: boolean

    // 温度参数（创意度）
    temperature: number

    // 最大token数
    maxTokens: number
}

/**
 * Agent 模型配置映射
 * 
 * 分析模型：使用 Gemini 2.0 Flash Exp（稳定可用）
 * 生成模型：默认使用 Qwen Image Max（用户可以在前端选择其他模型）
 */
export const AGENT_MODEL_CONFIG: Record<AgentType, AgentModelConfig> = {
    [AgentType.COCO]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',  // 用于文本和视觉分析
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,  // 默认模型（用户可覆盖）
        requiresVision: true,
        temperature: 0.7,
        maxTokens: 2000
    },

    [AgentType.INTENT]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',  // 用于需求分析
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,
        requiresVision: false,
        temperature: 0.3,  // 低温度，确保准确理解
        maxTokens: 1000
    },

    [AgentType.VISION]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',  // 用于图片分析
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,
        requiresVision: true,
        temperature: 0.3,  // 低温度，确保准确分析
        maxTokens: 2000
    },

    [AgentType.LUMEN]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,  // 默认模型（用户可覆盖）
        requiresVision: true,
        temperature: 0.8,
        maxTokens: 2000
    },

    [AgentType.CAMERON]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,  // 默认模型（用户可覆盖）
        requiresVision: true,
        temperature: 0.9,
        maxTokens: 2500
    },

    [AgentType.VIREO]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,  // 默认模型（用户可覆盖）
        requiresVision: true,
        temperature: 0.7,
        maxTokens: 2000
    },

    [AgentType.POSTER]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,  // 默认：Qwen 对海报设计最好
        requiresVision: true,
        temperature: 0.6, // 降低温度以提高一致性
        maxTokens: 3000 // 增加 token 以支持详细描述
    },

    [AgentType.IPMAN]: {
        analysisModel: process.env.AGENT_ANALYSIS_MODEL || 'gemini-2.0-flash-exp',
        analysisProvider: 'gemini',
        generationModel: ModelType.ALIBABA_QWEN_MAX,  // 默认模型（用户可覆盖）
        requiresVision: true,
        temperature: 0.85,
        maxTokens: 2000
    }
}

/**
 * 获取 Agent 的模型配置
 */
export function getAgentModelConfig(agentType: AgentType): AgentModelConfig {
    return AGENT_MODEL_CONFIG[agentType] || AGENT_MODEL_CONFIG[AgentType.LUMEN]
}

/**
 * 获取 Agent 的分析模型
 */
export function getAgentAnalysisModel(agentType: AgentType): string {
    const config = getAgentModelConfig(agentType)
    return config.analysisModel
}

/**
 * 获取 Agent 的生成模型
 */
export function getAgentGenerationModel(agentType: AgentType): ModelType {
    const config = getAgentModelConfig(agentType)
    return config.generationModel
}

/**
 * 检查 Agent 是否需要视觉理解能力
 */
export function agentRequiresVision(agentType: AgentType): boolean {
    const config = getAgentModelConfig(agentType)
    return config.requiresVision
}

