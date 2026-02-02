
import React from 'react';
import { useCanvasStore, CanvasLayer } from '@/lib/store/canvas-store';
import { Loader2, Zap, Image as ImageIcon } from 'lucide-react';

interface ActiveGeneratorFrameProps {
    layer: CanvasLayer;
}

export function ActiveGeneratorFrame({ layer }: ActiveGeneratorFrameProps) {
    const { stagePos, zoom } = useCanvasStore();

    // Calculate screen position
    const screenX = layer.x * zoom + stagePos.x;
    const screenY = layer.y * zoom + stagePos.y;
    const width = (layer.width || 1024) * zoom;
    const height = (layer.height || 1024) * zoom;

    // Only show if generating or if there is a result image (optional, if we want HTML rendering for result)
    // The user requested: "The generated image displays directly in there" and "that circled thing is an image icon"

    // If status is generating, show the loading UI
    if (layer.genStatus === 'generating') {
        return (
            <div
                className="absolute z-10 flex flex-col items-center justify-center pointer-events-none"
                style={{
                    left: screenX,
                    top: screenY,
                    width: width,
                    height: height,
                    backgroundColor: '#DBEAFE', // Blue-100/200ish
                    borderRadius: '4px', // Match corner radius
                }}
            >
                {/* Center Icon */}
                <div className="w-20 h-20 text-blue-300 mb-4 opacity-50">
                    <ImageIcon className="w-full h-full" />
                </div>

                {/* Status Badge */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-400/20 text-blue-600 rounded-lg backdrop-blur-sm">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-medium">Generating...</span>
                </div>
            </div>
        );
    }

    // If result image exists, render it?
    // User said "generated image displays right in there". 
    // Usually Konva renders images better for canvas operations (export, transform).
    // But if we want high visual fidelity interaction initially, HTML is fine.
    // However, for consistency with the rest of the canvas (which is Konva), we should probably let GenFrameLayer handle the result image display.
    // The user's request emphasized the "Generating" state and the "Icon".
    // "And that circled thing is an image icon" -> Referring to the placeholder icon during generation?

    // If we look at the screenshot 1: Blue background, Image Icon in center, "Generating..." at bottom.
    // That's exactly what I implemented above.

    // If status is success, we might want to hide this HTML overlay and let Konva render the image, 
    // OR render the image here as HTML.
    // Let's stick to HTML for the "Generating" state.

    return null;
}
