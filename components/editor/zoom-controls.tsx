"use client"

import React from 'react';
import { useCanvasStore } from '@/lib/store/canvas-store';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export function ZoomControls() {
    const { zoom, setZoom, stagePos, setStagePos, layers } = useCanvasStore();

    const handleZoomIn = () => {
        const newZoom = Math.min(5, zoom * 1.2);
        setZoom(newZoom);
    };

    const handleZoomOut = () => {
        const newZoom = Math.max(0.1, zoom / 1.2);
        setZoom(newZoom);
    };

    const handleFitToScreen = () => {
        if (layers.length === 0) {
            // Reset to center if no layers
            setZoom(1);
            setStagePos({ x: 0, y: 0 });
            return;
        }

        // Calculate bounding box of all layers
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        layers.forEach(layer => {
            const x = layer.x;
            const y = layer.y;
            const width = (layer.width || 0) * (layer.scaleX || 1);
            const height = (layer.height || 0) * (layer.scaleY || 1);
            
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x + width);
            maxY = Math.max(maxY, y + height);
        });

        const contentWidth = maxX - minX;
        const contentHeight = maxY - minY;
        const contentCenterX = minX + contentWidth / 2;
        const contentCenterY = minY + contentHeight / 2;

        // Get window dimensions
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        // Calculate zoom to fit with padding
        const padding = 100;
        const scaleX = (windowWidth - padding * 2) / contentWidth;
        const scaleY = (windowHeight - padding * 2) / contentHeight;
        const newZoom = Math.min(scaleX, scaleY, 1); // Don't zoom in beyond 100%

        // Calculate position to center content
        const newX = windowWidth / 2 - contentCenterX * newZoom;
        const newY = windowHeight / 2 - contentCenterY * newZoom;

        setZoom(newZoom);
        setStagePos({ x: newX, y: newY });
    };

    const handleResetZoom = () => {
        setZoom(1);
    };

    const zoomPercentage = Math.round(zoom * 100);

    return (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-white rounded-xl shadow-lg border border-gray-200 p-2">
            {/* Zoom Out */}
            <button
                onClick={handleZoomOut}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="缩小 (Ctrl + 滚轮向下)"
            >
                <ZoomOut className="w-4 h-4 text-gray-700" />
            </button>

            {/* Zoom Percentage Display (clickable to reset) */}
            <button
                onClick={handleResetZoom}
                className="px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors min-w-[60px]"
                title="重置为 100%"
            >
                {zoomPercentage}%
            </button>

            {/* Zoom In */}
            <button
                onClick={handleZoomIn}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="放大 (Ctrl + 滚轮向上)"
            >
                <ZoomIn className="w-4 h-4 text-gray-700" />
            </button>

            {/* Divider */}
            <div className="w-px h-6 bg-gray-200" />

            {/* Fit to Screen */}
            <button
                onClick={handleFitToScreen}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="适应屏幕 (Shift + 1)"
            >
                <Maximize2 className="w-4 h-4 text-gray-700" />
            </button>
        </div>
    );
}
