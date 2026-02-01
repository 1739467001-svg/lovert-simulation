"use client"

import { useAgentStore } from '@/lib/store/agent-store'
import { Lightbulb, Zap, Globe, Box } from 'lucide-react'
import { Tooltip } from '@/components/ui/tooltip'
import { ModelPreferencePanel } from './model-preference-panel'

export function ModeToggles() {
    const {
        thinkingMode,
        fastMode,
        networkMode,
        showModelPreference,
        selectedModel,
        toggleThinkingMode,
        toggleFastMode,
        toggleNetworkMode,
        toggleModelPreference
    } = useAgentStore()

    return (
        <div className="flex items-center gap-2 relative">
            {/* Thinking Mode */}
            <Tooltip content="深度思考 - 多智能体分析" side="top">
                <button
                    onClick={toggleThinkingMode}
                    className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${thinkingMode
                        ? 'text-[#147DFF] bg-[#E6F2FF]'
                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                        }`}
                >
                    <Lightbulb className="w-[18px] h-[18px]" />
                </button>
            </Tooltip>

            {/* Fast Mode - Hidden (now default behavior) */}
            {/* <Tooltip content="快速模式 - 快速生成" side="top">
                <button
                    onClick={toggleFastMode}
                    className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${fastMode
                        ? 'text-[#147DFF] bg-[#E6F2FF]'
                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                        }`}
                >
                    <Zap className="w-[18px] h-[18px]" />
                </button>
            </Tooltip> */}

            {/* Network Mode */}
            <Tooltip content="联网搜索 - 搜索参考图片" side="top">
                <button
                    onClick={toggleNetworkMode}
                    className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${networkMode
                        ? 'text-[#147DFF] bg-[#E6F2FF]'
                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                        }`}
                >
                    <Globe className="w-[18px] h-[18px]" />
                </button>
            </Tooltip>

            {/* Model Preference */}
            <Tooltip content="模型选择 - 选择AI模型" side="top">
                <button
                    onClick={toggleModelPreference}
                    className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                        showModelPreference || selectedModel
                            ? 'text-[#147DFF] bg-[#E6F2FF]'
                            : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                    }`}
                >
                    <Box className="w-[18px] h-[18px]" />
                </button>
            </Tooltip>

            {/* Model Preference Panel */}
            <ModelPreferencePanel
                isOpen={showModelPreference}
                onClose={toggleModelPreference}
            />
        </div>
    )
}
