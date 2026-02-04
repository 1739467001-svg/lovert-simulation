import { ModelType } from "@/lib/agent/types";
import { Zap, Music, Video, Box, PenTool, Cpu } from "lucide-react";

export function ModelIcon({ model, className = "w-4 h-4" }: { model: ModelType; className?: string }) {
    switch (model) {
        case "nano-banana-pro":
            return <span className={`text-[#ccff00] ${className}`}>🍌</span>;
        case "suno":
            return <Music className={`text-pink-500 ${className}`} />;
        case "kling":
            return <Video className={`text-orange-500 ${className}`} />;
        case "gpt-4o":
            return <Cpu className={`text-green-500 ${className}`} />;
        case "replicate-flux-pro":
        case "zaiwen-flux":
            return <Zap className={`text-blue-500 ${className}`} />;
        case "zaiwen-nano-banana":
            return <span className={`text-[#ccff00] ${className}`}>🍌</span>;
        case "zaiwen-seedream":
            return <Zap className={`text-purple-500 ${className}`} />;
        case "veo-3.1":
            return <Video className={`text-orange-600 ${className}`} />;
        case "sora-2-pro":
            return <Zap className={`text-blue-600 ${className}`} />;
        case "veo-3.1-fast":
            return <Zap className={`text-orange-400 ${className}`} />;
        default:
            return <Box className={`text-gray-500 ${className}`} />;
    }
}
