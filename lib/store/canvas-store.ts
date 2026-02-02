import { create, StateCreator } from 'zustand'
import { v4 as uuidv4 } from 'uuid'

// HMR-safe store creation for development
// This prevents the store from being reset during hot module replacement
declare global {
    interface Window {
        __CANVAS_STORE_CACHE__?: ReturnType<typeof createCanvasStore>
    }
}

export type LayerType = 'rect' | 'circle' | 'text' | 'image' | 'video' | 'path' | 'gen_frame' | 'video_gen_frame' | 'triangle' | 'star' | 'group'

export interface CanvasLayer {
    id: string
    type: LayerType
    x: number
    y: number
    width?: number
    height?: number
    fill?: string // For solid color
    fillType?: 'solid' | 'gradient' | 'pattern' | 'image'
    fillGradientType?: 'linear' | 'radial'
    fillGradientStops?: Array<{ offset: number, color: string }>
    fillGradientStart?: { x: number, y: number } // Percentage 0-1 or Pixels? Usually relative to shape
    fillGradientEnd?: { x: number, y: number }
    fillPatternImage?: string // URL
    fillPatternScale?: { x: number, y: number }
    fillPatternOffset?: { x: number, y: number }
    fillPatternRotation?: number
    fillPatternRepeat?: 'repeat' | 'repeat-x' | 'repeat-y' | 'no-repeat'
    stroke?: string
    strokeWidth?: number
    opacity?: number
    rotation?: number
    text?: string
    fontSize?: number
    fontFamily?: string
    src?: string // For images
    scaleX?: number
    scaleY?: number
    points?: number[] // For paths and triangles
    radius?: number // For circles
    numPoints?: number // For stars
    innerRadius?: number // For stars
    outerRadius?: number // For stars

    // Text Properties
    textAlign?: 'left' | 'center' | 'right'
    fontStyle?: 'normal' | 'italic' | 'bold' | 'italic bold'
    textDecoration?: 'none' | 'underline' | 'line-through'
    fontWeight?: string | number

    visible: boolean
    locked: boolean

    // Group Properties
    children?: string[] // IDs of child layers
    parentId?: string // ID of parent group

    // Generation Frame Properties
    genStatus?: 'idle' | 'analyzing' | 'generating' | 'success'
    genPrompt?: string
    genReferenceImage?: string | null
    genResultImage?: string | null
    genModel?: string

    // Custom / Metadata
    subtype?: string
    ocrText?: string
    ocrRotation?: number
    ocrStyle?: string
    ocrRotation?: number
    ocrStyle?: string
    lineHeight?: number
    name?: string

    // Mockup State
    mockupOriginalSrc?: string // The original clean base image before any fusion
}

interface CanvasState {
    layers: CanvasLayer[]
    selectedIds: string[]
    tool: 'select' | 'hand' | 'mark' | 'rect' | 'circle' | 'triangle' | 'star' |
    'text-rect' | 'text-circle' | 'text-bubble' | 'text-arrow' | 'text-other' |
    'text' | 'pencil' | 'pen' | 'generator' | 'video-generator' |
    'new' | 'upload-image' | 'upload-video' | 'smart-board'

    zoom: number
    stagePos: { x: number; y: number } // Canvas stage position offset
    projectId: string | null
    downloadTrigger: number // Timestamp to trigger download in components
    isErasing: boolean
    isTextEditing: boolean
    isGenerativeFilling: boolean
    isQuickEditing: boolean
    isExploding: boolean
    explodingOriginalId: string | null // ID of the original layer being exploded
    explodedLayerIds: string[] // IDs of the new layers created

    // Actions
    setProjectId: (id: string) => void
    setStagePos: (pos: { x: number; y: number }) => void
    initialize: (layers: CanvasLayer[]) => void
    addLayer: (layer: Omit<CanvasLayer, 'id' | 'visible' | 'locked'>) => CanvasLayer
    updateLayer: (id: string, attrs: Partial<CanvasLayer>) => void
    removeLayer: (id: string) => void
    selectLayer: (id: string | null, multi?: boolean) => void
    setTool: (tool: CanvasState['tool']) => void
    setZoom: (zoom: number) => void
    bringToFront: (id: string) => void
    sendToBack: (id: string) => void
    moveUp: (id: string) => void
    moveDown: (id: string) => void
    toggleLock: (id: string) => void
    toggleVisibility: (id: string) => void
    duplicateLayer: (id: string) => void
    removeBackground: (id: string) => Promise<void>
    editImage: (ids: string[], prompt: string) => Promise<void>
    setTriggerDownload: () => void
    resetDownload: () => void
    setIsErasing: (isErasing: boolean) => void
    setIsTextEditing: (isTextEditing: boolean) => void
    setIsGenerativeFilling: (isGenerativeFilling: boolean) => void
    setIsQuickEditing: (isQuickEditing: boolean) => void
    generativeFill: (id: string, maskData: string, prompt: string) => Promise<void>
    editText: (id: string, originalText: string, newText: string) => Promise<void>
    explodeLayer: (id: string) => Promise<void>
    upscaleLayer: (id: string, scale: 2 | 4) => Promise<void>
    eraseArea: (id: string, maskData: string, prompt?: string) => Promise<void>
    extendLayer: (id: string, direction: 'up' | 'down' | 'left' | 'right' | 'all', ratio?: number, prompt?: string) => Promise<void>
    confirmExplode: () => void
    cancelExplode: () => void
    // Merge Layers
    isMerging: boolean
    mergeLayers: (ids: string[]) => void
    finishMerge: (newLayout: CanvasLayer) => void

    // Group Layers
    groupLayers: (ids: string[]) => void
    ungroupLayers: (groupId: string) => void

