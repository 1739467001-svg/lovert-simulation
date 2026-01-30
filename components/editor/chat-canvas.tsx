"use client"

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Stage, Layer, Group, Image as KonvaImage, Rect, Circle, Line, Star, RegularPolygon, Text as KonvaText, Transformer } from 'react-konva';
import useImage from './use-image';
import { useCanvasStore } from '@/lib/store/canvas-store';
import { useAgentStore } from '@/lib/store/agent-store';
import { GenFrameLayer } from './layers/gen-frame-layer';
import { GeneratorOverlay } from './overlays/generator-overlay';
import { ContextMenu } from './context-menu';
import { ContextToolbar, QuickEditTab } from './context-toolbar';
import { LayerToolbar } from './layer-toolbar';
import { TextToolbar } from './text-toolbar';
import { QuickActionsPanel } from './quick-actions-panel';
import { EraseOverlay } from "./erase-overlay"
import { GenerativeOverlay } from "./generative-overlay"
import { ExplodeControlPanel } from './explode-control-panel';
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

            {/* Mockup Target Overlay */}
            {layer.isMockupTarget && (
                <Group
                    x={layer.x}
                    y={layer.y}
                    width={layer.width}
                    height={layer.height}
                >
                    <Rect
                        width={layer.width}
                        height={layer.height}
                        fill="rgba(0,0,0,0.4)"
                        stroke="#CCFF00"
                        strokeWidth={2}
                        dash={[10, 5]}
                        cornerRadius={4}
                    />
                    <Rect
                        x={(layer.width - 160) / 2}
                        y={(layer.height - 40) / 2}
                        width={160}
                        height={40}
                        fill="black"
                        cornerRadius={20}
                        opacity={0.8}
                    />
                    <KonvaText
                        x={0}
                        y={(layer.height - 40) / 2 + 12}
                        width={layer.width}
                        text="将图片拖放到这里"
                        align="center"
                        fill="white"
                        fontSize={14}
                        fontFamily="System-UI"
                        fontStyle="bold"
                    />
                    <KonvaText
                        x={0}
                        y={-25}
                        width={layer.width}
                        text="Mockup"
                        align="center"
                        fill="#CCFF00"
                        fontSize={12}
                        fontFamily="System-UI"
                        fontStyle="bold"
                    />
                </Group>
            )}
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
        setMockupState
    } = useCanvasStore();
    const { expandSidebar, setSidebarExpanded, addPendingAttachment } = useAgentStore();

    // SSR-safe dimensions with resize handling
    const { width: stageWidth, height: stageHeight, isClient } = useWindowDimensions();

    const [contextMenu, setContextMenu] = React.useState<{ x: number, y: number } | null>(null);
    const [selectionBounds, setSelectionBounds] = React.useState<any>(null);
    const [editingTextId, setEditingTextId] = React.useState<string | null>(null);
    // UI state for dragging to trigger re-renders for toolbar visibility
    const [isUiDragging, setIsUiDragging] = React.useState(false);
    const stageRef = useRef<any>(null);
    const [dragOverTargetId, setDragOverTargetId] = React.useState<string | null>(null);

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

        // 2. Mockup Feedback Logic
        if (mockupTargetId) {
            const targetLayer = layers.find(l => l.id === mockupTargetId)
            if (targetLayer) {
                // Check bounds using Canvas Coordinates
                const inBounds =
                    canvasPos.x >= targetLayer.x &&
                    canvasPos.x <= targetLayer.x + (targetLayer.width || 0) &&
                    canvasPos.y >= targetLayer.y &&
                    canvasPos.y <= targetLayer.y + (targetLayer.height || 0)

                if (inBounds) {
                    if (dragOverTargetId !== mockupTargetId) setDragOverTargetId(mockupTargetId)
                } else {
                    if (dragOverTargetId) setDragOverTargetId(null)
                }
            }
        }
    }, [screenToCanvas, updateLayer, mockupTargetId, layers, dragOverTargetId]);





    // ========== END CUSTOM DRAG SYSTEM ==========



    // Custom drag end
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
                            // Trigger Mockup Flow using new system
                            console.log("Mockup Drop Detected!", draggedLayer.src)

                            // Call the new applyMockup function
                            const { applyMockup } = useCanvasStore.getState()
                            applyMockup(draggedId, mockupTargetId).then(() => {
                                console.log("Mockup applied successfully")
                                
                                // Inject into chat history for context awareness
                                const { setChatHistory } = useAgentStore.getState();
                                if (setChatHistory) {
                                    setChatHistory((prev: any[]) => [
                                        ...prev,
                                        {
                                            type: 'user',
                                            content: `应用设计到产品图`
                                        },
                                        {
                                            type: 'assistant',
                                            content: 'Mockup 智能贴图完成！已自动应用透视变换、材质匹配和光影融合。'
                                        }
                                    ]);
                                }
                            }).catch((err: any) => {
                                console.error("Mockup Failed:", err)
                            })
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
        }
    }, [mockupTargetId, layers, projectId]);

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

        if (tool === 'rect') {
            addLayer({ type: 'rect', x: point.x - 50, y: point.y - 50, width: 100, height: 100, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'circle') {
            addLayer({ type: 'circle', x: point.x, y: point.y, radius: 50, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'triangle') {
            addLayer({ type: 'triangle', x: point.x, y: point.y, radius: 50, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'star') {
            addLayer({ type: 'star', x: point.x, y: point.y, innerRadius: 25, outerRadius: 50, fill: '#147DFF80', stroke: '#147DFF', strokeWidth: 2 });
        } else if (tool === 'text') {
            addLayer({ type: 'text', x: point.x - 50, y: point.y - 10, text: 'Click to edit', fontSize: 20, fill: '#000000' });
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
        // Disable automatic zoom on scroll.
        // Instead, map scroll wheel to panning (scrolling) the canvas.
        const newX = stagePos.x - e.evt.deltaX;
        const newY = stagePos.y - e.evt.deltaY;
        setStagePos({ x: newX, y: newY });
    }, [stagePos, setStagePos]);

    // SSR placeholder - don't render canvas until client-side
    if (!isClient) {
        return (
            <div className="relative flex-1 h-full bg-[#f5f5f5] overflow-hidden">
                <div className="absolute inset-0 bg-[#F9F9F9] flex items-center justify-center">
                    <div className="text-gray-400">Loading canvas...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="relative flex-1 h-full bg-[#f5f5f5] overflow-hidden group/canvas">
            {/* Checkerboard pattern for infinite canvas feel */}
            <div className="absolute inset-0 bg-[#F9F9F9]" />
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
                        return null;
                    })}

                    {/* Mockup Mode Overlay - 只在图片区域显示 */}
                    {mockupState === 'mockup_mode' && mockupTargetId && (() => {
                        const targetLayer = layers.find(l => l.id === mockupTargetId);
                        if (!targetLayer) return null;

                        // Calculate target specific props
                        const tw = (targetLayer.width || 800) * (targetLayer.scaleX || 1);
                        const th = (targetLayer.height || 800) * (targetLayer.scaleY || 1);

                        return (
                            <Group x={targetLayer.x} y={targetLayer.y} listening={false}>
                                {/* 蓝色半透明遮罩 - 只覆盖图片区域 */}
                                <Rect
                                    width={tw}
                                    height={th}
                                    fill="rgba(100, 200, 255, 0.2)"
                                    stroke="rgba(0, 180, 255, 1)"
                                    strokeWidth={2}
                                    cornerRadius={4}
                                />
                                
                                {/* 中央提示文字 */}
                                <Group x={tw / 2} y={th / 2}>
                                    {/* 深色背景 */}
                                    <Rect
                                        x={-100}
                                        y={-25}
                                        width={200}
                                        height={50}
                                        fill="rgba(0, 0, 0, 0.75)"
                                        cornerRadius={8}
                                    />
                                    {/* 提示文字 */}
                                    <KonvaText
                                        x={-100}
                                        y={-10}
                                        width={200}
                                        text="将图片拖放到这里"
                                        align="center"
                                        fontSize={16}
                                        fill="white"
                                        fontStyle="bold"
                                        listening={false}
                                    />
                                </Group>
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

            {/* Mockup Mode Label - 左上角标签 */}
            {mockupState === 'mockup_mode' && mockupTargetId && (() => {
                const targetLayer = layers.find(l => l.id === mockupTargetId);
                if (!targetLayer) return null;
                
                // 计算屏幕坐标
                const screenX = targetLayer.x * zoom + stagePos.x;
                const screenY = targetLayer.y * zoom + stagePos.y;
                const screenW = (targetLayer.width || 800) * (targetLayer.scaleX || 1) * zoom;
                const screenH = (targetLayer.height || 800) * (targetLayer.scaleY || 1) * zoom;
                
                return (
                    <>
                        {/* 左上角标签 */}
                        <div 
                            className="absolute z-[70] animate-in fade-in duration-200"
                            style={{
                                left: `${screenX}px`,
                                top: `${screenY - 40}px`
                            }}
                        >
                            <div className="flex items-center gap-2 bg-white rounded-lg shadow-md px-3 py-1.5 border border-gray-200">
                                <svg className="w-4 h-4 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                                    <polyline points="7.5 4.21 12 6.81 16.5 4.21" />
                                    <polyline points="7.5 19.79 7.5 14.6 3 12" />
                                    <polyline points="21 12 16.5 14.6 16.5 19.79" />
                                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                                    <line x1="12" y1="22.08" x2="12" y2="12" />
                                </svg>
                                <span className="text-sm font-semibold text-gray-700">Mockup</span>
                                <span className="text-xs text-gray-400">
                                    {Math.round(targetLayer.width || 0)} × {Math.round(targetLayer.height || 0)}
                                </span>
                            </div>
                        </div>
                        
                        {/* 右上角退出按钮 */}
                        <div 
                            className="absolute z-[70] animate-in fade-in duration-200"
                            style={{
                                left: `${screenX + screenW - 80}px`,
                                top: `${screenY - 40}px`
                            }}
                        >
                            <button
                                onClick={() => {
                                    setMockupState('idle')
                                    setMockupTargetId(null)
                                }}
                                className="bg-white hover:bg-gray-50 text-gray-700 rounded-lg shadow-md px-3 py-1.5 text-sm font-medium transition-colors border border-gray-200"
                            >
                                退出
                            </button>
                        </div>
                    </>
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
                    !isErasing && !isTextEditing && !isGenerativeFilling && (
                        <>
                            {/* Show LayerToolbar for multiple selections */}
                            {selectedIds.length > 1 ? (
                                !isQuickEditing && <LayerToolbar x={centerScreenX} y={screenY} />
                            ) : (
                                <>
                                    {/* Show TextToolbar for single text layer */}
                                    {layer?.type === 'text' ? (
                                        !isQuickEditing && <TextToolbar x={centerScreenX} y={screenY} />
                                    ) : (
                                        <>
                                            {/* Show ContextToolbar for single image layer */}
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

            {/* Explode Edit Mode Controls */}
            {isExploding && <ExplodeControlPanel />}
        </div>
    );
}
