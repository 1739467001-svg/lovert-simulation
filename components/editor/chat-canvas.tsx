"use client"

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Stage, Layer, Group, Image as KonvaImage, Rect, Circle, Line, Star, RegularPolygon, Text as KonvaText, Transformer } from 'react-konva';
import Konva from 'konva';
import useImage from './use-image';
import { useCanvasStore } from '@/lib/store/canvas-store';
import { useAgentStore } from '@/lib/store/agent-store';
import { GenFrameLayer } from './layers/gen-frame-layer';
import { GeneratorOverlay } from './overlays/generator-overlay';
import { VideoGeneratorOverlay } from './video-generator-overlay';
import { ActiveGeneratorFrame } from './overlays/active-generator-frame';
import { ContextMenu } from './context-menu';
import { ContextToolbar, QuickEditTab } from './context-toolbar';
import { ContextToolbar as ContextToolbarMulti } from './context-toolbar-multi';
import { LayerToolbar } from './layer-toolbar';
import { TextToolbar } from './text-toolbar';
import { ShapeToolbar } from './shape-toolbar';
import { QuickActionsPanel } from './quick-actions-panel';
import { EraseOverlay } from "./erase-overlay"
import { GenerativeOverlay } from "./generative-overlay"
import { Maximize2, X } from 'lucide-react';

import { Minimap } from './minimap';
import { useKeyboardShortcuts } from '@/lib/hooks/use-keyboard-shortcuts';
import { v4 as uuidv4 } from 'uuid'

const CURSOR_PENCIL = `url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImJsYWNrIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE3IDNhMi44NSAyLjgzIDAgMSAxIDQgNEw3LjUgMjAuNSAyIDIybDEuNS01LjVaIi8+PHBhdGggZD0ibTE1IDUgNCA0Ii8+PC9zdmc+') 0 24, auto`
const CURSOR_PEN = `url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImJsYWNrIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTEyIDE5IDctNyAzIDMtNyA3LTMtM3oiLz48cGF0aCBkPSJtMTggMTMtMS41LTcuNUwyIDJsMy41IDE0LjVMMTMgMThsNS01eiIvPjxwYXRoIGQ9Im0yIDIgNy41ODYgNy41ODYiLz48Y2lyY2xlIGN4PSIxMSIgY3k9IjExIiByPSIyIi8+PC9zdmc+') 0 0, auto`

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

        // Helper to get stage-relative pointer position
        const getRelativePointerPosition = (node: any) => {
            const transform = node.getAbsoluteTransform().copy()
            transform.invert()
            const pos = node.getStage().getPointerPosition()
            return transform.point(pos)
        }

        // --- Handle Marking ---
        // This block seems to be misplaced within useWindowDimensions.
        // It looks like it belongs in a handleStageClick function, which is not provided in the snippet.
        // I will insert it as requested, but note that 'tool', 'e', and 'addMarker' are not defined in this scope.
        // Assuming 'tool' and 'addMarker' would be passed as props or come from a store, and 'e' is the event object.
        /*
        if (tool === 'mark') {
            const stage = e.target.getStage()
            if (!stage) return
            
            // Get pointer position relative to stage (handling zoom/pan)
            // But for markers, we usually want them in "world" coordinates or relative to the stage offset?
            // The canvas store `addMarker` expects x, y. 
            // Existing logic uses `getRelativePointerPosition` generally for layer creation?
            // Let's use the simplest pointer position relative to the stage transform.
            
            // Actually, we want the marker to stick to the canvas content, so it should be in "Content Space".
            // Stage has position (stagePos) and scale (zoom).
            // contentX = (pointerX - stagePos.x) / zoom
            
            const pointer = stage.getPointerPosition()
            if (!pointer) return

            const { zoom, stagePos } = useCanvasStore.getState()
            const x = (pointer.x - stagePos.x) / zoom
            const y = (pointer.y - stagePos.y) / zoom

            addMarker(x, y)
            
            // Optional: Switch back to select tool? Or keep marking?
            // Usually keep marking is better for multiple points.
            return
        }
        */
        // --- Handle Text Handling ---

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

// Helper to extract effect props from layer effects
const getEffectProps = (layer: any) => {
    if (!layer.effects || layer.effects.length === 0) return {};

    const props: any = {};

    // Default values if not specified by effects
    let hasShadow = false;
    let hasStroke = false;

    layer.effects.forEach((effect: any) => {
        if (!effect.isEnabled) return;

        if (effect.type === 'dropShadow') {
            hasShadow = true;
            props.shadowColor = effect.params.color || '#000000';
            props.shadowBlur = effect.params.blur || 0;
            props.shadowOffset = {
                x: effect.params.offsetX || 0,
                y: effect.params.offsetY || 0
            };
            props.shadowOpacity = effect.params.opacity ?? 0.5;
        } else if (effect.type === 'outerGlow') {
            hasShadow = true;
            props.shadowColor = effect.params.color || '#ffcc00';
            props.shadowBlur = effect.params.blur || 20;
            props.shadowOffset = { x: 0, y: 0 };
            props.shadowOpacity = effect.params.opacity ?? 0.8;
        } else if (effect.type === 'stroke') {
            hasStroke = true;
            props.stroke = effect.params.color || '#000000';
            props.strokeWidth = effect.params.size || 1;
        }
    });

    return props;
};

// --- Layer Renderers ---

