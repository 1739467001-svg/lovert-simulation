"use client"

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Stage, Layer, Group, Image as KonvaImage, Rect, Circle, Line, Star, RegularPolygon, Text as KonvaText, Transformer } from 'react-konva';
import useImage from './use-image';
import { useCanvasStore } from '@/lib/store/canvas-store';
import { useAgentStore } from '@/lib/store/agent-store';
import { GenFrameLayer } from './layers/gen-frame-layer';
import { GeneratorOverlay } from './overlays/generator-overlay';
import { VideoGeneratorOverlay } from './video-generator-overlay';
import { ActiveGeneratorFrame } from './overlays/active-generator-frame';
import { ContextMenu } from './context-menu';
import { ContextToolbar, QuickEditTab } from './context-toolbar';
import { LayerToolbar } from './layer-toolbar';
import { TextToolbar } from './text-toolbar';
import { QuickActionsPanel } from './quick-actions-panel';
import { EraseOverlay } from "./erase-overlay"
import { GenerativeOverlay } from "./generative-overlay"
import { ExplodeControlPanel } from './explode-control-panel';
import { Minimap } from './minimap';
import { useKeyboardShortcuts } from '@/lib/hooks/use-keyboard-shortcuts';
import { v4 as uuidv4 } from 'uuid'

// --- SSR-Safe Window Dimensions Hook ---
function useWindowDimensions() {
    const [dimensions, setDimensions] = useState({ width: 1920, height: 1080 });
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        // Mark as client-side rendered
        setIsClient(true);

        // Set initial dimensions
        setDimensions({
            width: window.innerWidth,
            height: window.innerHeight
        });

        // Handle window resize
        const handleResize = () => {
            setDimensions({
                width: window.innerWidth,
                height: window.innerHeight
            });
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return { ...dimensions, isClient };
}

// --- Layer Renderers ---

// 实时预览图层组件
const RealtimePreviewLayer = ({ previewUrl, targetLayer }: { previewUrl: string; targetLayer: any }) => {
    const [image] = useImage(previewUrl);

    if (!image) return null;

    return (
        <KonvaImage
            image={image}
            x={targetLayer.x}
            y={targetLayer.y}
            width={targetLayer.width}
            height={targetLayer.height}
            scaleX={targetLayer.scaleX || 1}
            scaleY={targetLayer.scaleY || 1}
            rotation={targetLayer.rotation || 0}
            opacity={0.9}
            listening={false}
            shadowColor="rgba(0, 0, 0, 0.3)"
            shadowBlur={10}
            shadowOffset={{ x: 0, y: 4 }}
        />
    );
};

// --- Layer Renderers ---

const URLImageLayer = ({ layer, isSelected, onSelect, onChange, onDragStart, onEdit }: any) => {
    // Early return if no src
    if (!layer.src) {
        return null;
    }

    // Helper to proxy external images
    const getImageUrl = (src: string) => {
        if (!src) return '';
        if (src.startsWith('http')) {
            return `/api/image-proxy?url=${encodeURIComponent(src)}`
        }
        return src
    }

    const [image, imageStatus] = useImage(getImageUrl(layer.src), 'anonymous');
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    // Handle mouse down for custom drag
    const handleMouseDown = (e: any) => {
        if (onDragStart) {
            onDragStart(e);
        }
    };

    return (
        <>
            <KonvaImage
                onClick={onSelect}
                onTap={onSelect}
                onDblClick={(e) => {
                    // Smart Text Layer Conversion
                    if (layer.subtype === 'text-image' && layer.ocrText) {
                        e.cancelBubble = true;
                        onChange(layer.id, {
                            type: 'text',
                            text: layer.ocrText,
                            fontSize: layer.height ? layer.height * 0.8 : 40,
                            fontFamily: 'Inter',
                            fill: '#333333',
                            width: layer.width,
                            height: undefined, // Auto height
                            scaleX: 1,
                            scaleY: 1,
                            src: undefined, // Clear src
                            subtype: undefined
                        });
                        // Trigger edit mode immediately (might need delay for re-render, but usually fine)
                        if (onEdit) setTimeout(() => onEdit(layer.id), 50);
                    }
                }}
                ref={shapeRef}
                id={layer.id}
                image={image}
                x={layer.x}
                y={layer.y}
                width={layer.width}
                height={layer.height}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                rotation={layer.rotation}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                        rotation: node.rotation()
                    });
                }}
            />
            {layer.genStatus === 'generating' && (
                <Group>
                    <Rect
                        x={layer.x}
                        y={layer.y}
                        width={layer.width}
                        height={layer.height}
                        fill="rgba(0,0,0,0.6)"
                        cornerRadius={4}
                    />
                    <KonvaText
                        x={layer.x}
                        y={layer.y + (layer.height || 0) / 2 - 10}
                        width={layer.width}
                        text="Processing..."
                        align="center"
                        fill="white"
                        fontSize={16}
                        fontFamily="Arial"
                        fontStyle="bold"
                    />
                </Group>
            )}
            {imageStatus === 'loading' && (
                <Group>
                    <Rect
                        x={layer.x}
                        y={layer.y}
                        width={layer.width || 200}
                        height={layer.height || 200}
                        fill="rgba(200,200,200,0.3)"
                        cornerRadius={4}
                    />
                    <KonvaText
                        x={layer.x}
                        y={layer.y + ((layer.height || 200) / 2) - 10}
                        width={layer.width || 200}
                        text="Loading..."
                        align="center"
                        fill="#666"
                        fontSize={14}
                        fontFamily="Arial"
                    />
                </Group>
            )}
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                    boundBoxFunc={(oldBox, newBox) => {
                        if (newBox.width < 5 || newBox.height < 5) return oldBox;
                        return newBox;
                    }}
                />
            )}

            {/* Mockup Target Overlay - 已移除，统一在 Mockup Mode Overlay 中渲染 */}
        </>
    );
};

const RectLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    return (
        <>
            <Rect
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                width={layer.width}
                height={layer.height}
                fill={layer.fill}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                rotation={layer.rotation}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                        rotation: node.rotation()
                    })
                }}
            />
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                />
            )}
        </>
    );
};

const CircleLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    return (
        <>
            <Circle
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                radius={layer.radius || 50}
                fill={layer.fill}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                    })
                }}
            />
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                />
            )}
        </>
    );
};

const TriangleLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    return (
        <>
            <RegularPolygon
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                sides={3}
                radius={layer.radius || 50}
                fill={layer.fill}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                rotation={layer.rotation}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                        rotation: node.rotation()
                    })
                }}
            />
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                />
            )}
        </>
    );
};

const StarLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    return (
        <>
            <Star
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                numPoints={5}
                innerRadius={layer.innerRadius || 25}
                outerRadius={layer.outerRadius || 50}
                fill={layer.fill}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                rotation={layer.rotation}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                        rotation: node.rotation()
                    })
                }}
            />
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                />
            )}
        </>
    );
};

const VideoLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);
    const videoElement = React.useMemo(() => {
        const el = document.createElement('video');
        el.src = layer.src;
        el.loop = true;
        el.muted = true;
        el.autoplay = true;
        el.playsInline = true;
        el.crossOrigin = 'Anonymous';
        return el;
    }, [layer.src]);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    useEffect(() => {
        const video = videoElement;
        video.play();

        const layer_ref = shapeRef.current?.getLayer();
        const anim = new (window as any).Konva.Animation(() => {
            // No need to do anything here, just keep the animation running
            // to trigger layer redraws.
        }, layer_ref);

        anim.start();

        return () => {
            anim.stop();
            video.pause();
        };
    }, [videoElement]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    return (
        <>
            <KonvaImage
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                image={videoElement}
                x={layer.x}
                y={layer.y}
                width={layer.width}
                height={layer.height}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                rotation={layer.rotation}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                        rotation: node.rotation()
                    });
                }}
            />
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                />
            )}
        </>
    );
};

const TextLayer = ({ layer, isSelected, onSelect, onChange, onDragStart, onEdit }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    return (
        <>
            <KonvaText
                onClick={onSelect}
                onTap={onSelect}
                onDblClick={(e) => {
                    e.cancelBubble = true;
                    if (onEdit) onEdit();
                }}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                width={layer.width}
                text={layer.text}
                fontSize={layer.fontSize}
                fontFamily={layer.fontFamily}
                fontStyle={layer.fontStyle}
                textDecoration={layer.textDecoration}
                align={layer.textAlign}
                fill={layer.fillType === 'solid' || !layer.fillType ? layer.fill : undefined}
                fillPriority={layer.fillType === 'gradient' ? 'linear-gradient' : (layer.fillType === 'pattern' ? 'pattern' : 'color')}
                fillLinearGradientStartPoint={layer.fillGradientStart || { x: 0, y: 0 }}
                fillLinearGradientEndPoint={layer.fillGradientEnd || { x: 0, y: layer.height || layer.fontSize || 20 }}
                fillLinearGradientColorStops={
                    layer.fillGradientStops
                        ? layer.fillGradientStops.flatMap((s: any) => [s.offset, s.color])
                        : [0, layer.fill || '#000', 1, layer.fill || '#000']
                }
                rotation={layer.rotation}
                draggable={false}
                visible={layer.visible}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const activeAnchor = trRef.current?.getActiveAnchor();

                    // If resizing horizontally (middle-left/right), change WIDTH not Scale/FontSize
                    if (activeAnchor === 'middle-left' || activeAnchor === 'middle-right') {
                        node.scaleX(1);
                        node.scaleY(1);
                        onChange(layer.id, {
                            x: node.x(),
                            y: node.y(),
                            width: Math.max(20, node.width() * scaleX), // Enforce min width
                            rotation: node.rotation()
                        });
                        return; // Done
                    }

                    node.scaleX(1);
                    node.scaleY(1);
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        fontSize: (layer.fontSize || 20) * scaleX,
                        rotation: node.rotation()
                    })
                }}
            />
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    rotateEnabled={false}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right', 'middle-left', 'middle-right']}
                    anchorFill="#147DFF"
                    anchorStroke="#FFFFFF"
                    anchorStrokeWidth={2}
                    anchorSize={6}
                    anchorCornerRadius={999}
                    borderStroke="#147DFF"
                    borderStrokeWidth={1}
                />
            )}
        </>
    );
};

// --- Main Stage ---

