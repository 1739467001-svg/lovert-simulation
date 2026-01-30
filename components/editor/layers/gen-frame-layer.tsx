"use client"

import React, { useRef, useEffect, useState } from 'react';
import { Rect, Group, Text as KonvaText, Image as KonvaImage, Transformer } from 'react-konva';
import { useCanvasStore } from '@/lib/store/canvas-store';
// Since we don't have react-konva-utils, we will implement floating overlay in the main Page using coordinates.
// Here we just render the visual frame.
import useImage from '../use-image';

export const GenFrameLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);
    const [resultImage] = useImage(layer.genResultImage);
    const [refImage] = useImage(layer.genReferenceImage);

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
            <Group
                ref={shapeRef}
                id={layer.id}
                x={layer.x}
                y={layer.y}
                draggable={false}
                onClick={onSelect}
                onTap={onSelect}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
            >
                {/* Frame Border */}
                <Rect
                    width={layer.width}
                    height={layer.height}
                    stroke="#3B82F6" // Blue-500
                    strokeWidth={2}
                    fill="rgba(59, 130, 246, 0.05)" // Light blue tint
                    cornerRadius={4}
                />

                {/* Header Label */}
                <Group y={-24}>
                    <Rect width={100} height={24} fill="#3B82F6" cornerRadius={[4, 4, 0, 0]} />
                    <KonvaText
                        text="Image Generator"
                        fill="white"
                        fontSize={12}
                        padding={6}
                        fontStyle="bold"
                    />
                    <KonvaText
                        x={layer.width - 60}
                        text={`${Math.round(layer.width)} x ${Math.round(layer.height)}`}
                        fill="#3B82F6"
                        fontSize={10}
                        fontStyle="bold"
                        align="right"
                        width={60}
                    />
                </Group>

                {/* Content Area */}
                {layer.genResultImage ? (
                    <KonvaImage
                        image={resultImage}
                        width={layer.width}
                        height={layer.height}
                        cornerRadius={4}
                    />
                ) : (
                    // Placeholder visuals
                    <Group>
                        <KonvaText
                            text={layer.genStatus === 'generating' ? "Generating..." : "AI Canvas"}
                            x={0}
                            y={layer.height / 2 - 10}
                            width={layer.width}
                            align="center"
                            fontSize={20}
                            fill="#94A3B8"
                        />
                        {layer.genReferenceImage && (
                            <KonvaImage
                                image={refImage}
                                x={10}
                                y={10}
                                width={64}
                                height={64}
                                cornerRadius={4}
                                stroke="#3B82F6"
                                strokeWidth={1}
                            />
                        )}
                    </Group>
                )}
            </Group>

            {isSelected && (
                <Transformer
                    ref={trRef}
                    boundBoxFunc={(oldBox, newBox) => {
                        if (newBox.width < 128 || newBox.height < 128) return oldBox;
                        return newBox;
                    }}
                />
            )}
        </>
    );
};