    // Mockup Interaction
    mockupState: 'idle' | 'selected' | 'mockup_mode' | 'dragging' | 'processing' | 'adjusted' | 'preview' | 'applied' | 'ready'
    mockupTargetId: string | null
    mockupDesignId: string | null
    mockupAppliedLayerId: string | null  // 已应用的 Mockup 图层
    mockupRealtimePreviewUrl: string | null  // 实时预览图片 URL
    mockupConfig: {
        material?: string
        quality?: 'draft' | 'standard' | 'high' | '4k'
        autoDetect?: boolean
        customPrompt?: string
    }
    mockupElements: Array<{
        id: string
        type: 'object' | 'surface' | 'area'
        name: string
        boundingBox: { x: number; y: number; width: number; height: number }
        confidence: number
    }>
    mockupDepthData: {
        depthMap?: string
        shadeMap?: string
        segmentationMap?: string
        xOffsetMap?: string
        yOffsetMap?: string
        cameraIntrinsics?: { matrix: number[] }
    } | null
    mockupHoveredElementId: string | null
    mockupPreviewPosition: { x: number; y: number; width: number; height: number } | null
    setMockupState: (state: 'idle' | 'selected' | 'mockup_mode' | 'dragging' | 'processing' | 'adjusted' | 'preview' | 'applied' | 'ready') => void
    setMockupTargetId: (id: string | null) => void
    setMockupDesignId: (id: string | null) => void
    setMockupAppliedLayerId: (id: string | null) => void
    setMockupRealtimePreviewUrl: (url: string | null) => void
    setMockupConfig: (config: any) => void
    setMockupElements: (elements: any[]) => void
    setMockupDepthData: (data: any) => void
    setMockupHoveredElementId: (id: string | null) => void
    setMockupPreviewPosition: (pos: { x: number; y: number; width: number; height: number } | null) => void
    applyMockup: (designLayerId: string, targetLayerId: string, elementId?: string) => Promise<void>
    updateMockupPosition: (designLayerId: string, targetLayerId: string, elementId?: string) => Promise<void>
    updateRealtimePreview: (designLayerId: string, targetLayerId: string, elementId?: string) => Promise<void>
    cancelMockupPreview: () => void
    loadMockupElements: (targetLayerId: string) => Promise<void>
}

