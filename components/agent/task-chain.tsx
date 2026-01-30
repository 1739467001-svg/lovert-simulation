"use client"

import { AgentStep, TaskStatus } from "@/lib/agent/types";
import { ModelIcon } from "./model-icon";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";

export function TaskChain({ steps }: { steps: AgentStep[] }) {
    return (
        <div className="w-full max-w-md bg-white/90 backdrop-blur-md border border-gray-200 rounded-xl shadow-lg p-4 overflow-hidden">
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#ccff00] animate-pulse" />
                Agent Reasoning Chain
            </h3>

            <div className="space-y-4 relative">
                {/* Connecting Line (Simple CSS) */}
                <div className="absolute left-[11px] top-2 bottom-2 w-[2px] bg-gray-100 z-0" />

                {steps.map((step, index) => (
                    <div key={step.id} className="relative z-10">
                        <div className="flex items-start gap-3">
                            <StatusIcon status={step.status} />
                            <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">{step.title}</p>
                                <p className="text-xs text-gray-500 mb-2">{step.description}</p>

                                {/* Sub Tasks */}
                                {step.tasks.length > 0 && (
                                    <div className="space-y-1.5 pl-1">
                                        {step.tasks.map(task => (
                                            <div key={task.id} className="flex items-center gap-2 text-xs bg-gray-50 p-1.5 rounded border border-gray-100">
                                                <ModelIcon model={task.model} className="w-3 h-3" />
                                                <span className="flex-1 text-gray-700 truncate">{task.name}</span>
                                                {task.status === "processing" && <Loader2 className="w-3 h-3 animate-spin text-[#ccff00]" />}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

function StatusIcon({ status }: { status: TaskStatus }) {
    if (status === "completed") return <CheckCircle2 className="w-6 h-6 text-green-500 bg-white" />;
    if (status === "processing") return <Loader2 className="w-6 h-6 text-[#ccff00] animate-spin bg-white" />;
    return <Circle className="w-6 h-6 text-gray-200 bg-white" />;
}