export function ChatCanvas({ imageUrl }: { imageUrl: string | null }) {
    const {
        layers,
        selectedIds,
        selectLayer,
        updateLayer,
        projectId,
        tool,
        addLayer,
        setTool,
        zoom,
        setZoom,
        stagePos,
        setStagePos,
        downloadTrigger,
        resetDownload,
        isErasing,
        isTextEditing,
        isGenerativeFilling,
        isQuickEditing,
        isExploding,
        isMerging,
        finishMerge,
        mockupTargetId,
        setMockupTargetId,
        mockupState,
        setMockupState,
        mockupElements,
        mockupHoveredElementId,
        setMockupHoveredElementId,
        mockupDesignId,
        setMockupDesignId,
        mockupPreviewPosition,
        setMockupPreviewPosition,
        mockupRealtimePreviewUrl,
        setMockupRealtimePreviewUrl,
        cancelMockupPreview
    } = useCanvasStore();
    const { expandSidebar, setSidebarExpanded, addPendingAttachment } = useAgentStore();

    // 启用键盘快捷键
    useKeyboardShortcuts();

    // SSR-safe dimensions with resize handling
    const { width: stageWidth, height: stageHeight, isClient } = useWindowDimensions();

    const [contextMenu, setContextMenu] = React.useState<{ x: number, y: number } | null>(null);
    const [selectionBounds, setSelectionBounds] = React.useState<any>(null);
    const [editingTextId, setEditingTextId] = React.useState<string | null>(null);
    // UI state for dragging to trigger re-renders for toolbar visibility
    const [isUiDragging, setIsUiDragging] = React.useState(false);
    const stageRef = useRef<any>(null);
    const [dragOverTargetId, setDragOverTargetId] = React.useState<string | null>(null);
    const updateMockupTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const realtimePreviewTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // ========== CUSTOM DRAG SYSTEM (Lovart.ai style) ==========
    // Use refs to avoid React re-renders during drag for smooth performance
    const dragStateRef = useRef<{
        isDragging: boolean;
        draggedLayerId: string | null;
        startLayerPos: { x: number; y: number };
        startPointerPos: { x: number; y: number };
    }>({
        isDragging: false,
        draggedLayerId: null,
        startLayerPos: { x: 0, y: 0 },
        startPointerPos: { x: 0, y: 0 }
    });

    // Convert screen pointer position to canvas coordinates (accounting for zoom and pan)
    const screenToCanvas = useCallback((pointerPos: { x: number; y: number }) => {
        return {
            x: (pointerPos.x - stagePos.x) / zoom,
            y: (pointerPos.y - stagePos.y) / zoom
        };
    }, [stagePos, zoom]);

    // Custom drag start - triggered when clicking on an element
    const handleElementMouseDown = useCallback((e: any, layerId: string) => {
        // Don't drag if locked or using hand tool
        const layer = layers.find(l => l.id === layerId);
        if (!layer || layer.locked || tool === 'hand') return;

        // Prevent stage drag
        e.cancelBubble = true;

        const stage = e.target.getStage();
        const pointerPos = stage.getPointerPosition();
        const canvasPos = screenToCanvas(pointerPos);

        dragStateRef.current = {
            isDragging: true,
            draggedLayerId: layerId,
            startLayerPos: { x: layer.x, y: layer.y },
            startPointerPos: canvasPos
        };
        setIsUiDragging(true);

        // Select the layer
        selectLayer(layerId);
    }, [layers, tool, screenToCanvas, selectLayer]);

    // Custom drag move - update element position AND provide mockup feedback
    const handleStageMouseMove = useCallback((e: any) => {
        if (!dragStateRef.current.isDragging || !dragStateRef.current.draggedLayerId) {
            return;
        }

        const stage = e.target.getStage();
        if (!stage) return;

        const pointerPos = stage.getPointerPosition();
        if (!pointerPos) return;

        const canvasPos = screenToCanvas(pointerPos);

        // 1. Move the Layer
        const dx = canvasPos.x - dragStateRef.current.startPointerPos.x;
        const dy = canvasPos.y - dragStateRef.current.startPointerPos.y;
        const newX = dragStateRef.current.startLayerPos.x + dx;
        const newY = dragStateRef.current.startLayerPos.y + dy;
        updateLayer(dragStateRef.current.draggedLayerId, { x: newX, y: newY });

        // 2. Mockup Feedback Logic - 检测悬停在哪个元素上
        if (mockupTargetId && mockupElements.length > 0) {
            const targetLayer = layers.find(l => l.id === mockupTargetId)
            const draggedLayer = layers.find(l => l.id === dragStateRef.current.draggedLayerId)

            if (targetLayer && draggedLayer) {
                // 检查鼠标是否在目标图层内
                const inTargetBounds =
                    canvasPos.x >= targetLayer.x &&
                    canvasPos.x <= targetLayer.x + (targetLayer.width || 0) &&
                    canvasPos.y >= targetLayer.y &&
                    canvasPos.y <= targetLayer.y + (targetLayer.height || 0)

                if (inTargetBounds) {
                    // 计算相对于目标图层的位置
                    const relX = (canvasPos.x - targetLayer.x) / (targetLayer.width || 1)
                    const relY = (canvasPos.y - targetLayer.y) / (targetLayer.height || 1)

                    // 检查悬停在哪个元素上
                    let hoveredElement = null
                    for (const element of mockupElements) {
                        const box = element.boundingBox
                        if (
                            relX >= box.x &&
                            relX <= box.x + box.width &&
                            relY >= box.y &&
                            relY <= box.y + box.height
                        ) {
                            hoveredElement = element
                            break
                        }
                    }

                    if (hoveredElement && hoveredElement.id !== mockupHoveredElementId) {
                        setMockupHoveredElementId(hoveredElement.id)
                    } else if (!hoveredElement && mockupHoveredElementId) {
                        setMockupHoveredElementId(null)
                    }

                    // 3. 实时预览更新（防抖）
                    if (realtimePreviewTimeoutRef.current) {
                        clearTimeout(realtimePreviewTimeoutRef.current)
                    }

                    realtimePreviewTimeoutRef.current = setTimeout(() => {
                        const { updateRealtimePreview } = useCanvasStore.getState()
                        updateRealtimePreview(
                            dragStateRef.current.draggedLayerId!,
                            mockupTargetId,
                            hoveredElement?.id
                        ).catch((err: any) => {
                            console.error('[Mockup] Realtime preview failed:', err)
                        })
                    }, 100) // 100ms 防抖，快速响应
                } else {
                    if (mockupHoveredElementId) {
                        setMockupHoveredElementId(null)
                    }
                    // 清除实时预览
                    const { setMockupRealtimePreviewUrl } = useCanvasStore.getState()
                    setMockupRealtimePreviewUrl(null)
                }
            }
        }
    }, [screenToCanvas, updateLayer, mockupTargetId, layers, mockupElements, mockupHoveredElementId, setMockupHoveredElementId]);





    // ========== END CUSTOM DRAG SYSTEM ==========



    // Custom drag end - 拖拽即自动应用，支持再次调整
    const handleStageMouseUp = useCallback(() => {
        setIsUiDragging(false);

        if (dragStateRef.current.isDragging) {
            console.log("Drag end, checking drops");

            // Check for Mockup Drop Interaction
            if (mockupTargetId && dragStateRef.current.draggedLayerId) {
                const draggedId = dragStateRef.current.draggedLayerId

                if (draggedId !== mockupTargetId) {
                    const targetLayer = layers.find(l => l.id === mockupTargetId)
                    const draggedLayer = layers.find(l => l.id === draggedId)

                    if (targetLayer && draggedLayer && draggedLayer.type === 'image' && draggedLayer.src) {
                        const draggedCenter = {
                            x: draggedLayer.x + (draggedLayer.width || 0) / 2,
                            y: draggedLayer.y + (draggedLayer.height || 0) / 2
                        }

                        // Check if center of dragged layer is inside target layer
                        if (
                            draggedCenter.x >= targetLayer.x &&
                            draggedCenter.x <= targetLayer.x + (targetLayer.width || 0) &&
                            draggedCenter.y >= targetLayer.y &&
                            draggedCenter.y <= targetLayer.y + (targetLayer.height || 0)
                        ) {
                            console.log("Mockup Drop Detected! Applying perspective transform...")

                            // 清除实时预览
                            setMockupRealtimePreviewUrl(null)

                            // 获取目标元素（整个图片）
                            let targetElement = mockupElements.find(e => e.id === 'surface_1') || {
                                id: 'surface_1',
                                type: 'area' as const,
                                name: '整个图片',
                                boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                                confidence: 1.0
                            }

                            console.log(`[Mockup] Applying to: ${targetElement.name}`)

                            // 🔧 关键修复：不再自动缩放和定位，保持用户拖放的位置和大小
                            // 直接调用 AI 进行透视变形贴合

                            // 延迟应用 Mockup（防抖）
                            if (updateMockupTimeoutRef.current) {
                                clearTimeout(updateMockupTimeoutRef.current)
                            }

                            updateMockupTimeoutRef.current = setTimeout(() => {
                                const { applyMockup } = useCanvasStore.getState()

                                // 直接应用，不修改设计图层的位置和大小
                                applyMockup(draggedId, mockupTargetId, targetElement.id)
                                    .then(() => {
                                        console.log('[Mockup] Perspective transform applied successfully')

                                        // 注入聊天历史
                                        const { setChatHistory } = useAgentStore.getState();
                                        if (setChatHistory) {
                                            setChatHistory((prev: any[]) => [
                                                ...prev,
                                                {
                                                    type: 'user',
                                                    content: `应用设计到 ${targetElement.name}`
                                                },
                                                {
                                                    type: 'assistant',
                                                    content: 'Mockup 智能贴图完成！可以继续拖放其他设计图。点击 Rasterize 退出 Mockup 模式。'
                                                }
                                            ]);
                                        }
                                    })
                                    .catch((err: any) => {
                                        console.error('[Mockup] Apply failed:', err)
                                    })
                            }, 300) // 300ms 防抖
                        } else {
                            // 拖出目标区域，清除实时预览
                            setMockupRealtimePreviewUrl(null)
                        }
                    }
                }
            }

            dragStateRef.current = {
                isDragging: false,
                draggedLayerId: null,
                startLayerPos: { x: 0, y: 0 },
                startPointerPos: { x: 0, y: 0 }
            }
            setDragOverTargetId(null)
            setMockupHoveredElementId(null)
        }
    }, [mockupTargetId, layers, mockupHoveredElementId, mockupElements, setMockupHoveredElementId, setMockupRealtimePreviewUrl, updateLayer]);

    // ========== END CUSTOM DRAG SYSTEM ==========

    // Memoized callbacks for better performance
    const handleLayerChange = useCallback((id: string, attrs: any) => {
        updateLayer(id, attrs);
    }, [updateLayer]);

    const handleLayerSelect = useCallback((id: string) => {
        selectLayer(id);
    }, [selectLayer]);

    const handleStageClick = useCallback((e: any) => {
        const clickedOnEmpty = e.target === e.target.getStage();
        if (!clickedOnEmpty) return;

        if (tool === 'select' || tool === 'hand' || tool === 'mark') {
            const clickedOnEmptyStage = e.target === e.target.getStage();
            if (clickedOnEmptyStage) {
                selectLayer(null);
                setContextMenu(null);
            }
            return;
        }

        const stage = e.target.getStage();
        const point = stage.getPointerPosition();

        // 将屏幕坐标转换为画布坐标
        const canvasX = (point.x - stagePos.x) / zoom;
        const canvasY = (point.y - stagePos.y) / zoom;

        if (tool === 'rect') {
            addLayer({ type: 'rect', x: canvasX - 50, y: canvasY - 50, width: 100, height: 100, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'circle') {
            addLayer({ type: 'circle', x: canvasX, y: canvasY, radius: 50, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'triangle') {
            addLayer({ type: 'triangle', x: canvasX, y: canvasY, radius: 50, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'star') {
            addLayer({ type: 'star', x: canvasX, y: canvasY, innerRadius: 25, outerRadius: 50, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'text') {
            addLayer({ type: 'text', x: canvasX - 50, y: canvasY - 10, text: 'Click to edit', fontSize: 20, fill: '#000000' });
        } else if (tool === 'video-generator') {
            // 创建视频生成框
            const width = 1000;
            const height = 1000;
            const newLayer = addLayer({
                type: 'video_gen_frame',
                x: canvasX - width / 2,
                y: canvasY - height / 2,
                width,
                height,
                fill: 'rgba(59, 130, 246, 0.1)',
                stroke: '#3B82F6',
                strokeWidth: 2,
                rotation: 0,
                scaleX: 1,
                scaleY: 1
            });
            // 自动选中新创建的图层
            if (newLayer) {
                selectLayer(newLayer.id);
            }
            // 切换回选择工具
            setTool('select');
        } else if (tool === 'generator') {
            // Create Image Generator Frame
            const width = 1024;
            const height = 1024;
            const newLayer = addLayer({
                type: 'gen_frame',
                x: canvasX - width / 2,
                y: canvasY - height / 2,
                width,
                height,
                fill: 'rgba(59, 130, 246, 0.05)',
                stroke: '#3B82F6',
                strokeWidth: 1,
                rotation: 0,
                scaleX: 1,
                scaleY: 1
            });
            // Automatically select
            if (newLayer) {
                selectLayer(newLayer.id);
            }
            // Switch back to select
            setTool('select');
        }
    }, [tool, addLayer, selectLayer]);

    // Auto-save logic
    useEffect(() => {
        // Don't auto-save if in explode editing mode or erased
        if (!projectId || layers.length === 0 || isExploding) return

        const timer = setTimeout(async () => {
            console.log("[Canvas] Auto-saving...")

            // Generate thumbnail using the stage reference
            let thumbnail = null
            if (stageRef.current) {
                try {
                    // Create a data URL for the preview. Using low pixelRatio for smaller size.
                    thumbnail = stageRef.current.toDataURL({ pixelRatio: 0.2 })
                } catch (e) {
                    console.error("Failed to generate thumbnail:", e)
                }
            }

            try {
                await fetch(`/api/projects/${projectId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        content: layers,
                        thumbnail: thumbnail
                    })
                })
            } catch (err) {
                console.error("Auto-save failed:", err)
            }
        }, 1000) // 1 second debounce

        return () => clearTimeout(timer)
    }, [layers, projectId])

    // Update selection bounds whenever layers or selectedIds change
    useEffect(() => {
        if (selectedIds.length > 0 && layers.length > 0) {
            const selectedLayers = layers.filter(l => selectedIds.includes(l.id));
            if (selectedLayers.length > 0) {
                // Simplified bounds for now, could be improved with Konva's getClientRect
                const l = selectedLayers[0];
                setSelectionBounds({
                    x: l.x,
                    y: l.y,
                    width: l.width || 0,
                    height: l.height || 0
                });
            } else {
                setSelectionBounds(null);
            }
        } else {
            setSelectionBounds(null);
        }
    }, [selectedIds, layers]);

    const checkDeselect = useCallback((e: any) => {
        const clickedOnEmpty = e.target === e.target.getStage();
        if (clickedOnEmpty) {
            selectLayer(null);
            setContextMenu(null);
        }
    }, [selectLayer]);

    // Download Handler
    useEffect(() => {
        if (downloadTrigger === 0) return

        const stage = stageRef.current
        if (!stage) return

        try {
            let dataURL: string
            let filename = `lovart-export-${Date.now()}.png`

            if (selectedIds.length > 0) {
                // Download selected elements
                const selectedNodes = selectedIds.map(id => stage.findOne('#' + id)).filter(Boolean)

                if (selectedNodes.length === 1) {
                    const node = selectedNodes[0]
                    dataURL = node.toDataURL({ pixelRatio: 2 })
                } else if (selectedNodes.length > 1) {
                    // If multiple, we'd need to compute the bounding box of selection
                    // For now, let's just download the first one or the whole stage
                    dataURL = stage.toDataURL({ pixelRatio: 2 })
                } else {
                    dataURL = stage.toDataURL({ pixelRatio: 2 })
                }
            } else {
                // Download entire stage
                dataURL = stage.toDataURL({ pixelRatio: 2 })
            }

            // Trigger actual download
            const link = document.createElement('a')
            link.download = filename
            link.href = dataURL
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

            console.log("[Canvas] Download triggered successfully")

            // CRITICAL: Reset the trigger immediately so it doesn't fire again on selection changes
            resetDownload()
        } catch (error) {
            console.error("[Canvas] Download failed:", error)
            resetDownload()
        }
    }, [downloadTrigger]) // Remove selectedIds from dependencies

    const handleContextMenu = useCallback((e: any) => {
        e.evt.preventDefault();
        const stage = e.target.getStage();
        const pointerPosition = stage.getPointerPosition();

        // Show context menu at pointer position
        setContextMenu({
            x: pointerPosition.x + stage.container().getBoundingClientRect().left,
            y: pointerPosition.y + stage.container().getBoundingClientRect().top
        });
    }, []);

    const handleStageDragEnd = useCallback((e: any) => {
        setStagePos({ x: e.target.x(), y: e.target.y() });
    }, [setStagePos]);

    const handleWheel = useCallback((e: any) => {
        e.evt.preventDefault();

        const stage = e.target.getStage();
        const oldScale = stage.scaleX();
        const pointer = stage.getPointerPosition();

        // Ctrl/Cmd + Wheel = Zoom, otherwise Pan
        if (e.evt.ctrlKey || e.evt.metaKey) {
            // Zoom with mouse position as center
            const scaleBy = 1.05;
            const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;

            // Limit zoom range
            const clampedScale = Math.max(0.1, Math.min(5, newScale));

            const mousePointTo = {
                x: (pointer.x - stagePos.x) / oldScale,
                y: (pointer.y - stagePos.y) / oldScale,
            };

            const newPos = {
                x: pointer.x - mousePointTo.x * clampedScale,
                y: pointer.y - mousePointTo.y * clampedScale,
            };

            setZoom(clampedScale);
            setStagePos(newPos);
        } else {
            // Pan the canvas
            const newX = stagePos.x - e.evt.deltaX;
            const newY = stagePos.y - e.evt.deltaY;
            setStagePos({ x: newX, y: newY });
        }
    }, [stagePos, setStagePos, setZoom, zoom]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Space + Drag = Pan (hand tool)
            if (e.code === 'Space' && !e.repeat) {
                if (tool !== 'hand') {
                    setTool('hand');
                }
            }

            // Shift + 1 = Fit to Screen
            if (e.shiftKey && e.key === '1') {
                e.preventDefault();
                // Trigger fit to screen
                if (layers.length === 0) {
                    setZoom(1);
                    setStagePos({ x: 0, y: 0 });
                } else {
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
                    const contentCenterX = minX + contentWidth / 2;
                    const contentCenterY = minY + contentHeight / 2;

                    const padding = 100;
                    const scaleX = (window.innerWidth - padding * 2) / contentWidth;
                    const scaleY = (window.innerHeight - padding * 2) / contentHeight;
                    const newZoom = Math.min(scaleX, scaleY, 1);

                    const newX = window.innerWidth / 2 - contentCenterX * newZoom;
                    const newY = window.innerHeight / 2 - contentCenterY * newZoom;

                    setZoom(newZoom);
                    setStagePos({ x: newX, y: newY });
                }
            }

            // Ctrl/Cmd + 0 = Reset Zoom to 100%
            if ((e.ctrlKey || e.metaKey) && e.key === '0') {
                e.preventDefault();
                setZoom(1);
            }

            // Ctrl/Cmd + Plus = Zoom In
            if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
                e.preventDefault();
                setZoom(Math.min(5, zoom * 1.2));
            }

            // Ctrl/Cmd + Minus = Zoom Out
            if ((e.ctrlKey || e.metaKey) && e.key === '-') {
                e.preventDefault();
                setZoom(Math.max(0.1, zoom / 1.2));
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            // Release space = back to select tool
            if (e.code === 'Space') {
                if (tool === 'hand') {
                    setTool('select');
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [tool, setTool, zoom, setZoom, layers, setStagePos]);

    // No grid background - clean solid color like lovart.ai

    // SSR placeholder - don't render canvas until client-side
    if (!isClient) {
        return (
            <div className="relative flex-1 h-full bg-[#F5F5F7] overflow-hidden">
                <div className="absolute inset-0 bg-[#F5F5F7] flex items-center justify-center">
                    <div className="text-gray-400">Loading canvas...</div>
                </div>
            </div>
        );
    }

    return (
        <div className={`relative flex-1 h-full bg-[#F5F5F7] overflow-hidden group/canvas
            ${tool === 'video-generator' ? 'cursor-crosshair' : ''}
        `}>
            <Stage
                ref={stageRef}
                width={stageWidth}
                height={stageHeight}
                x={stagePos.x}
                y={stagePos.y}
                scaleX={zoom}
                scaleY={zoom}
                draggable={tool === 'hand' && !dragStateRef.current.isDragging}
                onClick={handleStageClick}
                onContextMenu={handleContextMenu}
                onDragEnd={handleStageDragEnd}
                onWheel={handleWheel}
                onMouseMove={handleStageMouseMove}
                onMouseUp={handleStageMouseUp}
                onMouseLeave={handleStageMouseUp}
                onTouchMove={handleStageMouseMove}
                onTouchEnd={handleStageMouseUp}
            >
                <Layer>
                    {/* Render Background Image from 'imageUrl' prop if passed (legacy dashboard support) */}
                    {imageUrl && <URLImageLayer layer={{ id: 'bg', src: imageUrl, x: 0, y: 0, width: 500, height: 500 }} isSelected={false} onSelect={() => { }} onChange={() => { }} />}

                    {layers.map((layer) => {
                        const isSelected = selectedIds.includes(layer.id);
                        const isEditing = editingTextId === layer.id;

                        // Debug: Log video layers
                        if (layer.type === 'video') {
                            console.log('[Canvas] Rendering video layer:', layer.id, layer.src)
                        }

                        if (layer.type === 'rect') {
                            return <RectLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        if (layer.type === 'circle') {
                            return <CircleLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        if (layer.type === 'triangle') {
                            return <TriangleLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        if (layer.type === 'star') {
                            return <StarLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        if (layer.type === 'text') {
                            return <TextLayer
                                key={layer.id}
                                layer={{ ...layer, visible: layer.visible && !isEditing }} // Hide if editing
                                isSelected={isSelected}
                                onSelect={() => selectLayer(layer.id)}
                                onChange={updateLayer}
                                onDragStart={(e: any) => handleElementMouseDown(e, layer.id)}
                                onEdit={() => setEditingTextId(layer.id)}
                            />
                        }
                        if (layer.type === 'image') {
                            return <URLImageLayer
                                key={layer.id}
                                layer={{ ...layer, isMockupTarget: layer.id === mockupTargetId }} // Pass simple boolean
                                isSelected={selectedIds.includes(layer.id)}
                                onSelect={() => handleLayerSelect(layer.id)}
                                onChange={handleLayerChange}
                                onDragStart={(e: any) => handleElementMouseDown(e, layer.id)}
                                onEdit={(id: string) => setEditingTextId(id)}
                            />
                        }
                        if (layer.type === 'video') {
                            return <VideoLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        if (layer.type === 'gen_frame') {
                            return <GenFrameLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        if (layer.type === 'video_gen_frame') {
                            return <GenFrameLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
                        }
                        return null;
                    })}

                    {/* 实时 Mockup 预览图层 */}
                    {mockupState === 'mockup_mode' && mockupTargetId && useCanvasStore.getState().mockupRealtimePreviewUrl && (() => {
                        const targetLayer = layers.find(l => l.id === mockupTargetId);
                        if (!targetLayer) return null;

                        return (
                            <RealtimePreviewLayer
                                key="realtime-preview"
                                previewUrl={useCanvasStore.getState().mockupRealtimePreviewUrl!}
                                targetLayer={targetLayer}
                            />
                        );
                    })()}

                    {/* Mockup Mode Overlay - 显示可贴合元素 */}
                    {mockupState === 'mockup_mode' && mockupTargetId && (() => {
                        const targetLayer = layers.find(l => l.id === mockupTargetId);
                        if (!targetLayer) return null;

                        const tw = (targetLayer.width || 800) * (targetLayer.scaleX || 1);
                        const th = (targetLayer.height || 800) * (targetLayer.scaleY || 1);

                        return (
                            <Group x={targetLayer.x} y={targetLayer.y} listening={false}>
                                {/* 整体半透明遮罩 - 覆盖整个图片 */}
                                <Rect
                                    x={0}
                                    y={0}
                                    width={tw}
                                    height={th}
                                    fill="rgba(0, 0, 0, 0.5)"
                                    listening={false}
                                />

                                {/* 边框 */}
                                <Rect
                                    x={0}
                                    y={0}
                                    width={tw}
                                    height={th}
                                    stroke="rgba(204, 255, 0, 1)"
                                    strokeWidth={3}
                                    dash={[10, 5]}
                                    cornerRadius={4}
                                    listening={false}
                                />

                                {/* 渲染每个可贴合元素 */}
                                {mockupElements.map((element) => {
                                    const box = element.boundingBox
                                    const ex = box.x * tw
                                    const ey = box.y * th
                                    const ew = box.width * tw
                                    const eh = box.height * th
                                    const isHovered = element.id === mockupHoveredElementId

                                    return (
                                        <Group key={element.id}>
                                            {/* 元素边框 - 悬停时显示红色高亮 */}
                                            <Rect
                                                x={ex}
                                                y={ey}
                                                width={ew}
                                                height={eh}
                                                stroke={isHovered ? 'rgba(255, 100, 100, 1)' : 'rgba(204, 255, 0, 0.6)'}
                                                strokeWidth={isHovered ? 3 : 2}
                                                dash={isHovered ? [] : [8, 4]}
                                                cornerRadius={4}
                                                listening={false}
                                            />

                                            {/* 悬停时显示元素名称标签 */}
                                            {isHovered && (
                                                <Group x={ex} y={ey - 30}>
                                                    <Rect
                                                        width={element.name.length * 14 + 24}
                                                        height={24}
                                                        fill="rgba(255, 100, 100, 0.95)"
                                                        cornerRadius={6}
                                                        shadowColor="rgba(0, 0, 0, 0.3)"
                                                        shadowBlur={8}
                                                        shadowOffset={{ x: 0, y: 2 }}
                                                    />
                                                    <KonvaText
                                                        x={12}
                                                        y={6}
                                                        text={element.name}
                                                        fontSize={14}
                                                        fill="white"
                                                        fontStyle="bold"
                                                        listening={false}
                                                    />
                                                </Group>
                                            )}
                                        </Group>
                                    )
                                })}

                                {/* 中央提示文字 - 只在没有悬停元素时显示 */}
                                {!mockupHoveredElementId && (
                                    <Group x={tw / 2} y={th / 2}>
                                        {/* 背景卡片 */}
                                        <Rect
                                            x={-120}
                                            y={-35}
                                            width={240}
                                            height={70}
                                            fill="rgba(0, 0, 0, 0.85)"
                                            cornerRadius={12}
                                            shadowColor="rgba(0, 0, 0, 0.5)"
                                            shadowBlur={20}
                                            shadowOffset={{ x: 0, y: 4 }}
                                        />

                                        {/* 图标 */}
                                        <Rect
                                            x={-15}
                                            y={-25}
                                            width={30}
                                            height={30}
                                            fill="rgba(204, 255, 0, 0.2)"
                                            cornerRadius={6}
                                        />

                                        {/* 提示文字 */}
                                        <KonvaText
                                            x={-120}
                                            y={10}
                                            width={240}
                                            text="将设计图拖放到这里"
                                            align="center"
                                            fontSize={16}
                                            fill="white"
                                            fontStyle="bold"
                                            listening={false}
                                        />
                                    </Group>
                                )}
                            </Group>
                        );
                    })()}
                </Layer>
            </Stage>

            {/* Text Editing Overlay */}
            {editingTextId && (() => {
                const layer = layers.find(l => l.id === editingTextId);
                if (!layer) return null;

                // transform style
                const style: React.CSSProperties = {
                    position: 'absolute',
                    left: `${(layer.x * zoom + stagePos.x)}px`,
                    top: `${(layer.y * zoom + stagePos.y)}px`,
                    width: `${(layer.width || 20) * zoom * (layer.scaleX || 1)}px`,
                    height: `${(layer.fontSize || 20) * 1.5 * zoom * (layer.scaleY || 1)}px`, // Adequate height
                    fontSize: `${(layer.fontSize || 20) * zoom * Math.abs(layer.scaleY || 1)}px`,
                    lineHeight: layer.lineHeight || 1,
                    fontFamily: layer.fontFamily || 'sans-serif',
                    color: layer.fill || 'black',
                    transform: `rotate(${layer.rotation}deg)`,
                    transformOrigin: 'top left',
                    background: 'transparent',
                    border: '1px dashed #147DFF',
                    padding: '0px',
                    margin: '0px',
                    outline: 'none',
                    resize: 'none',
                    overflow: 'hidden',
                    zIndex: 1000,
                    whiteSpace: 'pre-wrap'
                };

                return (
                    <textarea
                        autoFocus
                        value={layer.text || ''}
                        style={style}
                        onChange={(e) => updateLayer(layer.id, { text: e.target.value })}
                        onBlur={() => setEditingTextId(null)}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                                setEditingTextId(null)
                                e.stopPropagation();
                            }
                        }}
                    />
                )
            })()}

            {/* Mockup Mode Label - 左上角简洁标签（参考设计图） */}
            {mockupState === 'mockup_mode' && mockupTargetId && (() => {
                const targetLayer = layers.find(l => l.id === mockupTargetId);
                if (!targetLayer) return null;

                // 计算屏幕坐标
                const screenX = targetLayer.x * zoom + stagePos.x;
                const screenY = targetLayer.y * zoom + stagePos.y;

                return (
                    <div
                        className="absolute z-[70] animate-in fade-in duration-200"
                        style={{
                            left: `${screenX}px`,
                            top: `${screenY - 50}px`
                        }}
                    >
                        <div className="flex items-center gap-3 bg-white rounded-2xl shadow-lg px-4 py-2.5 border border-gray-100">
                            {/* Mock up 图标和文字 */}
                            <div className="flex items-center gap-2">
                                <svg className="w-5 h-5 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M15 4l3 3v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7l3-3" />
                                    <path d="M9 4a3 3 0 0 0 6 0" />
                                </svg>
                                <span className="text-sm font-medium text-gray-800">Mock up</span>
                            </div>

                            {/* 分隔线 */}
                            <div className="w-px h-5 bg-gray-200"></div>

                            {/* 栅格化按钮 */}
                            <button
                                onClick={() => {
                                    // 栅格化功能（将 Mockup 结果转为普通图层）
                                    setMockupState('idle')
                                    setMockupTargetId(null)
                                    setMockupHoveredElementId(null)
                                }}
                                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                栅格化
                            </button>

                            {/* 分隔线 */}
                            <div className="w-px h-5 bg-gray-200"></div>

                            {/* 尺寸 */}
                            <span className="text-sm text-gray-500">
                                {Math.round(targetLayer.width || 0)} × {Math.round(targetLayer.height || 0)}
                            </span>
                        </div>
                    </div>
                );
            })()}

            {/* Mockup Applied State - 显示提示可以继续调整 */}
            {mockupState === 'applied' && mockupDesignId && (() => {
                const designLayer = layers.find(l => l.id === mockupDesignId);
                const targetLayer = layers.find(l => l.id === mockupTargetId);
                if (!designLayer || !targetLayer) return null;

                const screenX = targetLayer.x * zoom + stagePos.x;
                const screenY = targetLayer.y * zoom + stagePos.y;

                return (
                    <div
                        className="absolute z-[80] animate-in fade-in duration-200"
                        style={{
                            left: `${screenX}px`,
                            top: `${screenY - 50}px`
                        }}
                    >
                        <div className="flex items-center gap-3 bg-white rounded-2xl shadow-lg px-4 py-2.5 border border-gray-100">
                            {/* 成功图标 */}
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                                    <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium text-gray-800">已应用</span>
                            </div>

                            {/* 分隔线 */}
                            <div className="w-px h-5 bg-gray-200"></div>

                            {/* 取消按钮 - 恢复原始图像 */}
                            <button
                                onClick={() => {
                                    cancelMockupPreview()
                                }}
                                className="text-sm text-gray-600 hover:text-red-600 transition-colors"
                            >
                                取消
                            </button>

                            {/* 分隔线 */}
                            <div className="w-px h-5 bg-gray-200"></div>

                            {/* 栅格化按钮 */}
                            <button
                                onClick={() => {
                                    // 栅格化功能（确认应用，清除状态）
                                    setMockupState('idle')
                                    setMockupTargetId(null)
                                    setMockupDesignId(null)
                                    setMockupHoveredElementId(null)
                                }}
                                className="text-sm text-green-600 hover:text-green-700 transition-colors font-medium"
                            >
                                确认
                            </button>
                        </div>
                    </div>
                );
            })()}

            {/* Floating UI */}
            {selectionBounds && (() => {
                const layer = layers.find(l => selectedIds.includes(l.id));
                if (!layer) return null;

                const scaleX = layer?.scaleX || 1;
                const scaleY = layer?.scaleY || 1;

                // Get layer name
                let layerName = (layer as any)?.name || '';
                if (!layerName && layer?.src) {
                    try {
                        const url = new URL(layer.src, window.location.origin);
                        const pathParts = url.pathname.split('/');
                        layerName = pathParts[pathParts.length - 1] || layer.type;
                    } catch {
                        layerName = layer.type || 'Image';
                    }
                }
                if (!layerName) layerName = layer?.type || 'Layer';

                // Calculate actual dimensions in canvas coordinates
                const layerWidth = (layer?.width || 0) * scaleX;
                const layerHeight = (layer?.height || 0) * scaleY;

                // Calculate screen coordinates from layer position
                const layerX = layer.x;
                const layerY = layer.y;

                // Convert canvas coordinates to screen coordinates
                const screenX = layerX * zoom + stagePos.x;
                const screenY = layerY * zoom + stagePos.y;
                const screenWidth = layerWidth * zoom;
                const screenHeight = layerHeight * zoom;

                // Calculate center X for toolbar
                const centerScreenX = screenX + screenWidth / 2;

                return (
                    !isUiDragging &&
                    !isErasing && !isTextEditing && !isGenerativeFilling && !mockupState.includes('mockup') && (
                        <>
                            {/* Show LayerToolbar for multiple selections */}
                            {selectedIds.length > 1 ? (
                                !isQuickEditing && <LayerToolbar x={centerScreenX} y={screenY} />
                            ) : (
                                <>
                                    {/* Show TextToolbar for single text layer */}
                                    {layer?.type === 'text' ? (
                                        !isQuickEditing && <TextToolbar x={centerScreenX} y={screenY} />
                                    ) : layer?.type === 'gen_frame' || layer?.type === 'video_gen_frame' ? (
                                        // 不显示任何工具栏（gen_frame 和 video_gen_frame 有自己的 overlay）
                                        null
                                    ) : (
                                        <>
                                            {/* Show ContextToolbar for single image layer (隐藏在 Mockup 模式) */}
                                            {!isQuickEditing && (
                                                <ContextToolbar
                                                    x={centerScreenX}
                                                    y={screenY}
                                                    layerName={layerName}
                                                    layerWidth={layerWidth}
                                                    layerHeight={layerHeight}
                                                    screenWidth={screenWidth}
                                                    screenHeight={screenHeight}
                                                    screenX={screenX}
                                                />
                                            )}
                                            {/* Always show QuickEditTab for image layers */}
                                            <QuickEditTab
                                                x={centerScreenX}
                                                y={screenY + screenHeight + 16}
                                                width={screenWidth}
                                            />
                                        </>
                                    )}
                                </>
                            )}
                        </>
                    )
                );
            })()}



            <EraseOverlay />
            <GenerativeOverlay />

            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    onClose={() => setContextMenu(null)}
                />
            )}

            {/* HTML Overlays for selected gen_frame */}
            {layers.filter(l => l.type === 'gen_frame' && selectedIds.includes(l.id)).map(layer => (
                <GeneratorOverlay key={`overlay-${layer.id}`} layerId={layer.id} />
            ))}

            {/* Active Generator Frame Content (Loading States) - for ALL gen_frame layers */}
            {layers.filter(l => l.type === 'gen_frame' && l.genStatus === 'generating').map(layer => (
                <ActiveGeneratorFrame key={`active-frame-${layer.id}`} layer={layer} />
            ))}

            {/* HTML Overlays for selected video_gen_frame */}
            {layers.filter(l => l.type === 'video_gen_frame' && selectedIds.includes(l.id)).map(layer => (
                <VideoGeneratorOverlay key={`video-overlay-${layer.id}`} layerId={layer.id} />
            ))}

            {/* Explode Edit Mode Controls */}
            {isExploding && <ExplodeControlPanel />}

            {/* Minimap Navigator */}
            <Minimap />
        </div>
    );
}