// Store creator function for HMR-safe store
const createCanvasStore = () => create<CanvasState>((set, get) => ({
    layers: [],
    selectedIds: [],
    tool: 'select',
    zoom: 0.45,
    stagePos: { x: 0, y: 0 },
    projectId: null,
    downloadTrigger: 0,
    isErasing: false,
    isTextEditing: false,
    isGenerativeFilling: false,
    isQuickEditing: false,
    isExploding: false,
    explodingOriginalId: null,
    explodedLayerIds: [],
    isMerging: false,

    // Mockup Interaction
    mockupState: 'idle',
    mockupTargetId: null,
    mockupDesignId: null,
    mockupAppliedLayerId: null,
    mockupRealtimePreviewUrl: null,
    mockupConfig: {
        material: 'auto',
        quality: 'standard',
        autoDetect: true,
        customPrompt: ''
    },
    mockupElements: [],
    mockupDepthData: null,
    mockupHoveredElementId: null,
    mockupPreviewPosition: null,
    setMockupState: (state) => set({ mockupState: state }),
    setMockupTargetId: (id) => set({ mockupTargetId: id }),
    setMockupDesignId: (id) => set({ mockupDesignId: id }),
    setMockupAppliedLayerId: (id) => set({ mockupAppliedLayerId: id }),
    setMockupRealtimePreviewUrl: (url) => set({ mockupRealtimePreviewUrl: url }),
    setMockupConfig: (config) => set((state) => ({
        mockupConfig: { ...state.mockupConfig, ...config }
    })),
    setMockupElements: (elements) => set({ mockupElements: elements }),
    setMockupDepthData: (data) => set({ mockupDepthData: data }),
    setMockupHoveredElementId: (id) => set({ mockupHoveredElementId: id }),
    setMockupPreviewPosition: (pos) => set({ mockupPreviewPosition: pos }),
    
    cancelMockupPreview: () => {
        const { mockupAppliedLayerId, mockupDesignId, layers } = get()
        
        // 如果已经应用了 Mockup，恢复原始图像
        if (mockupAppliedLayerId) {
            const appliedLayer = layers.find(l => l.id === mockupAppliedLayerId)
            if (appliedLayer && appliedLayer.mockupOriginalSrc) {
                set((state) => ({
                    layers: state.layers.map(l =>
                        l.id === mockupAppliedLayerId
                            ? { ...l, src: l.mockupOriginalSrc, mockupOriginalSrc: undefined }
                            : l.id === mockupDesignId
                            ? { ...l, visible: true } // 显示设计图层
                            : l
                    )
                }))
            }
        }
        
        set({ 
            mockupState: 'mockup_mode',
            mockupAppliedLayerId: null,
            mockupDesignId: null,
            mockupHoveredElementId: null,
            mockupPreviewPosition: null,
            mockupRealtimePreviewUrl: null
        })
    },
    
    /**
     * 实时更新 Mockup 位置（拖动时调用）
     */
    updateMockupPosition: async (designLayerId: string, targetLayerId: string, elementId?: string) => {
        const designLayer = get().layers.find(l => l.id === designLayerId)
        const targetLayer = get().layers.find(l => l.id === targetLayerId)
        
        if (!designLayer || !targetLayer) return
        
        console.log('[Mockup] Updating position, re-applying mockup...')
        
        // 恢复目标图层的原始图像（如果有保存）
        if (targetLayer.mockupOriginalSrc) {
            set((state) => ({
                layers: state.layers.map(l =>
                    l.id === targetLayerId
                        ? { ...l, src: l.mockupOriginalSrc }
                        : l
                )
            }))
        }
        
        // 显示设计图层（用于重新应用）
        set((state) => ({
            layers: state.layers.map(l =>
                l.id === designLayerId
                    ? { ...l, visible: true }
                    : l
            )
        }))
        
        // 重新应用 Mockup
        await get().applyMockup(designLayerId, targetLayerId, elementId)
    },
    
    /**
     * 更新实时预览（已删除，不再使用）
     */
    updateRealtimePreview: async (designLayerId: string, targetLayerId: string, elementId?: string) => {
        // 功能已删除，保留空函数以避免破坏现有调用
        console.log('[Mockup] Realtime preview is disabled')
    },
    
    loadMockupElements: async (targetLayerId: string) => {
        const targetLayer = get().layers.find(l => l.id === targetLayerId)
        if (!targetLayer || targetLayer.type !== 'image' || !targetLayer.src) {
            console.error('Invalid target layer for element detection')
            return
        }
        
        try {
            console.log('[Mockup] Calling Gemini Vision to detect surfaces...')
            
            // 调用 Mockup Detect API（使用 Gemini Vision）
            const response = await fetch('/api/v1/mockup/detect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    imageUrl: targetLayer.src 
                })
            })
            
            const data = await response.json()
            
            if (data.success && data.elements && data.elements.length > 0) {
                set({ mockupElements: data.elements })
                console.log('[Mockup] Detected elements:', data.elements)
            } else {
                // 使用默认元素（整个图片）
                console.warn('[Mockup] No elements detected, using default (entire image)')
                set({
                    mockupElements: [{
                        id: 'surface_1',
                        type: 'area',
                        name: '整个图片',
                        boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                        confidence: 1.0
                    }]
                })
            }
        } catch (error) {
            console.error('[Mockup] Failed to load mockup elements:', error)
            // 使用默认元素（整个图片）
            set({
                mockupElements: [{
                    id: 'surface_1',
                    type: 'area',
                    name: '整个图片',
                    boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                    confidence: 1.0
                }]
            })
        }
    },
    
    applyMockup: async (designLayerId: string, targetLayerId: string, elementId?: string) => {
        const designLayer = get().layers.find(l => l.id === designLayerId)
        const targetLayer = get().layers.find(l => l.id === targetLayerId)
        
        if (!designLayer || !targetLayer || designLayer.type !== 'image' || targetLayer.type !== 'image') {
            console.error('Invalid layers for mockup')
            return
        }
        
        if (!designLayer.src || !targetLayer.src) {
            console.error('Missing image sources')
            return
        }
        
        // 设置处理状态
        set({ mockupState: 'processing' })
        
        try {
            // 获取目标元素
            let targetElement = null
            if (elementId) {
                targetElement = get().mockupElements.find(e => e.id === elementId)
            }
            
            if (!targetElement) {
                targetElement = {
                    id: 'default',
                    type: 'area' as const,
                    name: '整个图片',
                    boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                    confidence: 1.0
                }
            }
            
            console.log('[Mockup] Applying to element:', targetElement.name)
            console.log('[Mockup] Design position:', { x: designLayer.x, y: designLayer.y, w: designLayer.width, h: designLayer.height })
            
            // 使用生产级 API
            const response = await fetch('/api/v1/mockup/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetImage: targetLayer.src,
                    designImage: designLayer.src,
                    element: targetElement,
                    options: {
                        quality: 'high',
                        style: 'realistic',
                        lighting: 'auto'
                    }
                })
            })
            
            const data = await response.json()
            
            if (!data.success) {
                throw new Error(data.error || 'Mockup generation failed')
            }
            
            console.log(`[Mockup] Completed in ${data.result.processingTime}ms`)
            
            // 删除旧的 Mockup 结果图层（如果存在）
            const oldAppliedId = get().mockupAppliedLayerId
            
            // 直接更新目标图层为 Mockup 结果（不创建新图层）
            set((state) => ({
                layers: state.layers
                    // 1. 删除旧的 Mockup 结果图层
                    .filter(l => l.id !== oldAppliedId)
                    // 2. 更新目标图层为融合结果
                    .map(l => {
                        if (l.id === targetLayerId) {
                            return {
                                ...l,
                                src: data.result.imageUrl,
                                mockupOriginalSrc: targetLayer.mockupOriginalSrc || targetLayer.src, // 保存原始图
                                name: 'Mockup Result'
                            }
                        }
                        return l
                    })
                    // 3. 隐藏设计图层（已融合到目标图层中）
                    .map(l => {
                        if (l.id === designLayerId) {
                            return { ...l, visible: false }
                        }
                        return l
                    }),
                mockupAppliedLayerId: targetLayerId, // 记录目标图层为应用结果
                mockupState: 'applied', // 设置为 applied 状态，显示"将图片拖放到这里"
                mockupDesignId: designLayerId
            }))
            
            console.log('[Mockup] Applied successfully! Only one result layer visible.')
            console.log('[Mockup] Design layer hidden, can be shown again by clicking "取消" to adjust.')
            
        } catch (error) {
            console.error('[Mockup] Failed:', error)
            
            // 降级到客户端合成
            console.log('[Mockup] Using fallback client-side composition...')
            
            try {
                const canvas = document.createElement('canvas')
                const ctx = canvas.getContext('2d')!
                
                // 加载目标图像
                const targetImg = new Image()
                targetImg.crossOrigin = 'anonymous'
                
                await new Promise((resolve, reject) => {
                    targetImg.onload = resolve
                    targetImg.onerror = reject
                    targetImg.src = targetLayer.src!.startsWith('http') 
                        ? `/api/image-proxy?url=${encodeURIComponent(targetLayer.src!)}` 
                        : targetLayer.src!
                })
                
                canvas.width = targetImg.width
                canvas.height = targetImg.height
                ctx.drawImage(targetImg, 0, 0)
                
                // 加载设计图
                const designImg = new Image()
                designImg.crossOrigin = 'anonymous'
                
                await new Promise((resolve, reject) => {
                    designImg.onload = resolve
                    designImg.onerror = reject
                    designImg.src = designLayer.src!.startsWith('http')
                        ? `/api/image-proxy?url=${encodeURIComponent(designLayer.src!)}`
                        : designLayer.src!
                })
                
                // 计算相对位置
                const relX = (designLayer.x - targetLayer.x) / targetImg.width
                const relY = (designLayer.y - targetLayer.y) / targetImg.height
                const relW = (designLayer.width || 0) / targetImg.width
                const relH = (designLayer.height || 0) / targetImg.height
                
                const x = relX * canvas.width
                const y = relY * canvas.height
                const w = relW * canvas.width
                const h = relH * canvas.height
                
                // 绘制设计图
                ctx.save()
                ctx.globalCompositeOperation = 'multiply'
                ctx.globalAlpha = 0.95
                ctx.drawImage(designImg, x, y, w, h)
                ctx.restore()
                
                const resultDataUrl = canvas.toDataURL('image/png')
                
                // 创建 Mockup 结果图层
                const mockupResultId = `mockup-result-${Date.now()}`
                
                const oldAppliedId = get().mockupAppliedLayerId
                if (oldAppliedId) {
                    set((state) => ({
                        layers: state.layers.filter(l => l.id !== oldAppliedId)
                    }))
                }
                
                set((state) => ({
                    layers: [
                        ...state.layers,
                        {
                            id: mockupResultId,
                            type: 'image' as const,
                            src: resultDataUrl,
                            x: targetLayer.x,
                            y: targetLayer.y,
                            width: targetLayer.width,
                            height: targetLayer.height,
                            scaleX: 1,
                            scaleY: 1,
                            rotation: 0,
                            visible: true,
                            locked: false,
                            opacity: 1,
                            genStatus: 'idle' as const,
                            name: 'Mockup Result',
                            mockupOriginalSrc: targetLayer.src  // 保存原始图像
                        }
                    ],
                    mockupAppliedLayerId: mockupResultId,
                    mockupState: 'applied',  // 设置为 applied 状态
                    mockupDesignId: designLayerId
                }))
                
                // 隐藏设计图层（已融合到结果中）
                set((state) => ({
                    layers: state.layers.map(l =>
                        l.id === designLayerId 
                            ? { ...l, visible: false }  // 完全隐藏
                            : l
                    ),
                    selectedIds: []  // 取消所有选中，移除蓝色边框
                }))
                
                console.log('[Mockup] Fallback applied successfully')
                
            } catch (fallbackError) {
                console.error('[Mockup] Fallback also failed:', fallbackError)
                set({ mockupState: 'mockup_mode' })
            }
        }
    },

    setProjectId: (id) => set({ projectId: id }),
    setStagePos: (pos) => set({ stagePos: pos }),

    initialize: (layers) => {
        // Self-healing: Deduplicate IDs to prevent synchronized movement bugs
        const seenIds = new Set<string>()
        const cleanLayers = layers.map(layer => {
            if (seenIds.has(layer.id)) {
                const newId = uuidv4()
                return { ...layer, id: newId }
            }
            seenIds.add(layer.id)
            return layer
        })
        set({ layers: cleanLayers, selectedIds: [] })
    },

    // Refined Add Layer to auto-select
    addLayer: (layer) => {
        const id = uuidv4()
        const newLayer = { ...layer, id, visible: true, locked: false }
        set((state) => ({
            layers: [...state.layers, newLayer],
            selectedIds: [id],
            tool: 'select'
        }))
        return newLayer
    },

    updateLayer: (id, attrs) => set((state) => ({
        layers: state.layers.map((l) => (l.id === id ? { ...l, ...attrs } : l))
    })),

    removeLayer: (id) => set((state) => ({
        layers: state.layers.filter((l) => l.id !== id),
        selectedIds: state.selectedIds.filter((sid) => sid !== id)
    })),

    selectLayer: (id, multi = false) => set((state) => {
        if (id === null) return { selectedIds: [] }
        if (multi) {
            return {
                selectedIds: state.selectedIds.includes(id)
                    ? state.selectedIds.filter(sid => sid !== id)
                    : [...state.selectedIds, id]
            }
        }
        return { selectedIds: [id] }
    }),

    setTool: (tool) => set({ tool }),

    setZoom: (zoom) => set({ zoom }),

    bringToFront: (id) => set((state) => {
        const layerIndex = state.layers.findIndex(l => l.id === id)
        if (layerIndex < 0 || layerIndex === state.layers.length - 1) return state

        const newLayers = [...state.layers]
        const [removed] = newLayers.splice(layerIndex, 1)
        newLayers.push(removed)
        return { layers: newLayers }
    }),

    sendToBack: (id) => set((state) => {
        const layerIndex = state.layers.findIndex(l => l.id === id)
        if (layerIndex <= 0) return state

        const newLayers = [...state.layers]
        const [removed] = newLayers.splice(layerIndex, 1)
        newLayers.unshift(removed)
        return { layers: newLayers }
    }),

    moveUp: (id) => set((state) => {
        const index = state.layers.findIndex(l => l.id === id)
        if (index < 0 || index === state.layers.length - 1) return state

        const newLayers = [...state.layers]
        const temp = newLayers[index]
        newLayers[index] = newLayers[index + 1]
        newLayers[index + 1] = temp
        return { layers: newLayers }
    }),

    moveDown: (id) => set((state) => {
        const index = state.layers.findIndex(l => l.id === id)
        if (index <= 0) return state

        const newLayers = [...state.layers]
        const temp = newLayers[index]
        newLayers[index] = newLayers[index - 1]
        newLayers[index - 1] = temp
        return { layers: newLayers }
    }),

    toggleLock: (id) => set((state) => ({
        layers: state.layers.map(l => l.id === id ? { ...l, locked: !l.locked } : l)
    })),

    toggleVisibility: (id) => set((state) => ({
        layers: state.layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l)
    })),

    duplicateLayer: (id) => set((state) => {
        const layer = state.layers.find(l => l.id === id)
        if (!layer) return state

        const newId = uuidv4()
        const newLayer = { ...layer, id: newId, x: layer.x + 20, y: layer.y + 20 }
        return {
            layers: [...state.layers, newLayer],
            selectedIds: [newId]
        }
    }),

    removeBackground: async (id) => {
        const layer = get().layers.find(l => l.id === id)
        if (!layer || layer.type !== 'image' || !layer.src) return

        // 设置生成状态
        set((state) => ({
            layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'generating' as const } : l)
        }))

        try {
            const response = await fetch('/api/remove-bg', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrl: layer.src })
            })

            const data = await response.json()

            if (data.success && data.url) {
                // 更新图层的图片 URL
                set((state) => ({
                    layers: state.layers.map(l =>
                        l.id === id ? { ...l, src: data.url, genStatus: 'idle' as const } : l
                    )
                }))
            } else {
                // 失败时恢复状态
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
                }))
                console.error('Remove background failed:', data.error)
            }
        } catch (error) {
            console.error('Remove background error:', error)
            // 错误时恢复状态
            set((state) => ({
                layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
            }))
        }
    },

    editImage: async (ids, prompt) => {
        const layers = get().layers.filter(l => ids.includes(l.id))
        const imageUrls = layers.filter(l => l.type === 'image').map(l => l.src).filter(Boolean) as string[]

        if (imageUrls.length === 0) return

        // Set status to generating on the first layer for feedback
        set((state) => ({
            layers: state.layers.map(l => l.id === ids[0] ? { ...l, genStatus: 'generating' as const } : l)
        }))

        try {
            const response = await fetch('/api/edit-image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrls, prompt })
            })

            const data = await response.json()
            if (data.url) {
                const id = uuidv4()
                const firstLayer = layers[0]
                const gap = 20 // 原图和新图之间的间距

                set((state) => ({
                    layers: [
                        ...state.layers.map(l => l.id === ids[0] ? { ...l, genStatus: 'idle' as const } : l),
                        {
                            id,
                            type: 'image',
                            // 新图片放在原图右边：原图 x + 原图宽度 + 间距
                            x: (firstLayer.x || 0) + (firstLayer.width || 400) + gap,
                            y: firstLayer.y || 0, // 保持相同的 y 坐标
                            width: firstLayer.width,
                            height: firstLayer.height,
                            src: data.url,
                            visible: true,
                            locked: false,
                            genStatus: 'idle' as const
                        }
                    ],
                    selectedIds: [id]
                }))
            } else {
                set((state) => ({
                    layers: state.layers.map(l => l.id === ids[0] ? { ...l, genStatus: 'idle' as const } : l)
                }))
            }
        } catch (error) {
            console.error('AI Edit failed:', error)
            set((state) => ({
                layers: state.layers.map(l => l.id === ids[0] ? { ...l, genStatus: 'idle' as const } : l)
            }))
        }
    },

    explodeLayer: async (id: string) => {
        const layer = get().layers.find(l => l.id === id)
        if (!layer || layer.type !== 'image' || !layer.src) return

        // Step 1: Create a duplicate layer immediately to the right with loading status
        // This provides instant visual feedback to the user
        const duplicateId = uuidv4()
        const gap = 20 // Gap between original and duplicate

        set((state) => ({
            layers: [
                ...state.layers, // Keep original layer unchanged
                {
                    id: duplicateId,
                    type: 'image' as const,
                    x: layer.x + (layer.width || 400) + gap,
                    y: layer.y,
                    width: layer.width,
                    height: layer.height,
                    src: layer.src, // Same image initially
                    visible: true,
                    locked: false,
                    genStatus: 'generating' as const, // Show loading state
                    genPrompt: '图片生成中...'
                }
            ],
            selectedIds: [id, duplicateId]
        }))

        try {
            const response = await fetch('/api/explode', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrl: layer.src })
            })

            const data = await response.json()
            console.log('[explodeLayer] API response:', JSON.stringify(data, null, 2))

            if (data.success && data.layers && Array.isArray(data.layers)) {
                // Create new layers from the exploded result
                // Filter to only include layers with URLs (image layers)
                // Text layers are handled separately
                const imageLayers = data.layers.filter((l: any) => l.url && l.type !== 'text')
                const textLayers = data.layers.filter((l: any) => l.type === 'text' && l.text)

                console.log('[explodeLayer] Image layers:', imageLayers.length)
                console.log('[explodeLayer] Text layers:', textLayers.length)

                // Postion new layers exactly where the original was (In-Place Replacement)
                const baseX = layer.x
                const baseY = layer.y

                // Calculate scale ratio first (needed for both text-images and fallback text)
                // We need to know the natural size of the original image to map OCR coordinates (natural pixels) to Canvas coordinates
                let scaleX = 1
                let scaleY = 1
                if (layer.src) {
                    try {
                        const img = new globalThis.Image()
                        img.src = layer.src
                        await new Promise((resolve) => { img.onload = resolve; img.onerror = resolve })
                        if (img.naturalWidth && img.naturalHeight) {
                            scaleX = (layer.width || img.naturalWidth) / img.naturalWidth
                            scaleY = (layer.height || img.naturalHeight) / img.naturalHeight
                        }
                    } catch (e) {
                        console.warn('Failed to load image for scale calc', e)
                    }
                }

                const newLayers: CanvasLayer[] = []

                // Add image layers (background, subject, smart text images)
                // Note: The API usually returns [background, subject, ...textImages], so order is preserved.
                imageLayers.forEach((layerInfo: any, index: number) => {
                    let lx = baseX
                    let ly = baseY
                    let lw = layer.width
                    let lh = layer.height

                    // Smart Text Image Logic: Use specific coordinates from cropping
                    if (layerInfo.subtype === 'text-image') {
                        lx = baseX + (layerInfo.x || 0) * scaleX
                        ly = baseY + (layerInfo.y || 0) * scaleY
                        lw = (layerInfo.width || 100) * scaleX
                        lh = (layerInfo.height || 100) * scaleY
                    }

                    newLayers.push({
                        id: uuidv4(),
                        type: 'image' as const,
                        x: lx,
                        y: ly,
                        width: lw,
                        height: lh,
                        src: layerInfo.url,
                        visible: true,
                        locked: false,
                        genStatus: 'idle' as const,
                        genPrompt: layerInfo.name || layerInfo.type,
                        opacity: 1,
                        // Metadata
                        subtype: layerInfo.subtype,
                        ocrText: layerInfo.ocrText,
                        ocrRotation: layerInfo.ocrRotation,
                        ocrStyle: layerInfo.ocrStyle
                    })
                })

                // Add text layers (Fallback for failed mattings)
                textLayers.forEach((textInfo: any, index: number) => {
                    // Map OCR coordinates to Canvas
                    // textInfo.x/y/width/height are in natural image pixels
                    const scaleFactor = scaleX // Use scaleX as primary scale factor (assuming uniform scaling largely)

                    // Logic to correct Rotation and Dimensions
                    // If OCR reports 90/-90 deg, it means the bounding box is rotated.
                    // But if the Text Content is horizontal (e.g. English word), we often want Rotation 0.
                    let finalRotation = textInfo.rotation || 0
                    let visualW = textInfo.width
                    let visualH = textInfo.height

                    // If angle is vertical (near 90), swap W/H to get Visual Dimensions
                    if (Math.abs(Math.abs(finalRotation) - 90) < 10) {
                        visualW = textInfo.height
                        visualH = textInfo.width

                        // Heuristic: If Text is English/Horizontal-ish and Visual Box is Wide
                        // Then Force Rotation 0 (The text runs horizontally)
                        // This fixes "Coffee" appearing vertical.
                        if (visualW > visualH * 1.5 && textInfo.text.length > 1) {
                            finalRotation = 0
                        }
                    }

                    const tx = (textInfo.x || 0) * scaleX
                    const ty = (textInfo.y || 0) * scaleY

                    // Estimate Font Size from Visual Height
                    // Standard Line Height is roughly 1.0 - 1.2 x FontSize. 
                    const tFontSize = visualH * scaleY * 0.85

                    // Validate Color
                    let finalFill = textInfo.fill
                    if (!finalFill || finalFill === 'null' || finalFill === 'unknown') {
                        finalFill = '#333333'
                    }

                    newLayers.push({
                        id: uuidv4(),
                        type: 'text' as const,
                        x: baseX + tx,
                        y: baseY + ty,
                        // If we force Rotation 0 on a previously 90-deg box, we need to adjust X/Y?
                        // No, X/Y is usually Top-Left of the unrotated rect.
                        // But if we change rotation, we might visual shift.
                        // For now we accept standard position.

                        width: visualW * scaleX, // Set width for wrapping/bounding
                        text: textInfo.text || '',
                        fontSize: Math.max(12, tFontSize), // Min size
                        fontFamily: 'Source Han Sans CN',
                        fill: finalFill,
                        visible: true,
                        locked: false,
                        genStatus: 'idle' as const,
                        textAlign: 'left', // OCR gives bounding box, usually left aligned inside
                        fontStyle: textInfo.style === 'heading' ? 'bold' : 'normal',
                        rotation: finalRotation,
                        genPrompt: textInfo.name || `text_${index + 1}`
                    })
                })

                // If no valid layers were created, keep the original (revert loading state)
                if (newLayers.length === 0) {
                    console.warn('[explodeLayer] No valid layers created from response')
                    set((state) => ({
                        layers: state.layers.filter(l => l.id !== duplicateId),
                        selectedIds: [id]
                    }))
                    return
                }

                set((state) => {
                    // Find index of the original layer to replace
                    // Note: 'id' is the original layer ID
                    const originalIndex = state.layers.findIndex(l => l.id === id)

                    // Filter out duplicate (loading) layer
                    const layersWithoutDuplicate = state.layers.filter(l => l.id !== duplicateId)

                    // If original found, replace it. Otherwise append.
                    let finalLayers = [...layersWithoutDuplicate]

                    if (originalIndex !== -1) {
                        // Hide original layer (instead of removing) and insert new layers
                        finalLayers = state.layers.flatMap(l => {
                            if (l.id === duplicateId) return [] // Remove duplicate
                            if (l.id === id) return [{ ...l, visible: false }, ...newLayers] // Hide original, add new layers
                            return [l]
                        })
                    } else {
                        // Fallback: append
                        finalLayers = [...finalLayers, ...newLayers]
                    }

                    return {
                        layers: finalLayers,
                        selectedIds: newLayers.map((l: any) => l.id),
                        isExploding: true,
                        explodingOriginalId: id,
                        explodedLayerIds: newLayers.map(l => l.id)
                    }
                })
            } else {
                // On failure, remove the duplicate
                set((state) => ({
                    layers: state.layers.filter(l => l.id !== duplicateId),
                    selectedIds: [id]
                }))
            }
        } catch (error) {
            console.error('OmniPSD Explode failed:', error)
            // On error, remove the duplicate
            set((state) => ({
                layers: state.layers.filter(l => l.id !== duplicateId),
                selectedIds: [id]
            }))
        }
    },

    mergeLayers: (ids) => {
        set({ isMerging: true, selectedIds: ids })
    },

    finishMerge: (newLayer) => {
        const { layers, selectedIds } = get()
        // Remove merged layers
        const remainingLayers = layers.filter(l => !selectedIds.includes(l.id))

        // Add new layer
        set({
            layers: [...remainingLayers, newLayer],
            selectedIds: [newLayer.id],
            isMerging: false
        })
    },

    generativeFill: async (id, maskData, prompt) => {
        console.log('generativeFill placeholder')
    },

    editText: async (id, originalText, newText) => {
        console.log('editText placeholder')
    },

    setTriggerDownload: () => set({ downloadTrigger: Date.now() }),
    resetDownload: () => set({ downloadTrigger: 0 }),
    setIsErasing: (isErasing) => set({ isErasing }),
    setIsTextEditing: (isTextEditing) => set({ isTextEditing }),
    setIsGenerativeFilling: (isGenerativeFilling) => set({ isGenerativeFilling }),
    setIsQuickEditing: (isQuickEditing) => set({ isQuickEditing }),

    upscaleLayer: async (id, scale) => {
        const layer = get().layers.find(l => l.id === id)
        if (!layer || layer.type !== 'image' || !layer.src) return

        set((state) => ({
            layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'generating' as const } : l)
        }))

        try {
            const response = await fetch('/api/upscale', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrl: layer.src, scale })
            })

            const data = await response.json()
            if (data.url) {
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, src: data.url, genStatus: 'idle' as const } : l)
                }))
            } else {
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
                }))
            }
        } catch (error) {
            console.error('Upscale failed:', error)
            set((state) => ({
                layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
            }))
        }
    },

    eraseArea: async (id, maskData, prompt) => {
        const layer = get().layers.find(l => l.id === id)
        if (!layer || layer.type !== 'image' || !layer.src) return

        set((state) => ({
            layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'generating' as const } : l)
        }))

        try {
            const response = await fetch('/api/erase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrl: layer.src, maskData, prompt })
            })

            const data = await response.json()
            if (data.url) {
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, src: data.url, genStatus: 'idle' as const } : l)
                }))
            } else {
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
                }))
            }
        } catch (error) {
            console.error('Erase failed:', error)
            set((state) => ({
                layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
            }))
        }
    },

    extendLayer: async (id, direction, ratio, prompt) => {
        const layer = get().layers.find(l => l.id === id)
        if (!layer || layer.type !== 'image' || !layer.src) return

        set((state) => ({
            layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'generating' as const } : l)
        }))

        try {
            const response = await fetch('/api/outpaint', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrl: layer.src, direction, ratio, prompt })
            })

            const data = await response.json()
            if (data.url) {
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, src: data.url, genStatus: 'idle' as const } : l)
                }))
            } else {
                set((state) => ({
                    layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
                }))
            }
        } catch (error) {
            console.error('Extend failed:', error)
            set((state) => ({
                layers: state.layers.map(l => l.id === id ? { ...l, genStatus: 'idle' as const } : l)
            }))
        }
    },

    confirmExplode: () => {
        // 确认分解：保持分解后的图层，移除原始图层，退出编辑模式
        const { explodingOriginalId } = get()

        set((state) => ({
            layers: state.layers.filter(l => l.id !== explodingOriginalId),
            isExploding: false,
            explodingOriginalId: null,
            explodedLayerIds: []
        }))
    },

    cancelExplode: () => {
        // 取消分解：删除分解后的图层，恢复原始图层的可见性
        const { explodingOriginalId, explodedLayerIds } = get()

        set((state) => ({
            layers: state.layers
                .filter(l => !explodedLayerIds.includes(l.id)) // 删除分解后的图层
                .map(l => l.id === explodingOriginalId ? { ...l, visible: true } : l), // 恢复原始图层
            selectedIds: explodingOriginalId ? [explodingOriginalId] : [],
            isExploding: false,
            explodingOriginalId: null,
            explodedLayerIds: []
        }))
    },

    // Group Layers
    groupLayers: (ids: string[]) => {
        if (ids.length < 2) return

        const { layers } = get()
        const groupLayers = layers.filter(l => ids.includes(l.id))
        
        // 计算组的边界
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        groupLayers.forEach(layer => {
            minX = Math.min(minX, layer.x)
            minY = Math.min(minY, layer.y)
            maxX = Math.max(maxX, layer.x + (layer.width || 0))
            maxY = Math.max(maxY, layer.y + (layer.height || 0))
        })

        const groupId = uuidv4()
        
        set((state) => ({
            layers: [
                ...state.layers.filter(l => !ids.includes(l.id)),
                {
                    id: groupId,
                    type: 'group' as const,
                    x: minX,
                    y: minY,
                    width: maxX - minX,
                    height: maxY - minY,
                    visible: true,
                    locked: false,
                    children: ids,
                    name: '编组'
                },
                ...groupLayers.map(l => ({ ...l, parentId: groupId }))
            ],
            selectedIds: [groupId]
        }))
    },

    ungroupLayers: (groupId: string) => {
        const { layers } = get()
        const group = layers.find(l => l.id === groupId)
        
        if (!group || group.type !== 'group') return

        set((state) => ({
            layers: state.layers
                .filter(l => l.id !== groupId)
                .map(l => l.parentId === groupId ? { ...l, parentId: undefined } : l),
            selectedIds: group.children || []
        }))
    },

    // Mockup Interaction
    mockupState: 'idle',
    mockupTargetId: null,
    mockupDesignId: null,
    mockupAppliedLayerId: null,
    mockupConfig: {
        material: 'auto',
        quality: 'standard',
        autoDetect: true,
        customPrompt: ''
    },
    mockupElements: [],
    mockupHoveredElementId: null,
    mockupPreviewPosition: null,
    setMockupState: (state) => set({ mockupState: state }),
    setMockupTargetId: (id) => set({ mockupTargetId: id }),
    setMockupDesignId: (id) => set({ mockupDesignId: id }),
    setMockupAppliedLayerId: (id) => set({ mockupAppliedLayerId: id }),
    setMockupConfig: (config) => set((state) => ({
        mockupConfig: { ...state.mockupConfig, ...config }
    })),
    setMockupElements: (elements) => set({ mockupElements: elements }),
    setMockupHoveredElementId: (id) => set({ mockupHoveredElementId: id }),
    setMockupPreviewPosition: (pos) => set({ mockupPreviewPosition: pos }),
    
    cancelMockupPreview: () => {
        set({ 
            mockupState: 'mockup_mode',
            mockupDesignId: null,
            mockupHoveredElementId: null,
            mockupPreviewPosition: null
        })
    },
    
    /**
     * 加载 Mockup 元素（表面检测）
     */
    loadMockupElements: async (targetLayerId: string) => {
        const targetLayer = get().layers.find(l => l.id === targetLayerId)
        
        if (!targetLayer || targetLayer.type !== 'image' || !targetLayer.src) {
            console.error('Invalid target layer for mockup')
            return
        }
        
        console.log('[Mockup] Loading elements for:', targetLayer.src)
        
        // 设置加载状态
        set({ mockupState: 'processing' })
        
        // 更新图层状态为分析中
        set((state) => ({
            layers: state.layers.map(l => 
                l.id === targetLayerId 
                    ? { ...l, genStatus: 'analyzing' as const, genPrompt: 'AI 正在分析图片表面...' }
                    : l
            )
        }))
        
        try {
            // 调用 AI 表面检测 API
            const response = await fetch('/api/v1/mockup/detect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageUrl: targetLayer.src
                })
            })
            
            const data = await response.json()
            
            if (data.success && data.elements) {
                console.log(`[Mockup] Detected ${data.elements.length} elements`)
                set({ 
                    mockupElements: data.elements,
                    mockupState: 'mockup_mode'
                })
                
                // 更新图层状态为成功
                set((state) => ({
                    layers: state.layers.map(l => 
                        l.id === targetLayerId 
                            ? { ...l, genStatus: 'success' as const, genPrompt: `检测到 ${data.elements.length} 个可贴合区域` }
                            : l
                    )
                }))
            } else {
                // 降级：使用整个图片作为默认元素
                console.log('[Mockup] Using default element (whole image)')
                set({
                    mockupElements: [{
                        id: 'default',
                        type: 'area' as const,
                        name: '整个图片',
                        boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                        confidence: 1.0
                    }],
                    mockupState: 'mockup_mode'
                })
                
                // 更新图层状态
                set((state) => ({
                    layers: state.layers.map(l => 
                        l.id === targetLayerId 
                            ? { ...l, genStatus: 'success' as const, genPrompt: '使用整个图片作为贴合区域' }
                            : l
                    )
                }))
            }
        } catch (error) {
            console.error('[Mockup] Element detection failed:', error)
            
            // 降级：使用整个图片
            set({
                mockupElements: [{
                    id: 'default',
                    type: 'area' as const,
                    name: '整个图片',
                    boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                    confidence: 1.0
                }],
                mockupState: 'mockup_mode'
            })
            
            // 更新图层状态为失败
            set((state) => ({
                layers: state.layers.map(l => 
                    l.id === targetLayerId 
                        ? { ...l, genStatus: 'idle' as const, genPrompt: '检测失败，使用默认区域' }
                        : l
                )
            }))
        }
    },
    
    /**
     * 实时更新 Mockup 位置（拖动时调用）
     */
    updateMockupPosition: async (designLayerId: string, targetLayerId: string, elementId?: string) => {
        const designLayer = get().layers.find(l => l.id === designLayerId)
        const targetLayer = get().layers.find(l => l.id === targetLayerId)
        
        if (!designLayer || !targetLayer) return
        
        // 如果已经有应用的 Mockup 图层，删除它
        const appliedLayerId = get().mockupAppliedLayerId
        if (appliedLayerId) {
            set((state) => ({
                layers: state.layers.filter(l => l.id !== appliedLayerId)
            }))
        }
        
        // 重新应用 Mockup
        await get().applyMockup(designLayerId, targetLayerId, elementId)
    },
    
    applyMockup: async (designLayerId: string, targetLayerId: string, elementId?: string) => {
        const designLayer = get().layers.find(l => l.id === designLayerId)
        const targetLayer = get().layers.find(l => l.id === targetLayerId)
        
        if (!designLayer || !targetLayer || designLayer.type !== 'image' || targetLayer.type !== 'image') {
            console.error('Invalid layers for mockup')
            return
        }
        
        if (!designLayer.src || !targetLayer.src) {
            console.error('Missing image sources')
            return
        }
        
        // 设置处理状态
        set({ mockupState: 'processing' })
        
        try {
            // 获取目标元素
            let targetElement = null
            if (elementId) {
                targetElement = get().mockupElements.find(e => e.id === elementId)
            }
            
            if (!targetElement) {
                targetElement = {
                    id: 'default',
                    type: 'area' as const,
                    name: '整个图片',
                    boundingBox: { x: 0, y: 0, width: 1, height: 1 },
                    confidence: 1.0
                }
            }
            
            console.log('[Mockup] Applying to element:', targetElement.name)
            console.log('[Mockup] Design position:', { x: designLayer.x, y: designLayer.y, w: designLayer.width, h: designLayer.height })
            
            // 使用生产级 API
            const response = await fetch('/api/v1/mockup/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetImage: targetLayer.src,
                    designImage: designLayer.src,
                    element: targetElement,
                    options: {
                        quality: 'high',
                        style: 'realistic',
                        lighting: 'auto'
                    }
                })
            })
            
            const data = await response.json()
            
            if (!data.success) {
                throw new Error(data.error || 'Mockup generation failed')
            }
            
            console.log(`[Mockup] Completed in ${data.result.processingTime}ms`)
            
            // 创建新的 Mockup 结果图层（覆盖在目标图层上）
            const mockupResultId = `mockup-result-${Date.now()}`
            
            // 删除旧的 Mockup 结果图层（如果存在）
            const oldAppliedId = get().mockupAppliedLayerId
            if (oldAppliedId) {
                set((state) => ({
                    layers: state.layers.filter(l => l.id !== oldAppliedId)
                }))
            }
            
            // 添加新的 Mockup 结果图层
            set((state) => ({
                layers: [
                    ...state.layers,
                    {
                        id: mockupResultId,
                        type: 'image' as const,
                        src: data.result.imageUrl,
                        x: targetLayer.x,
                        y: targetLayer.y,
                        width: targetLayer.width,
                        height: targetLayer.height,
                        scaleX: 1,
                        scaleY: 1,
                        rotation: 0,
                        visible: true,
                        locked: false,
                        opacity: 1,
                        genStatus: 'idle' as const,
                        name: 'Mockup Result'
                    }
                ],
                mockupAppliedLayerId: mockupResultId,
                mockupState: 'applied',
                mockupDesignId: designLayerId
            }))
            
            // 隐藏设计图层（已融合到结果中）
            set((state) => ({
                layers: state.layers.map(l =>
                    l.id === designLayerId 
                        ? { ...l, visible: false }  // 完全隐藏
                        : l
                ),
                selectedIds: []  // 取消所有选中，移除蓝色边框
            }))
            
            console.log('[Mockup] Applied successfully! Only result layer visible.')
            
        } catch (error) {
            console.error('[Mockup] Failed:', error)
            
            // 降级到客户端合成
            console.log('[Mockup] Using fallback client-side composition...')
            
            try {
                const canvas = document.createElement('canvas')
                const ctx = canvas.getContext('2d')!
                
                // 加载目标图像
                const targetImg = new Image()
                targetImg.crossOrigin = 'anonymous'
                
                await new Promise((resolve, reject) => {
                    targetImg.onload = resolve
                    targetImg.onerror = reject
                    targetImg.src = targetLayer.src!.startsWith('http') 
                        ? `/api/image-proxy?url=${encodeURIComponent(targetLayer.src!)}` 
                        : targetLayer.src!
                })
                
                canvas.width = targetImg.width
                canvas.height = targetImg.height
                ctx.drawImage(targetImg, 0, 0)
                
                // 加载设计图
                const designImg = new Image()
                designImg.crossOrigin = 'anonymous'
                
                await new Promise((resolve, reject) => {
                    designImg.onload = resolve
                    designImg.onerror = reject
                    designImg.src = designLayer.src!.startsWith('http')
                        ? `/api/image-proxy?url=${encodeURIComponent(designLayer.src!)}`
                        : designLayer.src!
                })
                
                // 计算相对位置
                const relX = (designLayer.x - targetLayer.x) / targetImg.width
                const relY = (designLayer.y - targetLayer.y) / targetImg.height
                const relW = (designLayer.width || 0) / targetImg.width
                const relH = (designLayer.height || 0) / targetImg.height
                
                const x = relX * canvas.width
                const y = relY * canvas.height
                const w = relW * canvas.width
                const h = relH * canvas.height
                
                // 绘制设计图
                ctx.save()
                ctx.globalCompositeOperation = 'multiply'
                ctx.globalAlpha = 0.95
                ctx.drawImage(designImg, x, y, w, h)
                ctx.restore()
                
                const resultDataUrl = canvas.toDataURL('image/png')
                
                // 创建 Mockup 结果图层
                const mockupResultId = `mockup-result-${Date.now()}`
                
                const oldAppliedId = get().mockupAppliedLayerId
                if (oldAppliedId) {
                    set((state) => ({
                        layers: state.layers.filter(l => l.id !== oldAppliedId)
                    }))
                }
                
                set((state) => ({
                    layers: [
                        ...state.layers,
                        {
                            id: mockupResultId,
                            type: 'image' as const,
                            src: resultDataUrl,
                            x: targetLayer.x,
                            y: targetLayer.y,
                            width: targetLayer.width,
                            height: targetLayer.height,
                            scaleX: 1,
                            scaleY: 1,
                            rotation: 0,
                            visible: true,
                            locked: false,
                            opacity: 1,
                            genStatus: 'idle' as const,
                            name: 'Mockup Result'
                        }
                    ],
                    mockupAppliedLayerId: mockupResultId,
                    mockupState: 'applied',
                    mockupDesignId: designLayerId
                }))
                
                // 保持设计图层可见
                set((state) => ({
                    layers: state.layers.map(l =>
                        l.id === designLayerId 
                            ? { ...l, visible: true, opacity: 0.5 }
                            : l
                    )
                }))
                
                console.log('[Mockup] Fallback applied successfully')
                
            } catch (fallbackError) {
                console.error('[Mockup] Fallback also failed:', fallbackError)
                set({ mockupState: 'mockup_mode' })
            }
        }
    },
}))

// HMR-safe store export
// In development, the store is cached on the window object to survive hot module replacement
// This prevents the canvas from resetting when you edit code and the module reloads
export const useCanvasStore = typeof window !== 'undefined' && process.env.NODE_ENV === 'development'
    ? (window.__CANVAS_STORE_CACHE__ ??= createCanvasStore())
    : createCanvasStore()

