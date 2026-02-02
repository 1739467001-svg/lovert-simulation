import { readPsd, Psd } from 'ag-psd';
import { v4 as uuidv4 } from 'uuid';
import { CanvasLayer } from '@/lib/store/canvas-store';

/**
 * Util function to convert a File to ArrayBuffer
 */
const readFileAsArrayBuffer = (file: File): Promise<ArrayBuffer> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
};

/**
 * Checks if a layer should be imported
 */
const shouldImportLayer = (layer: any): boolean => {
    // Skip hidden layers? optional. For now maybe import them as hidden.
    return true;
};

/**
 * Recursive function to flatten PSD layers into CanvasLayers
 */
const processPsdLayer = (
    layer: any,
    parentId: string | undefined,
    xOffset: number,
    yOffset: number,
    layers: CanvasLayer[]
) => {
    const currentId = uuidv4();

    // Calculate absolute position
    // PSD layer .left and .top are relative to the document (usually), 
    // but in nested groups it depends on how ag-psd returns them.
    // ag-psd docs: "left", "top", "right", "bottom" are coordinates of the layer in the document.
    // So we don't need to accumulate offsets usually, unless using 'useCanvas' which might return trimmed?
    // Let's assume .left and .top are correct document coordinates.

    const x = layer.left || 0;
    const y = layer.top || 0;
    const width = (layer.right || 0) - (layer.left || 0);
    const height = (layer.bottom || 0) - (layer.top || 0);

    // Common properties
    const commonProps = {
        id: currentId,
        x,
        y,
        width,
        height,
        visible: !layer.hidden,
        opacity: layer.opacity != null ? layer.opacity / 255 : 1, // PSD opacity is 0-255
        blendMode: layer.blendMode || 'source-over', // Need mapping potentially
        name: layer.name || 'Layer',
        parentId,
        locked: false
    };

    // Handle Group
    if (layer.children || layer.opened != null) { // detection for group
        // It's a group
        // We add a group layer
        // But in our store, Group is a layer type, but logic handles it via 'children' array on Group.
        // OR parentId on children.
        // The Store uses `type: 'group'`, and children point to it via `parentId`. (from store code I read)

        // Create the Group Layer
        const groupLayer: CanvasLayer = {
            ...commonProps,
            type: 'group',
            children: [], // will be populated by children ID logic if needed, but 'parentId' on children is key in our store logic usually
            // Wait, store `createGroup` sets `children: ids`.
            // `ungroup` reads `group.children`.
            // So we should collect children IDs.
        };

        layers.push(groupLayer);

        // Process Children
        if (layer.children) {
            const childrenIds: string[] = [];
            // ag-psd returns children in reverse order? (Bottom to Top?)
            // PSD is usually Bottom to Top visually, but array might be Top to Bottom?
            // ag-psd: "children" array. Order matches Photoshop panel (Top to Bottom).
            // Our canvas renders Layers[0] at bottom.
            // So we might need to reverse the order for Setup?
            // Or `addLayer` appends to structure.
            // If we `setLayers`, index 0 is background.
            // So we want Bottom layers first.
            // So we should iterate children in REVERSE.

            for (let i = layer.children.length - 1; i >= 0; i--) {
                const child = layer.children[i];
                const childId = processPsdLayer(child, currentId, 0, 0, layers);
                if (childId) childrenIds.push(childId);
            }

            // Update group children
            groupLayer.children = childrenIds;
        }
        return currentId;
    }

    // Handle Content Layer (Image/Text)
    // For MVP, we treat everything as Image if it has pixel data.
    // Even Text, unless we parse text data. 
    // ag-psd provides `layer.canvas` if `useCanvas: true` is passed to readPsd.

    // Handle Content Layer (Image)
    if (layer.canvas) {
        console.log(`[PSD] Layer "${layer.name}" has canvas, extracting...`);
        const canvas = layer.canvas as HTMLCanvasElement;
        const dataUrl = canvas.toDataURL('image/png');

        const imageLayer: CanvasLayer = {
            ...commonProps,
            type: 'image',
            src: dataUrl,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
            genStatus: 'idle'
        };

        layers.push(imageLayer);
        return currentId;
    }

    // Fallback: If no canvas but has image data (raw buffer)
    if (layer.image) {
        console.log(`[PSD] Layer "${layer.name}" has raw image data but no canvas, skipping (MVP fallback)`);
        // ag-psd 'useCanvas' usually handles this. If it's still missing, it might be a specialized layer.
    }

    // Handle Text Layer
    if (layer.text) {
        console.log(`[PSD] Text Layer found: "${layer.text.text}"`, layer.text);

        // Extract Color
        let fill = '#000000';
        if (layer.text.style?.fillColor) {
            const { r, g, b } = layer.text.style.fillColor;
            fill = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
        }

        // Extract Font Size
        let fontSize = layer.text.style?.fontSize || 24;
        if (layer.text.transform) {
            // Combine base size with transform scaling
            fontSize = fontSize * Math.abs(layer.text.transform.yy);
        }

        const textLayer: CanvasLayer = {
            ...commonProps,
            type: 'text',
            text: layer.text.text || '',
            fontSize: Math.max(1, Math.round(fontSize)),
            fill: fill,
            fontFamily: layer.text.style?.fontName || 'Arial',
            textAlign: 'left'
        };

        layers.push(textLayer);
        return currentId;
    }

    // If it's a visible layer with size but we couldn't parse it, 
    // maybe it's a shape or adjustment layer we should at least log.
    if (!layer.hidden && width > 0 && height > 0) {
        console.warn(`[PSD] Skipping unknown layer type: "${layer.name}" (W:${width} H:${height})`);
    }

    return undefined;
};


export const parsePsd = async (file: File): Promise<CanvasLayer[]> => {
    console.log(`[PSD] Starting parse for file: ${file.name} (${file.size} bytes)`);
    const buffer = await readFileAsArrayBuffer(file);

    try {
        const psd = readPsd(buffer, {
            skipLayerImageData: false,
            useCanvas: true,
            skipCompositeImageData: false, // Ensure we get the full picture if layers fail
        } as any);

        console.log(`[PSD] Metadata: ${psd.width}x${psd.height}, Layers: ${psd.children?.length || 0}`);

        const layers: CanvasLayer[] = [];

        // Process root children
        if (psd.children && psd.children.length > 0) {
            // Photoshop stores layers Top-to-Bottom in its array. 
            // We want Bottom-to-Top for our array (index 0 is the back-most layer).
            for (let i = psd.children.length - 1; i >= 0; i--) {
                processPsdLayer(psd.children[i], undefined, 0, 0, layers);
            }
            console.log(`[PSD] Successfully extracted ${layers.length} layers from children.`);
        }

        // If NO layers were extracted from children, or user wants the composite:
        if (layers.length === 0 && psd.canvas) {
            console.log('[PSD] No layers found in children, falling back to composite canvas.');
            const canvas = psd.canvas as HTMLCanvasElement;
            layers.push({
                id: uuidv4(),
                type: 'image',
                src: canvas.toDataURL('image/png'),
                x: 0,
                y: 0,
                width: psd.width,
                height: psd.height,
                visible: true,
                opacity: 1,
                locked: false,
                name: 'PSD Composite',
                scaleX: 1,
                scaleY: 1,
                rotation: 0,
                genStatus: 'idle'
            });
        }

        return layers;
    } catch (err) {
        console.error('[PSD] Critical Parse Error:', err);
        throw err;
    }
};
