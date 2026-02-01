"use client"

import React, { useRef, useEffect, useState } from 'react';
import { useCanvasStore } from '@/lib/store/canvas-store';
import { X } from 'lucide-react';

export function Minimap() {
    const { layers, zoom, stagePos, setZoom, setStagePos } = useCanvasStore();
    const [isVisible, setIsVisible] = useState(true);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDragging, setIsDragging] = useState(false);

    // Minimap dimensions
    const minimapWidth = 200;
    const minimapHeight = 150;
    const padding = 10;

    useEffect(() => {
        if (!canvasRef.current || layers.length === 0) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear canvas
        ctx.clearRect(0, 0, minimapWidth, minimapHeight);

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

        // Add padding to content bounds
        const paddedMinX = minX - contentWidth * 0.1;
        const paddedMinY = minY - contentHeight * 0.1;
        const paddedMaxX = maxX + contentWidth * 0.1;
        const paddedMaxY = maxY + contentHeight * 0.1;
        const paddedWidth = paddedMaxX - paddedMinX;
        const paddedHeight = paddedMaxY - paddedMinY;

        // Calculate scale to fit minimap
        const scaleX = (minimapWidth - padding * 2) / paddedWidth;
        const scaleY = (minimapHeight - padding * 2) / paddedHeight;
        const scale = Math.min(scaleX, scaleY);

        // Draw background
        ctx.fillStyle = '#F9F9F9';
        ctx.fillRect(0, 0, minimapWidth, minimapHeight);

        // Draw layers
        layers.forEach(layer => {
            const x = (layer.x - paddedMinX) * scale + padding;
            const y = (layer.y - paddedMinY) * scale + padding;
            const width = ((layer.width || 0) * (layer.scaleX || 1)) * scale;
            const height = ((layer.height || 0) * (layer.scaleY || 1)) * scale;

            // Draw layer rectangle
            ctx.fillStyle = layer.type === 'image' || layer.type === 'video' ? '#147DFF' : '#94A3B8';
            ctx.fillRect(x, y, width, height);
            
            // Draw border
            ctx.strokeStyle = '#64748B';
            ctx.lineWidth = 0.5;
            ctx.strokeRect(x, y, width, height);
        });

        // Draw viewport rectangle
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        
        const viewportLeft = -stagePos.x / zoom;
        const viewportTop = -stagePos.y / zoom;
        const viewportWidth = windowWidth / zoom;
        const viewportHeight = windowHeight / zoom;

        const vpX = (viewportLeft - paddedMinX) * scale + padding;
        const vpY = (viewportTop - paddedMinY) * scale + padding;
        const vpW = viewportWidth * scale;
        const vpH = viewportHeight * scale;

        ctx.strokeStyle = '#147DFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(vpX, vpY, vpW, vpH);
        
        ctx.fillStyle = 'rgba(20, 125, 255, 0.1)';
        ctx.fillRect(vpX, vpY, vpW, vpH);

    }, [layers, zoom, stagePos]);

    const handleMinimapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (layers.length === 0) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        // Calculate bounding box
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
        const paddedMinX = minX - contentWidth * 0.1;
        const paddedMinY = minY - contentHeight * 0.1;
        const paddedMaxX = maxX + contentWidth * 0.1;
        const paddedMaxY = maxY + contentHeight * 0.1;
        const paddedWidth = paddedMaxX - paddedMinX;
        const paddedHeight = paddedMaxY - paddedMinY;

        const scaleX = (minimapWidth - padding * 2) / paddedWidth;
        const scaleY = (minimapHeight - padding * 2) / paddedHeight;
        const scale = Math.min(scaleX, scaleY);

        // Convert minimap coordinates to canvas coordinates
        const canvasX = (clickX - padding) / scale + paddedMinX;
        const canvasY = (clickY - padding) / scale + paddedMinY;

        // Center viewport on clicked position
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        
        const newX = windowWidth / 2 - canvasX * zoom;
        const newY = windowHeight / 2 - canvasY * zoom;

        setStagePos({ x: newX, y: newY });
    };

    if (!isVisible || layers.length === 0) return null;

    return (
        <div className="fixed bottom-6 left-6 z-50 bg-white rounded-xl shadow-lg border border-gray-200 p-3">
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-700">导航器</span>
                <button
                    onClick={() => setIsVisible(false)}
                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                >
                    <X className="w-3 h-3 text-gray-500" />
                </button>
            </div>

            {/* Minimap Canvas */}
            <canvas
                ref={canvasRef}
                width={minimapWidth}
                height={minimapHeight}
                className="cursor-pointer border border-gray-200 rounded"
                onClick={handleMinimapClick}
                onMouseDown={() => setIsDragging(true)}
                onMouseUp={() => setIsDragging(false)}
                onMouseLeave={() => setIsDragging(false)}
                onMouseMove={(e) => {
                    if (isDragging) {
                        handleMinimapClick(e);
                    }
                }}
            />
        </div>
    );
}

// Toggle button for minimap
export function MinimapToggle() {
    const [isVisible, setIsVisible] = useState(true);
    const { layers } = useCanvasStore();

    if (layers.length === 0) return null;

    if (isVisible) return <Minimap />;

    return (
        <button
            onClick={() => setIsVisible(true)}
            className="fixed bottom-6 left-6 z-50 bg-white rounded-xl shadow-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
            显示导航器
        </button>
    );
}

