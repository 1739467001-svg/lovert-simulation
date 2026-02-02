"use client"

import React, { useRef, useEffect, useState } from 'react';
import { Rect, Group, Text as KonvaText, Image as KonvaImage, Transformer, Path, Circle } from 'react-konva';
import { useCanvasStore } from '@/lib/store/canvas-store';
// Since we don't have react-konva-utils, we will implement floating overlay in the main Page using coordinates.
// Here we just render the visual frame.
import useImage from '../use-image';

export const GenFrameLayer = ({ layer, isSelected, onSelect, onChange, onDragStart }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);
    const [resultImage] = useImage(layer.genResultImage);
    const [refImage] = useImage(layer.genReferenceImage);

    // 判断是视频还是图片生成器
    const isVideoGenerator = layer.type === 'video_gen_frame';
    const headerText = isVideoGenerator ? 'Video Generator' : 'Image Generator';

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
                    <Rect width={140} height={24} fill="#3B82F6" cornerRadius={[4, 4, 0, 0]} />
                    {isVideoGenerator && (
                        // 视频播放图标
                        <Group x={6} y={6}>
                            <Rect width={12} height={12} fill="white" cornerRadius={1} />
                            <KonvaText
                                text="▶"
                                x={3}
                                y={1}
                                fontSize={8}
                                fill="#3B82F6"
                            />
                        </Group>
                    )}
                    <KonvaText
                        text={headerText}
                        x={isVideoGenerator ? 22 : 6}
                        fill="white"
                        fontSize={12}
                        y={6}
                        fontStyle="bold"
                    />
                    <KonvaText
                        x={layer.width - 80}
                        text={`${Math.round(layer.width)} × ${Math.round(layer.height)}`}
                        fill="#3B82F6"
                        fontSize={10}
                        fontStyle="bold"
                        align="right"
                        width={80}
                        y={7}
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
                        {/* 背景 */}
                        <Rect
                            width={layer.width}
                            height={layer.height}
                            fill={isVideoGenerator ? "#DBEAFE" : "#E0F2FE"} // Light blue for image
                            cornerRadius={4}
                        />

                        {/* 视频播放图标（大） */}
                        {isVideoGenerator ? (
                            <Group x={layer.width / 2 - 40} y={layer.height / 2 - 40}>
                                <KonvaText
                                    text="▶"
                                    fontSize={80}
                                    fill="#93C5FD"
                                    align="center"
                                    width={80}
                                />
                            </Group>
                        ) : (
                            // Image Icon Placeholder
                            <Group
                                x={layer.width / 2 - 40}
                                y={layer.height / 2 - 40}
                                scaleX={4}
                                scaleY={4}
                            >
                                {/* Simple Image Icon Path (Mountains/Sun) */}
                                <Path
                                    data="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"
                                    fill="#BFDBFE" // Lighter blue/gray
                                    stroke="transparent"
                                />
                                <Circle
                                    x={6.5}
                                    y={6.5}
                                    radius={1.5}
                                    fill="#BFDBFE"
                                />
                            </Group>
                        )}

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
                    // 隐藏所有调整手柄，只显示边框
                    enabledAnchors={[]}
                    rotateEnabled={false}
                    borderEnabled={true}
                    borderStroke="#3B82F6"
                    borderStrokeWidth={2}
                />
            )}
        </>
    );
};