const URLImageLayer = ({ layer, isSelected, onSelect, onChange, onDragStart, onEdit }: any) => {
    // Early return if no src
    if (!layer.src) {
        return null;
    }

    // Helper to proxy external images
    const getImageUrl = (src: string) => {
        if (!src || typeof src !== 'string') return '';

        // Bypass proxy for domains that support CORS
        if (src.includes('replicate.delivery')) {
            return src;
        }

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

    const effectProps = getEffectProps(layer);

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
                opacity={layer.opacity !== undefined ? layer.opacity : 1}
                globalCompositeOperation={layer.blendMode || 'source-over'}
                {...effectProps}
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
    const shapeRef = useRef<any>(null); // Ref points to the Group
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

    const effectProps = getEffectProps(layer);


    return (
        <>
            <Group
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                rotation={layer.rotation}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                draggable={false}
                visible={layer.visible}
                onMouseDown={layer.locked ? undefined : handleMouseDown}
                onTouchStart={layer.locked ? undefined : handleMouseDown}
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
            >
                {/* Main Rect Shape */}
                <Rect
                    width={layer.width}
                    height={layer.height}
                    fill={layer.fill}
                    opacity={layer.opacity !== undefined ? layer.opacity : 1}
                    globalCompositeOperation={layer.blendMode || 'source-over'}
                    {...effectProps}
                // Removing x,y,rotation,scale from here as they are on Group now
                // Removing draggable/events from here as they are on Group
                />

                {/* Inner Effects (Inner Shadow, Inner Glow, Bevel) */}
                {layer.effects?.filter((e: any) => (e.type === 'innerShadow' || e.type === 'innerGlow' || e.type === 'bevel') && e.isEnabled).map((effect: any) => (
                    <Group
                        key={effect.id}
                        clipX={0}
                        clipY={0}
                        clipWidth={layer.width}
                        clipHeight={layer.height}
                    >
                        {/* Bevel renders two shadows: Highlight and Shadow */}
                        {effect.type === 'bevel' ? (
                            <>
                                {/* Highlight Caster (Top-Left) */}
                                <Rect
                                    x={-25}
                                    y={-25}
                                    width={layer.width + 50}
                                    height={layer.height + 50}
                                    strokeWidth={50}
                                    shadowColor={effect.params.highlightColor || '#ffffff'}
                                    shadowBlur={effect.params.blur || 5}
                                    shadowOffsetX={-(effect.params.size || 5)}
                                    shadowOffsetY={-(effect.params.size || 5)}
                                    shadowOpacity={effect.params.opacity ?? 1}
                                    stroke={'black'}
                                />
                                {/* Shadow Caster (Bottom-Right) */}
                                <Rect
                                    x={-25}
                                    y={-25}
                                    width={layer.width + 50}
                                    height={layer.height + 50}
                                    strokeWidth={50}
                                    shadowColor={effect.params.shadowColor || '#000000'}
                                    shadowBlur={effect.params.blur || 5}
                                    shadowOffsetX={effect.params.size || 5}
                                    shadowOffsetY={effect.params.size || 5}
                                    shadowOpacity={effect.params.opacity ?? 1}
                                    stroke={'black'}
                                />
                            </>
                        ) : (
                            /* Standard Inner Shadow/Glow Caster */
                            <Rect
                                x={-25}
                                y={-25}
                                width={layer.width + 50}
                                height={layer.height + 50}
                                strokeWidth={50}
                                shadowColor={effect.params.color || (effect.type === 'innerGlow' ? '#ffffff' : '#000000')}
                                shadowBlur={effect.params.blur || (effect.type === 'innerGlow' ? 20 : 10)}
                                shadowOffsetX={effect.params.offsetX || 0}
                                shadowOffsetY={effect.params.offsetY || 0}
                                shadowOpacity={effect.params.opacity ?? 0.5}
                                stroke={'black'}
                            />
                        )}
                    </Group>
                ))}
            </Group>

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
    const shapeRef = useRef<any>(null); // Ref points to the Group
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

    const effectProps = getEffectProps(layer);
    const radius = layer.radius || 50;

    return (
        <>
            <Group
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                draggable={false}
                visible={layer.visible}
                onMouseDown={layer.locked ? undefined : handleMouseDown}
                onTouchStart={layer.locked ? undefined : handleMouseDown}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        scaleX: node.scaleX(),
                        scaleY: node.scaleY(),
                    })
                }}
            >
                <Circle
                    radius={radius}
                    fill={layer.fill}
                    opacity={layer.opacity !== undefined ? layer.opacity : 1}
                    globalCompositeOperation={layer.blendMode || 'source-over'}
                    {...effectProps}
                />

                {/* Inner Effects (Inner Shadow, Inner Glow, Bevel) */}
                {layer.effects?.filter((e: any) => (e.type === 'innerShadow' || e.type === 'innerGlow' || e.type === 'bevel') && e.isEnabled).map((effect: any) => (
                    <Group
                        key={effect.id}
                        clipFunc={(ctx) => {
                            ctx.arc(0, 0, radius, 0, Math.PI * 2, false);
                        }}
                    >
                        {effect.type === 'bevel' ? (
                            <>
                                {/* Highlight Caster */}
                                <Circle
                                    radius={radius + 25}
                                    strokeWidth={50}
                                    stroke="black"
                                    shadowColor={effect.params.highlightColor || '#ffffff'}
                                    shadowBlur={effect.params.blur || 5}
                                    shadowOffsetX={-(effect.params.size || 5)}
                                    shadowOffsetY={-(effect.params.size || 5)}
                                    shadowOpacity={effect.params.opacity ?? 1}
                                />
                                {/* Shadow Caster */}
                                <Circle
                                    radius={radius + 25}
                                    strokeWidth={50}
                                    stroke="black"
                                    shadowColor={effect.params.shadowColor || '#000000'}
                                    shadowBlur={effect.params.blur || 5}
                                    shadowOffsetX={effect.params.size || 5}
                                    shadowOffsetY={effect.params.size || 5}
                                    shadowOpacity={effect.params.opacity ?? 1}
                                />
                            </>
                        ) : (
                            <Circle
                                radius={radius + 25} // Radius + half stroke width (50/2)
                                strokeWidth={50}
                                stroke="black"
                                shadowColor={effect.params.color || (effect.type === 'innerGlow' ? '#ffffff' : '#000000')}
                                shadowBlur={effect.params.blur || (effect.type === 'innerGlow' ? 20 : 10)}
                                shadowOffsetX={effect.params.offsetX || 0}
                                shadowOffsetY={effect.params.offsetY || 0}
                                shadowOpacity={effect.params.opacity ?? 0.5}
                            />
                        )}
                    </Group>
                ))}
            </Group>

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

    const effectProps = getEffectProps(layer);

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
                opacity={layer.opacity !== undefined ? layer.opacity : 1}
                globalCompositeOperation={layer.blendMode || 'source-over'}
                draggable={false}
                visible={layer.visible}
                onMouseDown={layer.locked ? undefined : handleMouseDown}
                onTouchStart={layer.locked ? undefined : handleMouseDown}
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
                {...effectProps}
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

    const effectProps = getEffectProps(layer);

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
                opacity={layer.opacity !== undefined ? layer.opacity : 1}
                globalCompositeOperation={layer.blendMode || 'source-over'}
                draggable={false}
                visible={layer.visible}
                onMouseDown={layer.locked ? undefined : handleMouseDown}
                onTouchStart={layer.locked ? undefined : handleMouseDown}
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
                {...effectProps}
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
        // Proxy the video URL to handle CORS for canvas rendering
        const proxiedUrl = layer.src?.startsWith('http')
            ? `/api/image-proxy?url=${encodeURIComponent(layer.src)}`
            : layer.src;

        el.src = proxiedUrl;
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
        const anim = new Konva.Animation(() => {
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

    const effectProps = getEffectProps(layer);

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
                opacity={layer.opacity !== undefined ? layer.opacity : 1}
                globalCompositeOperation={layer.blendMode || 'source-over'}
                draggable={false}
                visible={layer.visible}
                onMouseDown={layer.locked ? undefined : handleMouseDown}
                onTouchStart={layer.locked ? undefined : handleMouseDown}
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
                {...effectProps}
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
    const groupRef = useRef<any>(null);
    const trRef = useRef<any>(null);
    const textRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && groupRef.current) {
            trRef.current.nodes([groupRef.current]);
            trRef.current.forceUpdate();
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected, layer.text, layer.fontSize, layer.fontFamily, layer.fontStyle, layer.width]);

    // Cache the group for inner effects (source-atop) to work
    useEffect(() => {
        if (groupRef.current) {
            const node = groupRef.current;
            if (node.width() > 0 && node.height() > 0) {
                node.cache();
                node.getLayer()?.batchDraw();
            }
        }
    }, [layer]);

    const handleMouseDown = (e: any) => {
        if (onDragStart) onDragStart(e);
    };

    const effectProps = getEffectProps(layer);

    // Properties shared between main text and shadow casters
    const textProps = {
        text: layer.text,
        fontFamily: layer.fontFamily,
        fontSize: layer.fontSize,
        fontStyle: layer.fontStyle,
        textDecoration: layer.textDecoration,
        align: layer.textAlign,
        width: layer.width,
        lineHeight: layer.lineHeight,
        letterSpacing: layer.letterSpacing,
    };

    return (
        <>
            <Group
                ref={groupRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                rotation={layer.rotation}
                opacity={layer.opacity !== undefined ? layer.opacity : 1}
                globalCompositeOperation={layer.blendMode || 'source-over'}
                draggable={false}
                visible={layer.visible}
                onMouseDown={layer.locked ? undefined : handleMouseDown}
                onTouchStart={layer.locked ? undefined : handleMouseDown}
                onClick={onSelect}
                onTap={onSelect}
                onDblClick={(e) => {
                    e.cancelBubble = true;
                    if (onEdit) onEdit();
                }}
                {...effectProps} // Apply outer effects (drop shadow, stroke) to the group
                onTransformEnd={(e) => {
                    const node = groupRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    const activeAnchor = trRef.current?.getActiveAnchor();

                    // If resizing horizontally (middle-left/right), change WIDTH not Scale/FontSize
                    if (activeAnchor === 'middle-left' || activeAnchor === 'middle-right') {
                        node.scaleX(1);
                        node.scaleY(1);

                        // Calculate base width: use layer.width if set, otherwise fallback to Text node width (Auto Width case)
                        const textNode = node.findOne('Text');
                        const baseWidth = layer.width || (textNode ? textNode.width() : 0);

                        onChange(layer.id, {
                            x: node.x(),
                            y: node.y(),
                            width: Math.max(20, baseWidth * scaleX),
                            rotation: node.rotation()
                        });
                        return;
                    }

                    // If resizing vertically (top-center/bottom-center), allow stretch (ScaleY)
                    if (activeAnchor === 'top-center' || activeAnchor === 'bottom-center') {
                        node.scaleX(1); // Reset X to avoid accidental drift
                        onChange(layer.id, {
                            x: node.x(),
                            y: node.y(),
                            scaleY: scaleY, // Persist vertical stretch
                            rotation: node.rotation()
                        });
                        // Don't reset scaleY on node here, let React update handle it
                        return;
                    }

                    // For corners, bake scale into fontSize (Uniform scaling)
                    node.scaleX(1);
                    node.scaleY(1);
                    onChange(layer.id, {
                        x: node.x(),
                        y: node.y(),
                        fontSize: (layer.fontSize || 20) * scaleX,
                        rotation: node.rotation()
                    })
                }}
            >
                {/* Main Text */}
                <KonvaText
                    {...textProps}
                    fill={layer.fillType === 'solid' || !layer.fillType ? layer.fill : undefined}
                    fillPriority={layer.fillType === 'gradient' ? 'linear-gradient' : (layer.fillType === 'pattern' ? 'pattern' : 'color')}
                    fillLinearGradientStartPoint={layer.fillGradientStart || { x: 0, y: 0 }}
                    fillLinearGradientEndPoint={layer.fillGradientEnd || { x: 0, y: layer.height || layer.fontSize || 20 }}
                    fillLinearGradientColorStops={
                        layer.fillGradientStops
                            ? layer.fillGradientStops.flatMap((s: any) => [s.offset, s.color])
                            : [0, layer.fill || '#000', 1, layer.fill || '#000']
                    }
                />

                {/* Inner Effects (Inner Shadow, Inner Glow, Bevel) */}
                {layer.effects?.filter((e: any) => (e.type === 'innerShadow' || e.type === 'innerGlow' || e.type === 'bevel') && e.isEnabled).map((effect: any) => (
                    <Group key={effect.id}>
                        {effect.type === 'bevel' ? (
                            <>
                                {/* Highlight Caster */}
                                <KonvaText
                                    {...textProps}
                                    fillEnabled={false}
                                    stroke={effect.params.highlightColor || '#ffffff'}
                                    strokeWidth={(effect.params.size || 5) * 2}
                                    offsetX={(effect.params.size || 5)} // Negative offset logic: Top-left
                                    offsetY={(effect.params.size || 5)}
                                    shadowBlur={effect.params.blur || 5}
                                    globalCompositeOperation="source-atop"
                                    opacity={effect.params.opacity ?? 1}
                                />
                                {/* Shadow Caster */}
                                <KonvaText
                                    {...textProps}
                                    fillEnabled={false}
                                    stroke={effect.params.shadowColor || '#000000'}
                                    strokeWidth={(effect.params.size || 5) * 2}
                                    offsetX={-(effect.params.size || 5)} // Positive offset logic: Bottom-right
                                    offsetY={-(effect.params.size || 5)}
                                    shadowBlur={effect.params.blur || 5}
                                    globalCompositeOperation="source-atop"
                                    opacity={effect.params.opacity ?? 1}
                                />
                            </>
                        ) : (
                            <KonvaText
                                {...textProps}
                                fillEnabled={false}
                                stroke={effect.params.color || (effect.type === 'innerGlow' ? '#ffffff' : '#000000')}
                                strokeWidth={50} // Fixed large width for inner shadow
                                offsetX={-(effect.params.offsetX || 0)}
                                offsetY={-(effect.params.offsetY || 0)}
                                shadowBlur={effect.params.blur || (effect.type === 'innerGlow' ? 20 : 10)}
                                globalCompositeOperation="source-atop"
                                opacity={effect.params.opacity ?? 0.5}
                            />
                        )}
                    </Group>
                ))}
            </Group>
            {isSelected && !layer.locked && (
                <Transformer
                    ref={trRef}
                    rotateEnabled={true}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right', 'middle-left', 'middle-right', 'top-center', 'bottom-center']}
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

const GroupLayer = ({ layer, childrenLayers, isSelected, onSelect, onChange, onDragStart, renderChild }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    return (
        <>
            <Group
                id={layer.id}
                ref={shapeRef}
                x={layer.x}
                y={layer.y}
                draggable={!layer.locked}
                visible={layer.visible}
                opacity={layer.opacity !== undefined ? layer.opacity : 1}
                rotation={layer.rotation}
                scaleX={layer.scaleX}
                scaleY={layer.scaleY}
                onClick={onSelect}
                onTap={onSelect}
                onDragStart={(e) => {
                    if (onDragStart) onDragStart(e);
                }}
                onDragEnd={(e) => {
                    onChange(layer.id, {
                        x: e.target.x(),
                        y: e.target.y(),
                        rotation: e.target.rotation(),
                        scaleX: e.target.scaleX(),
                        scaleY: e.target.scaleY()
                    })
                }}
            >
                {childrenLayers.map((child: any) => renderChild(child))}
            </Group>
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
                    rotateEnabled={true}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                />
            )}
        </>
    )
};

// --- Main Stage ---

export function ChatCanvas({ imageUrl }: { imageUrl: string | null }) {
    const {
        layers,
        selectedIds,
        selectLayer,
        updateLayer,
        removeLayer,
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
        cancelMockupPreview,
        // Markers
        markers,
        addMarker,
        removeMarker,
        // Additional helpers from store if needed
        generativeFill,
        removeBackground,
        explodeLayer,
    } = useCanvasStore();

    const { expandSidebar, setSidebarExpanded, addPendingAttachment } = useAgentStore();

    const [fullscreenVideoUrl, setFullscreenVideoUrl] = React.useState<string | null>(null);

    // 启用键盘快捷键
    useKeyboardShortcuts();

    // SSR-safe dimensions with resize handling
    const { width: stageWidth, height: stageHeight, isClient } = useWindowDimensions();

    const [contextMenu, setContextMenu] = React.useState<{ x: number, y: number } | null>(null);
    const [selectionBounds, setSelectionBounds] = React.useState<any>(null);
    const [editingTextId, setEditingTextId] = React.useState<string | null>(null);
    const [isUiDragging, setIsUiDragging] = React.useState(false);
    // UI state for dragging to trigger re-renders for toolbar visibility
    const stageRef = useRef<any>(null);
    const [dragOverTargetId, setDragOverTargetId] = React.useState<string | null>(null);
    const updateMockupTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const realtimePreviewTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Merge Layer Logic
    useEffect(() => {
        if (isMerging && selectedIds.length > 1 && stageRef.current) {
            const stage = stageRef.current.getStage();
            const nodes = selectedIds
                .map(id => stage.findOne('#' + id))
                .filter(node => !!node) as Konva.Node[];

            if (nodes.length === 0) return;

            // Calculate bounding box in Stage Coordinate Space
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            nodes.forEach(node => {
                const r = node.getClientRect({ relativeTo: stage });
                minX = Math.min(minX, r.x);
                minY = Math.min(minY, r.y);
                maxX = Math.max(maxX, r.x + r.width);
                maxY = Math.max(maxY, r.y + r.height);
            });

            // Avoid invalid bounds
            if (minX === Infinity || maxX <= minX || maxY <= minY) return;

            const width = maxX - minX;
            const height = maxY - minY;

            // Create temp layer for isolated rendering
            const tempLayer = new Konva.Layer();
            nodes.forEach(node => {
                const clone = node.clone();
                clone.visible(true);
                clone.listening(false);
                // Clear active selection effects/transformers? 
                // Cloned node shouldn't have them as they are separate components.
                tempLayer.add(clone);
            });

            // We need to add tempLayer to stage temporarily to render?
            // Konva v8+ supports off-screen rendering if I recall, but adding to stage is safer for assets loading.
            // Actually toDataURL works on detached nodes too?
            // Let's try detached first.

            const dataURL = tempLayer.toDataURL({
                x: minX,
                y: minY,
                width: width,
                height: height,
                pixelRatio: 2 // High Quality
            });

            finishMerge({
                id: uuidv4(),
                type: 'image',
                src: dataURL,
                x: minX,
                y: minY,
                width: width,
                height: height,
                scaleX: 1,
                scaleY: 1,
                rotation: 0,
                opacity: 1,
                genStatus: 'idle',
                visible: true,
                locked: false,
                name: '合并图层'
            });

            tempLayer.destroy();
        }
    }, [isMerging, selectedIds, finishMerge]);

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

    const drawingRef = useRef<{
        isDrawing: boolean
        startX: number
        startY: number
        currentId: string | null
    }>({
        isDrawing: false,
        startX: 0,
        startY: 0,
        currentId: null
    });

    const handleStageMouseDown = useCallback((e: any) => {
        if (['rect', 'circle', 'triangle', 'star', 'text-rect', 'text-circle', 'text-bubble', 'text-arrow', 'text-arrow-left', 'text-other'].includes(tool)) {
            const stage = e.target.getStage();
            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            const canvasX = (pointer.x - stagePos.x) / zoom;
            const canvasY = (pointer.y - stagePos.y) / zoom;
            const id = uuidv4();

            let type: any = 'rect';
            if (tool.includes('circle')) type = 'circle';
            if (tool.includes('triangle')) type = 'triangle';
            if (tool.includes('star')) type = 'star';

            const nameMap: Record<string, string> = {
                'rect': '矩形', 'circle': '圆形', 'triangle': '三角形', 'star': '星形',
                'text-rect': '文本矩形', 'text-circle': '文本圆形', 'text-bubble': '对话框',
                'text-arrow': '箭头', 'text-arrow-left': '左箭头', 'text-other': '其他'
            };

            drawingRef.current = {
                isDrawing: true,
                startX: canvasX,
                startY: canvasY,
                currentId: id
            };

            const newLayer = addLayer({
                type,
                name: nameMap[tool] || '形状',
                x: canvasX,
                y: canvasY,
                width: 1,
                height: 1,
                fill: '#147DFF80',
                stroke: '#147DFF',
                strokeWidth: 2,
                text: tool.startsWith('text-') ? 'Text' : undefined
            });

            drawingRef.current = {
                isDrawing: true,
                startX: canvasX,
                startY: canvasY,
                currentId: newLayer.id
            };
        } else if (['pencil', 'pen'].includes(tool)) {
            const stage = e.target.getStage();
            const pointer = stage.getPointerPosition();
            if (!pointer) return;
            const canvasX = (pointer.x - stagePos.x) / zoom;
            const canvasY = (pointer.y - stagePos.y) / zoom;

            const newLayer = addLayer({
                type: 'path',
                name: tool === 'pencil' ? '涂鸦' : '钢笔',
                x: 0,
                y: 0,
                points: [canvasX, canvasY, canvasX, canvasY], // Start with point
                stroke: '#000000',
                strokeWidth: 2,
                // tension: 0.5
            });
            drawingRef.current = {
                isDrawing: true,
                startX: canvasX,
                startY: canvasY,
                currentId: newLayer.id
            };
        }
    }, [tool, stagePos, zoom, addLayer]);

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

        // Allow marking through (don't stop propagation/bubble)
        if (tool === 'mark' || e.evt.ctrlKey || e.evt.metaKey) return;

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
        const stage = e.target.getStage();
        if (!stage) return;
        const pointerPos = stage.getPointerPosition();
        if (!pointerPos) return;
        const canvasPos = screenToCanvas(pointerPos);

        // Drawing Logic
        if (drawingRef.current.isDrawing && drawingRef.current.currentId) {
            const { startX, startY, currentId } = drawingRef.current;
            if (['pencil', 'pen'].includes(tool)) {
                const layer = layers.find(l => l.id === currentId);
                if (layer && layer.points) {
                    const newPoints = layer.points.concat([canvasPos.x, canvasPos.y]);
                    updateLayer(currentId, { points: newPoints });
                }
                return;
            }

            const width = canvasPos.x - startX;
            const height = canvasPos.y - startY;

            // Normalize for negative drag
            const newX = width > 0 ? startX : canvasPos.x;
            const newY = height > 0 ? startY : canvasPos.y;
            const absWidth = Math.abs(width);
            const absHeight = Math.abs(height);

            updateLayer(currentId, {
                x: newX,
                y: newY,
                width: absWidth,
                height: absHeight
            });
            return;
        }

        if (!dragStateRef.current.isDragging || !dragStateRef.current.draggedLayerId) {
            return;
        }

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



    const handleStageMouseUp = useCallback(() => {
        setIsUiDragging(false);

        if (drawingRef.current.isDrawing) {
            drawingRef.current.isDrawing = false;
            const currentId = drawingRef.current.currentId;

            if (currentId) {
                const layer = layers.find(l => l.id === currentId);
                let isValid = true;
                if (layer) {
                    if (['rect', 'circle', 'triangle', 'star'].includes(layer.type)) {
                        if ((layer.width || 0) < 5 && (layer.height || 0) < 5) {
                            isValid = false;
                        }
                    } else if (layer.type === 'path') {
                        if ((layer.points || []).length < 4) {
                            isValid = false;
                        }
                    }
                }

                if (!isValid) {
                    removeLayer(currentId);
                    drawingRef.current.currentId = null;
                    return;
                }

                selectLayer(currentId);

                if (!['pencil', 'pen'].includes(tool)) {
                    setTool('select');
                }
            }
            drawingRef.current.currentId = null;
            return;
        }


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
        // Prevent selection switch when using mark tool OR text tool (to click-through for text placement)
        if (tool === 'mark' || tool === 'text') return;
        selectLayer(id);
    }, [selectLayer, tool]);

    const handleStageClick = useCallback((e: any) => {
        const stage = e.target.getStage();
        const point = stage.getPointerPosition();
        if (!point) return;

        const canvasX = (point.x - stagePos.x) / zoom;
        const canvasY = (point.y - stagePos.y) / zoom;

        // --- Handle Text Tool (Create Text on Click) ---
        if (tool === 'text') {
            const newId = uuidv4();
            addLayer({
                type: 'text',
                name: '文本',
                x: canvasX,
                y: canvasY,
                text: '在此输入',
                fontSize: 20,
                fill: '#000000',
                fontFamily: 'Inter',
                scaleX: 1,
                scaleY: 1,
                rotation: 0,
                width: undefined, // Auto width (Point Text)
                height: 24, // Default height estimate
            });

            // Immediately select and enter edit mode
            selectLayer(newId);
            setEditingTextId(newId);
            setTool('select'); // Switch back to select tool

            return;
        }

        // --- Handle Marking (Priority 1) ---
        const isShortcutMark = e.evt.ctrlKey || e.evt.metaKey;
        if (tool === 'mark' || isShortcutMark) {
            // 🔥 Improved: find the layer under the pointer using Konva intersection
            let clickedLayerId: string | undefined = undefined;
            const clickedNode = stage.getIntersection(point);
            if (clickedNode) {
                const targetNode = clickedNode.id() ? clickedNode : clickedNode.findAncestor((n: any) => !!n.id());
                if (targetNode) {
                    const id = targetNode.id();
                    if (layers.find(l => l.id === id)) {
                        clickedLayerId = id;
                        console.log('[Marker] 🎯 Target Layer identified:', id);
                    }
                }
            }

            // Fallback manual check if intersection fails
            if (!clickedLayerId) {
                for (const layer of [...layers].reverse()) {
                    const layerLeft = layer.x;
                    const layerRight = layer.x + (layer.width || 0) * (layer.scaleX || 1);
                    const layerTop = layer.y;
                    const layerBottom = layer.y + (layer.height || 0) * (layer.scaleY || 1);

                    if (canvasX >= layerLeft && canvasX <= layerRight && canvasY >= layerTop && canvasY <= layerBottom) {
                        clickedLayerId = layer.id;
                        break;
                    }
                }
            }

            // Logic to capture isolated view
            let dataUrl = '';

            // Create the marker group for capture
            const markerGroup = new Konva.Group({ x: canvasX, y: canvasY });
            markerGroup.add(new Konva.Path({
                data: 'M0 0C-4 0 -7 3 -7 7c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z',
                fill: '#3B82F6',
                scaleX: 2, scaleY: 2,
                x: 0, y: -40,
                listening: false
            }));
            markerGroup.add(new Konva.Text({
                text: (markers.length + 1).toString(),
                fontSize: 14, fontFamily: 'Arial', fontStyle: 'bold', fill: 'white',
                width: 28, align: 'center', x: -14, y: -35,
                listening: false
            }));

            // 🔥 Robust Contextual Capture: Find the largest container using logical canvas coordinates
            let targetBox: { x: number, y: number, width: number, height: number } | null = null;
            let maxArea = -1;

            layers.forEach(l => {
                if (!l.visible) return;
                const node = stage.findOne('#' + l.id);
                if (!node) return;

                // Get logical bounds from node directly (handles rotation/scale)
                const rect = node.getClientRect({ skipTransform: false });

                // rect is in stage space (pixel space), converted to logical space if needed
                // But toDataURL expects stage space. So let's stick to stage space.
                const area = rect.width * rect.height;

                // Check if point (stage space) is inside rect (stage space)
                if (point.x >= rect.x && point.x <= rect.x + rect.width &&
                    point.y >= rect.y && point.y <= rect.y + rect.height) {
                    if (area > maxArea) {
                        maxArea = area;
                        targetBox = rect;
                    }
                }
            });

            if (targetBox) {
                const box = targetBox as { x: number, y: number, width: number, height: number };
                console.log('[Marker] Capturing contextual area (stage px):', box);

                const tempLayer = new Konva.Layer();
                stage.add(tempLayer);

                // Add marker pin to the temp layer for the capture
                const pinGroup = new Konva.Group({ x: canvasX, y: canvasY });
                pinGroup.add(new Konva.Path({
                    data: 'M0 0C-4 0 -7 3 -7 7c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z',
                    fill: '#3B82F6', scaleX: 2, scaleY: 2, x: 0, y: -40, listening: false
                }));
                pinGroup.add(new Konva.Text({
                    text: (markers.length + 1).toString(),
                    fontSize: 14, fontFamily: 'Arial', fontStyle: 'bold', fill: 'white',
                    width: 28, align: 'center', x: -14, y: -35, listening: false
                }));
                tempLayer.add(pinGroup);

                // No padding for now to ensure we don't bleed out of bounds if it's already tight
                // toDataURL takes parameters in stage (rendered) pixels
                dataUrl = stage.toDataURL({
                    x: box.x,
                    y: box.y,
                    width: box.width,
                    height: box.height,
                    pixelRatio: 2 // High res for AI
                });

                tempLayer.destroy();
            }

            if (!dataUrl) {
                console.log('[Marker] Falling back to stage capture');
                const tempLayer = new Konva.Layer();
                stage.add(tempLayer);
                tempLayer.add(markerGroup.clone());
                dataUrl = stage.toDataURL({ pixelRatio: 1 });
                tempLayer.destroy();
            }

            addMarker(canvasX, canvasY, dataUrl, clickedLayerId);
            return;
        }

        const clickedOnEmpty = e.target === stage;
        if (!clickedOnEmpty) return;

        if (tool === 'select' || tool === 'hand') {
            selectLayer(null);
            setContextMenu(null);
            return;
        }

        if (tool === 'video-generator') {
            const width = 1920;
            const height = 1080;
            const newLayer = addLayer({
                type: 'video_gen_frame', name: '视频生成框', x: canvasX - width / 2, y: canvasY - height / 2,
                width, height, fill: 'rgba(59, 130, 246, 0.1)', stroke: '#3B82F6', strokeWidth: 2,
                rotation: 0, scaleX: 1, scaleY: 1
            });
            if (newLayer) selectLayer(newLayer.id);
            setTool('select');
        } else if (tool === 'generator') {
            const width = 1024;
            const height = 1024;
            const newLayer = addLayer({
                type: 'gen_frame', name: '图片生成框', x: canvasX - width / 2, y: canvasY - height / 2,
                width, height, fill: 'rgba(59, 130, 246, 0.05)', stroke: '#3B82F6', strokeWidth: 1,
                rotation: 0, scaleX: 1, scaleY: 1
            });
            if (newLayer) selectLayer(newLayer.id);
            setTool('select');
        }
    }, [tool, stagePos, zoom, layers, markers.length, addMarker, addLayer, selectLayer, setTool, setEditingTextId]);

    // Handle Snapshot Request
    const { snapshotRequest, setCanvasSnapshot } = useCanvasStore();
    useEffect(() => {
        if (!snapshotRequest || !stageRef.current) return;

        const stage = stageRef.current;
        const currentScale = stage.scaleX();
        const currentPos = stage.position();

        const captureSnapshot = async () => {
            console.log('[Canvas Snapshot] 开始截图，标记数量:', markers.length);

            // 找到包含标记的图片层
            // 策略：找到所有图片，然后找出哪张图片的边界包含了标记点
            const allImages = stage.find('Image');
            console.log('[Canvas Snapshot] 画布上的图片数量:', allImages.length);

            let targetImage: any = null;

            if (markers.length > 0 && allImages.length > 0) {
                // 使用第一个标记来确定目标图片
                const firstMarker = markers[0];
                console.log('[Canvas Snapshot] 第一个标记位置:', firstMarker.x, firstMarker.y);

                // 找到包含这个标记点的图片
                for (const img of allImages) {
                    const rect = img.getClientRect();
                    console.log('[Canvas Snapshot] 检查图片边界:', rect);

                    if (
                        firstMarker.x >= rect.x &&
                        firstMarker.x <= rect.x + rect.width &&
                        firstMarker.y >= rect.y &&
                        firstMarker.y <= rect.y + rect.height
                    ) {
                        targetImage = img;
                        console.log('[Canvas Snapshot] ✅ 找到目标图片！');
                        break;
                    }
                }
            }

            // 如果没找到目标图片，使用整个画布（降级方案）
            if (!targetImage && allImages.length > 0) {
                console.log('[Canvas Snapshot] ⚠️  未找到包含标记的图片，使用最大的图片');
                // 使用面积最大的图片
                targetImage = allImages.reduce((largest: any, current: any) => {
                    const largestRect = largest.getClientRect();
                    const currentRect = current.getClientRect();
                    const largestArea = largestRect.width * largestRect.height;
                    const currentArea = currentRect.width * currentRect.height;
                    return currentArea > largestArea ? current : largest;
                });
            }

            // Create a temporary layer for markers
            const tempLayer = new Konva.Layer();
            stage.add(tempLayer);

            // Draw markers on the temp layer
            markers.forEach(marker => {
                // Pin Shape (inverted teardrop)
                const pinGroup = new Konva.Group({
                    x: marker.x,
                    y: marker.y
                });

                const pinPath = new Konva.Path({
                    data: 'M0 0C-4 0 -7 3 -7 7c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z',
                    fill: '#3B82F6',
                    scaleX: 2,
                    scaleY: 2,
                    x: 0,
                    y: -40, // Offset to point at target
                    shadowColor: 'black',
                    shadowBlur: 5,
                    shadowOpacity: 0.3,
                    shadowOffsetY: 2
                });

                const text = new Konva.Text({
                    text: marker.number.toString(),
                    fontSize: 14,
                    fontFamily: 'Arial',
                    fontStyle: 'bold',
                    fill: 'white',
                    width: 28, // 14 * 2
                    align: 'center',
                    y: -35, // Centered in pin head
                    x: -14
                });

                pinGroup.add(pinPath);
                pinGroup.add(text);
                tempLayer.add(pinGroup);
            });

            // Ensure layer is drawn
            tempLayer.draw();

            let dataUrl: string;

            if (targetImage) {
                // 🔥 只截取目标图片的区域
                const rect = targetImage.getClientRect();
                console.log('[Canvas Snapshot] 截取区域:', rect);

                dataUrl = stage.toDataURL({
                    x: rect.x,
                    y: rect.y,
                    width: rect.width,
                    height: rect.height,
                    pixelRatio: 2
                });
                console.log('[Canvas Snapshot] ✅ 已截取目标图片区域');
            } else {
                // 降级：截取整个画布
                console.log('[Canvas Snapshot] ⚠️  降级：截取整个画布');
                dataUrl = stage.toDataURL({
                    pixelRatio: 2
                });
            }

            // Cleanup
            tempLayer.remove();

            setCanvasSnapshot(dataUrl);
            console.log('[Canvas Snapshot] ✅ 截图完成');
        };

        // Small delay to ensure render? No, Konva is synchronous usually but React effects run after paint.
        requestAnimationFrame(captureSnapshot);

    }, [snapshotRequest, markers, setCanvasSnapshot]);

    // Auto-save logic
    useEffect(() => {
        // Don't auto-save if in explode editing mode or erased
        if (!projectId || layers.length === 0) return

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
                    const layerId = selectedIds[0]
                    const layer = layers.find(l => l.id === layerId)

                    // SPECIAL CASE: If it's a video layer, download the video file directly
                    if (layer?.type === 'video' && layer.src) {
                        const link = document.createElement('a')
                        link.href = layer.src
                        link.download = `video-${layer.id}.mp4`
                        link.target = '_blank'
                        document.body.appendChild(link)
                        link.click()
                        document.body.removeChild(link)
                        console.log("[Canvas] Video download triggered successfully")
                        resetDownload()
                        return
                    }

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

    const renderLayer = useCallback((layer: any) => {
        const isSelected = selectedIds.includes(layer.id)
        const isEditing = editingTextId === layer.id

        // Debug: Log video layers
        if (layer.type === 'video') {
            console.log('[Canvas] Rendering video layer:', layer.id, layer.src)
        }

        switch (layer.type) {
            case 'group':
                return (
                    <GroupLayer
                        key={layer.id}
                        layer={layer}
                        childrenLayers={layers.filter(l => l.parentId === layer.id)}
                        isSelected={isSelected}
                        onSelect={() => selectLayer(layer.id)}
                        onChange={updateLayer}
                        onDragStart={(e: any) => handleElementMouseDown(e, layer.id)}
                        renderChild={renderLayer}
                    />
                )
            case 'rect':
                return <RectLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
            case 'circle':
                return <CircleLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
            case 'triangle':
                return <TriangleLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
            case 'star':
                return <StarLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
            case 'text':
                return <TextLayer
                    key={layer.id}
                    layer={{ ...layer, visible: layer.visible && !isEditing }} // Hide if editing
                    isSelected={isSelected}
                    onSelect={() => selectLayer(layer.id)}
                    onChange={updateLayer}
                    onDragStart={(e: any) => handleElementMouseDown(e, layer.id)}
                    onEdit={() => setEditingTextId(layer.id)}
                />
            case 'image':
                return <URLImageLayer
                    key={layer.id}
                    layer={{ ...layer, isMockupTarget: layer.id === mockupTargetId }} // Pass simple boolean
                    isSelected={selectedIds.includes(layer.id)}
                    onSelect={() => handleLayerSelect(layer.id)}
                    onChange={handleLayerChange}
                    onDragStart={(e: any) => handleElementMouseDown(e, layer.id)}
                    onEdit={(id: string) => setEditingTextId(id)}
                />
            case 'video':
                return <VideoLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
            case 'path':
                return <Line
                    key={layer.id}
                    points={layer.points || []}
                    stroke={layer.stroke || '#000000'}
                    strokeWidth={layer.strokeWidth || 2}
                    lineCap="round"
                    lineJoin="round"
                    tension={0.5}
                    onClick={() => selectLayer(layer.id)}
                    draggable={tool === 'select'}
                    onDragStart={(e: any) => handleElementMouseDown(e, layer.id)}
                    onDragEnd={(e: any) => {
                        updateLayer(layer.id, { x: e.target.x(), y: e.target.y() })
                    }}
                />
            case 'gen_frame':
            case 'video_gen_frame':
                return <GenFrameLayer key={layer.id} layer={layer} isSelected={isSelected} onSelect={() => selectLayer(layer.id)} onChange={updateLayer} onDragStart={(e: any) => handleElementMouseDown(e, layer.id)} />
            default:
                return null
        }
    }, [selectedIds, editingTextId, layers, selectLayer, updateLayer, handleElementMouseDown, setEditingTextId, handleLayerChange, handleLayerSelect, mockupTargetId])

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
        <div className={`relative flex-1 h-full bg-[#F5F5F7] overflow-hidden group/canvas`}>
            <Stage
                ref={stageRef}
                style={{
                    cursor: (() => {
                        if (tool === 'hand') return dragStateRef.current.isDragging ? 'grabbing' : 'grab'
                        if (tool === 'pencil') return CURSOR_PENCIL
                        if (tool === 'pen') return CURSOR_PEN
                        if (tool === 'text') return 'text'
                        if (['rect', 'circle', 'triangle', 'star', 'video-generator', 'generator', 'text-rect', 'text-circle', 'text-bubble', 'text-arrow', 'text-arrow-left', 'text-other'].includes(tool)) return 'crosshair'
                        return 'default'
                    })()
                }}
                width={stageWidth}
                height={stageHeight}
                x={stagePos.x}
                y={stagePos.y}
                scaleX={zoom}
                scaleY={zoom}
                draggable={tool === 'hand' && !dragStateRef.current.isDragging}
                onMouseDown={handleStageMouseDown}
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

                    {layers.filter(l => !l.parentId).map(renderLayer)}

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

                let measuredWidth = layer.width;
                let measuredHeight = (layer.fontSize || 20) * 1.2;

                if (stageRef.current) {
                    const textNode = stageRef.current.findOne('#' + layer.id)?.findOne('Text');
                    if (textNode) {
                        if (!measuredWidth) measuredWidth = textNode.width();
                        measuredHeight = textNode.height();
                    }
                }

                // transform style
                const style: React.CSSProperties = {
                    position: 'absolute',
                    left: `${(layer.x * zoom + stagePos.x)}px`,
                    top: `${(layer.y * zoom + stagePos.y)}px`,
                    width: `${(measuredWidth || 20) * zoom * (layer.scaleX || 1)}px`,
                    height: `${(measuredHeight || 20) * zoom * (layer.scaleY || 1)}px`,
                    fontSize: `${(layer.fontSize || 20) * zoom * Math.abs(layer.scaleY || 1)}px`,
                    lineHeight: layer.lineHeight || 1.2,
                    fontFamily: layer.fontFamily || 'Inter, sans-serif',
                    color: layer.fill || 'black',
                    textAlign: (layer.textAlign || 'left') as any,
                    fontWeight: layer.fontStyle?.includes('bold') ? 'bold' : 'normal',
                    fontStyle: layer.fontStyle?.includes('italic') ? 'italic' : 'normal',
                    textDecoration: layer.textDecoration || 'none',
                    transform: `rotate(${layer.rotation}deg)`,
                    transformOrigin: 'top left',
                    background: 'transparent',
                    border: '1px solid #147DFF',
                    padding: '0px',
                    margin: '0px',
                    outline: 'none',
                    resize: 'none',
                    overflow: 'hidden',
                    zIndex: 1000,
                    whiteSpace: layer.width ? 'pre-wrap' : 'nowrap',
                    display: 'block'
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
                                    ) : ['rect', 'circle', 'triangle', 'star', 'path', 'text-rect', 'text-circle', 'text-bubble', 'text-arrow', 'text-arrow-left', 'text-other'].includes(layer?.type || '') ? (
                                        !isQuickEditing && <ShapeToolbar />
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
                                                    screenY={screenY}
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
            <EraseOverlay />
            <GenerativeOverlay stageRef={stageRef} />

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

            {/* Visual Markers Overlay */}
            {markers.map((marker) => {
                let x = marker.x;
                let y = marker.y;

                // Sync with layer position if sticky
                if (marker.layerId && marker.relX !== undefined && marker.relY !== undefined) {
                    const layer = layers.find(l => l.id === marker.layerId);
                    if (layer && layer.width && layer.height) {
                        const scaledWidth = layer.width * (layer.scaleX || 1);
                        const scaledHeight = layer.height * (layer.scaleY || 1);
                        x = layer.x + marker.relX * scaledWidth;
                        y = layer.y + marker.relY * scaledHeight;
                    }
                }

                const screenX = x * zoom + stagePos.x;
                const screenY = y * zoom + stagePos.y;
                return (
                    <div
                        key={marker.id}
                        className="absolute z-[100] group cursor-pointer"
                        style={{
                            left: `${screenX}px`,
                            top: `${screenY}px`,
                            transform: 'translate(-50%, -100%)' // Center horizontally, place tip at bottom
                        }}
                        onClick={(e) => {
                            e.stopPropagation();
                        }}
                    >
                        <div className="relative flex items-center justify-center transition-transform hover:scale-110 drop-shadow-md">
                            {/* Locator Icon (MapPin style) */}
                            <svg
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="w-8 h-8 text-blue-500"
                            >
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
                            </svg>
                            {/* Number centered in the top part of the pin */}
                            <span className="absolute top-1.5 text-[11px] font-bold text-white text-center w-full leading-none">
                                {marker.number}
                            </span>
                        </div>
                    </div>
                );
            })}

            {/* Video Overlays (Duration and Fullscreen) */}
            {layers.filter(l => l.type === 'video' && l.visible).map(layer => {
                const screenX = layer.x * zoom + stagePos.x;
                const screenY = layer.y * zoom + stagePos.y;
                const screenWidth = (layer.width || 0) * (layer.scaleX || 1) * zoom;
                const screenHeight = (layer.height || 0) * (layer.scaleY || 1) * zoom;

                return (
                    <div
                        key={`video-overlay-${layer.id}`}
                        className="absolute pointer-events-none overflow-hidden"
                        style={{
                            left: screenX,
                            top: screenY,
                            width: screenWidth,
                            height: screenHeight,
                            zIndex: 40,
                            borderRadius: ((layer as any).cornerRadius || 0) * zoom
                        }}
                    >
                        {/* Duration Pill */}
                        <div className="absolute bottom-2.5 left-2.5 bg-black/40 backdrop-blur-sm px-2 py-1 rounded-[6px] text-[11px] text-white font-medium leading-none flex items-center justify-center">
                            {(() => {
                                const duration = (layer as any).videoDuration || '5';
                                return `00:${duration.padStart(2, '0')}`;
                            })()}
                        </div>

                        {/* Fullscreen Button */}
                        <button
                            className="absolute bottom-2.5 right-2.5 p-1.5 bg-black/40 backdrop-blur-sm rounded-[6px] text-white hover:bg-black/60 transition-all pointer-events-auto active:scale-95"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (layer.src) setFullscreenVideoUrl(layer.src);
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 3h6v6" />
                                <path d="M9 21H3v-6" />
                                <path d="M21 15v6h-6" />
                                <path d="M3 9V3h6" />
                            </svg>
                        </button>
                    </div>
                );
            })}

            {fullscreenVideoUrl && (
                <div
                    className="fixed inset-0 z-[2000] bg-black/90 backdrop-blur-sm flex items-center justify-center p-8 animate-in fade-in duration-300"
                    onClick={() => setFullscreenVideoUrl(null)}
                >
                    <button
                        className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-[2100]"
                        onClick={(e) => {
                            e.stopPropagation();
                            setFullscreenVideoUrl(null);
                        }}
                    >
                        <X className="w-6 h-6" />
                    </button>
                    <div
                        className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <video
                            src={fullscreenVideoUrl.startsWith('http') ? `/api/image-proxy?url=${encodeURIComponent(fullscreenVideoUrl)}` : fullscreenVideoUrl}
                            className="max-w-full max-h-full rounded-2xl shadow-2xl border border-white/10"
                            controls
                            autoPlay
                        />
                    </div>
                </div>
            )}

            {/* Multi-Selection Toolbar (Duplicate - Removed) */}
            {/* <ContextToolbarMulti /> */}

            {/* Minimap Navigator */}
            <Minimap />
        </div>
    );
}
