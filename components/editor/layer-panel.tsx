"use client"

import { useState, useRef, useEffect } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import { useI18n } from '@/lib/i18n'
import { Layers, Clock, X, Eye, EyeOff, Trash2, GripVertical, Pencil, Lock, Unlock, Folder, FolderPlus, FolderMinus, Wand2 } from 'lucide-react'
import { EffectsPanel } from './effects-panel'
import {
    DndContext,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable,
    arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// ... imports

interface LayerPanelProps {
    isOpen?: boolean
    onClose?: () => void
    className?: string
}

export function LayerPanel({ isOpen = true, onClose, className = '' }: LayerPanelProps) {
    const { t } = useI18n()
    // Removed internal isOpen state
    const [activeTab, setActiveTab] = useState<'history' | 'layers'>('layers')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editingName, setEditingName] = useState('')
    const [showEffectsPanel, setShowEffectsPanel] = useState(false)
    const { layers, selectedIds, selectLayer, updateLayer, removeLayer, setLayers, createGroup, ungroupLayer, toggleGroupCollapse } = useCanvasStore()

    // ... (selectors and sensors remain the same)
    const selectedLayer = selectedIds.length === 1 ? layers.find(l => l.id === selectedIds[0]) : null
    const currentOpacity = selectedLayer?.opacity !== undefined ? Math.round(selectedLayer.opacity * 100) : 100

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    )

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            const oldIndex = layers.findIndex(l => l.id === active.id)
            const newIndex = layers.findIndex(l => l.id === over.id)

            const newLayers = arrayMove(layers, oldIndex, newIndex)
            setLayers(newLayers)
        }
    }

    const handleOpacityChange = (value: number) => {
        if (selectedLayer) {
            updateLayer(selectedLayer.id, { opacity: value / 100 })
        }
    }

    // Removed floating button logic (handled by parent/layout)

    const handleStartRename = (layer: any) => {
        setEditingId(layer.id)
        setEditingName(layer.name || '')
    }

    const handleSaveRename = () => {
        if (editingId && editingName.trim()) {
            updateLayer(editingId, { name: editingName.trim() })
        }
        setEditingId(null)
        setEditingName('')
    }

    const handleCancelRename = () => {
        setEditingId(null)
        setEditingName('')
    }

    // ... (flattenedLayers logic remains the same)
    const flattenedLayers = (() => {
        const groupMap = new Map<string, any[]>()
        const rootLayers: any[] = []

        layers.forEach(l => {
            if (l.parentId) {
                const siblings = groupMap.get(l.parentId) || []
                siblings.push(l)
                groupMap.set(l.parentId, siblings)
            } else {
                rootLayers.push(l)
            }
        })

        const result: any[] = []

        // Helper to sort layers by original index descending (top first)
        const sortLayers = (list: any[]) => {
            return list.sort((a, b) => {
                const idxA = layers.indexOf(a)
                const idxB = layers.indexOf(b)
                return idxB - idxA
            })
        }

        const traverse = (list: any[], depth: number) => {
            const sorted = sortLayers(list)
            sorted.forEach(layer => {
                result.push({ ...layer, depth })
                if (layer.type === 'group' && !layer.collapsed) {
                    const children = groupMap.get(layer.id) || []
                    traverse(children, depth + 1)
                }
            })
        }

        traverse(rootLayers, 0)
        return result
    })()

    const layerIds = flattenedLayers.map(l => l.id)

    // Render nothing if not open? 
    // Actually, in the new layout, we might assume if rendered, it is open.
    // Or we respect the prop to hide.
    if (!isOpen) return null;

    return (
        <div className={`w-[260px] bg-white flex flex-col h-full ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-black rounded-full flex items-center justify-center">
                        <Layers className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">{t('canvas.layers')}</span>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                        title={t('common.close')}
                    >
                        <X className="w-4 h-4 text-gray-500" />
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100">
                <button
                    onClick={() => setActiveTab('history')}
                    className={`flex-1 px-4 py-2.5 text-xs font-medium transition-colors relative
                        ${activeTab === 'history'
                            ? 'text-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    {t('layerPanel.history')}
                    {activeTab === 'history' && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-900" />
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('layers')}
                    className={`flex-1 px-4 py-2.5 text-xs font-medium transition-colors relative
                        ${activeTab === 'layers'
                            ? 'text-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    {t('layerPanel.layers')}
                    {activeTab === 'layers' && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-900" />
                    )}
                </button>
            </div>

            {/* Blend Mode & Opacity Control - Only show when a single layer is selected */}
            {activeTab === 'layers' && selectedLayer && (
                <div className="px-3 py-3 border-b border-gray-100 bg-gray-50 space-y-3">
                    {/* Blend Mode */}
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-700">{t('layerPanel.blendMode')}</span>
                        <select
                            value={selectedLayer.blendMode || 'source-over'}
                            onChange={(e) => updateLayer(selectedLayer.id, { blendMode: e.target.value })}
                            className="text-xs text-gray-900 bg-white border border-gray-300 rounded px-2 py-1 outline-none focus:border-blue-500 min-w-[100px]"
                        >
                            <option value="source-over">{t('layerPanel.blendModes.normal')}</option>
                            <optgroup label={t('layerPanel.blendModes.darken')}>
                                <option value="multiply">{t('layerPanel.blendModes.multiply')}</option>
                                <option value="darken">{t('layerPanel.blendModes.darkenMode')}</option>
                                <option value="color-burn">{t('layerPanel.blendModes.colorBurn')}</option>
                            </optgroup>
                            <optgroup label={t('layerPanel.blendModes.lighten')}>
                                <option value="screen">{t('layerPanel.blendModes.screen')}</option>
                                <option value="lighten">{t('layerPanel.blendModes.lightenMode')}</option>
                                <option value="color-dodge">{t('layerPanel.blendModes.colorDodge')}</option>
                            </optgroup>
                            <optgroup label={t('layerPanel.blendModes.contrast')}>
                                <option value="overlay">{t('layerPanel.blendModes.overlay')}</option>
                                <option value="soft-light">{t('layerPanel.blendModes.softLight')}</option>
                                <option value="hard-light">{t('layerPanel.blendModes.hardLight')}</option>
                            </optgroup>
                            <optgroup label={t('layerPanel.blendModes.comparison')}>
                                <option value="difference">{t('layerPanel.blendModes.difference')}</option>
                                <option value="exclusion">{t('layerPanel.blendModes.exclusion')}</option>
                            </optgroup>
                            <optgroup label={t('layerPanel.blendModes.color')}>
                                <option value="hue">{t('layerPanel.blendModes.hue')}</option>
                                <option value="saturation">{t('layerPanel.blendModes.saturation')}</option>
                                <option value="color">{t('layerPanel.blendModes.colorMode')}</option>
                                <option value="luminosity">{t('layerPanel.blendModes.luminosity')}</option>
                            </optgroup>
                        </select>
                    </div>

                    {/* Opacity */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-gray-700">{t('layerPanel.opacity')}</span>
                            <div className="flex items-center gap-1">
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={currentOpacity}
                                    onChange={(e) => {
                                        const val = Math.max(0, Math.min(100, parseInt(e.target.value) || 0))
                                        handleOpacityChange(val)
                                    }}
                                    className="w-12 px-1 py-0.5 text-xs text-right border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                                />
                                <span className="text-xs text-gray-500">%</span>
                            </div>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={currentOpacity}
                            onChange={(e) => handleOpacityChange(parseInt(e.target.value))}
                            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                    </div>
                </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
                {activeTab === 'history' ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 px-4">
                        <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center mb-3">
                            <Clock className="w-8 h-8 text-gray-300" />
                        </div>
                        <p className="text-xs text-center text-gray-400">{t('layerPanel.noHistory')}</p>
                    </div>
                ) : (
                    <div className="p-2 space-y-1">
                        {layers.length === 0 ? (
                            <div className="text-center text-gray-400 text-xs py-8 px-4">
                                {t('layerPanel.noLayers')}
                            </div>
                        ) : (
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={handleDragEnd}
                            >
                                <SortableContext items={layerIds} strategy={verticalListSortingStrategy}>
                                    {flattenedLayers.map((layer) => (
                                        <SortableLayerItem
                                            key={layer.id}
                                            layer={layer}
                                            depth={layer.depth}
                                            isSelected={selectedIds.includes(layer.id)}
                                            isEditing={editingId === layer.id}
                                            editingName={editingName}
                                            onSelect={(multi) => selectLayer(layer.id, multi)}
                                            onToggleVisibility={() => updateLayer(layer.id, { visible: !layer.visible })}
                                            onToggleLock={() => updateLayer(layer.id, { locked: !layer.locked })}
                                            onDelete={() => removeLayer(layer.id)}
                                            onStartRename={() => handleStartRename(layer)}
                                            onSaveRename={handleSaveRename}
                                            onCancelRename={handleCancelRename}
                                            onEditingNameChange={setEditingName}
                                            onToggleCollapse={() => toggleGroupCollapse(layer.id)}
                                            t={t}
                                        />
                                    ))}
                                </SortableContext>
                            </DndContext>
                        )}
                    </div>
                )}
            </div>
            <div className="h-10 border-t border-gray-100 flex items-center justify-between px-2 bg-gray-50 flex-none z-10 relative">
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => createGroup(selectedIds)}
                        disabled={selectedIds.length === 0}
                        className="p-1.5 hover:bg-gray-200 rounded text-gray-600 disabled:opacity-30 disabled:hover:bg-transparent"
                        title={t('layerPanel.createGroup')}
                    >
                        <FolderPlus className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => {
                            if (selectedIds.length === 1 && layers.find(l => l.id === selectedIds[0])?.type === 'group') {
                                ungroupLayer(selectedIds[0])
                            }
                        }}
                        disabled={!(selectedIds.length === 1 && layers.find(l => l.id === selectedIds[0])?.type === 'group')}
                        className="p-1.5 hover:bg-gray-200 rounded text-gray-600 disabled:opacity-30 disabled:hover:bg-transparent"
                        title={t('layerPanel.ungroup')}
                    >
                        <FolderMinus className="w-4 h-4" />
                    </button>

                    {/* Effects Button */}
                    <div className="relative">
                        <button
                            className={`p-1.5 hover:bg-white hover:text-blue-600 hover:shadow-sm rounded transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 ${showEffectsPanel ? 'bg-white text-blue-600 shadow-sm' : ''}`}
                            title={t('layerPanel.effects')}
                            onClick={() => setShowEffectsPanel(!showEffectsPanel)}
                            disabled={selectedIds.length !== 1}
                        >
                            <Wand2 className="w-4 h-4" />
                        </button>
                        {showEffectsPanel && (
                            <div className="absolute bottom-full left-0 mb-2">
                                <EffectsPanel onClose={() => setShowEffectsPanel(false)} />
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => {
                            if (selectedIds.length > 0 && confirm(t('layerPanel.confirmDelete'))) {
                                selectedIds.forEach(id => removeLayer(id))
                            }
                        }}
                        disabled={selectedIds.length === 0}
                        className="p-1.5 hover:bg-red-100 rounded text-red-600 disabled:opacity-30 disabled:hover:bg-transparent"
                        title={t('layerPanel.deleteLayer')}
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}


function SortableLayerItem(props: any) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: props.layer.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        marginLeft: `${(props.depth || 0) * 16}px` // Indent the whole item
    }

    return (
        <div ref={setNodeRef} style={style}>
            <LayerItem {...props} dragHandleProps={{ ...attributes, ...listeners }} />
        </div>
    )
}

function LayerItem({
    layer,
    isSelected,
    isEditing,
    editingName,
    onSelect,
    onToggleVisibility,
    onToggleLock,
    onDelete,
    onStartRename,
    onSaveRename,
    onCancelRename,
    onEditingNameChange,
    onToggleCollapse,
    depth,
    dragHandleProps,
    t
}: {
    layer: any
    isSelected: boolean
    isEditing: boolean
    editingName: string
    onSelect: (multi: boolean) => void
    onToggleVisibility: () => void
    onToggleLock: () => void
    onDelete: () => void
    onStartRename: () => void
    onSaveRename: () => void
    onCancelRename: () => void
    onEditingNameChange: (name: string) => void
    onToggleCollapse: () => void
    depth: number
    dragHandleProps?: any
    t: any
}) {
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            inputRef.current.select()
        }
    }, [isEditing])

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            onSaveRename()
        } else if (e.key === 'Escape') {
            onCancelRename()
        }
    }

    // Get layer type icon
    const getLayerTypeIcon = () => {
        switch (layer.type) {
            case 'group': return '📁'
            case 'image': return '🖼️'
            case 'video': return '🎬'
            case 'text': return 'T'
            case 'gen_frame':
            case 'video_gen_frame': return '✨'
            case 'rect': return '⬜'
            case 'circle': return '⚫'
            case 'triangle': return '▲'
            case 'star': return '⭐'
            default: return '📄'
        }
    }

    const hasEffects = layer.effects && layer.effects.some((e: any) => e.isEnabled)

    return (
        <div
            className={`w-full flex items-center gap-2 p-1.5 rounded-lg transition-colors group
                ${isSelected
                    ? 'bg-blue-50 border border-blue-200'
                    : 'hover:bg-gray-50 border border-transparent'
                }`}
            onClick={(e) => onSelect(e.shiftKey || e.metaKey || e.ctrlKey)}
            onDoubleClick={(e) => {
                e.preventDefault()
                onStartRename()
            }}
        >
            {/* Collapse Toggle for Groups */}
            {layer.type === 'group' && (
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onToggleCollapse()
                    }}
                    className="p-0.5 hover:bg-gray-200 rounded"
                >
                    {layer.collapsed ? (
                        <FolderPlus className="w-3 h-3 text-gray-500" />
                    ) : (
                        <FolderMinus className="w-3 h-3 text-gray-500" />
                    )}
                </button>
            )}

            {/* Drag Handle (hide if group to simplify for now?) */}
            <div
                {...dragHandleProps}
                className="opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing flex-shrink-0"
            >
                <GripVertical className="w-3 h-3 text-gray-400" />
            </div>

            {/* Thumbnail - Larger 60x60 */}
            {/* Thumbnail - Larger 60x60 */}
            <button
                onClick={(e) => onSelect(e.shiftKey || e.metaKey || e.ctrlKey)}
                className="w-[60px] h-[60px] rounded bg-gray-100 flex-shrink-0 overflow-hidden border border-gray-200 relative group/thumb"
            >
                {layer.type === 'image' && layer.src ? (
                    <img
                        src={layer.src}
                        alt={layer.name || 'Layer'}
                        className="w-full h-full object-cover"
                        style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}
                    />
                ) : layer.type === 'video' && layer.src ? (
                    <video
                        src={layer.src}
                        className="w-full h-full object-cover"
                        style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}
                    />
                ) : layer.type === 'gen_frame' || layer.type === 'video_gen_frame' ? (
                    <div className="w-full h-full flex items-center justify-center bg-blue-50 border border-blue-200">
                        <svg className="w-7 h-7 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs bg-gray-50">
                        {layer.type === 'rect' && (
                            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}>
                                <rect x="4" y="4" width="16" height="16" />
                            </svg>
                        )}
                        {layer.type === 'circle' && (
                            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}>
                                <circle cx="12" cy="12" r="8" />
                            </svg>
                        )}
                        {layer.type === 'text' && (
                            <span className="font-bold text-lg" style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}>T</span>
                        )}
                        {layer.type === 'triangle' && (
                            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}>
                                <path d="M12 4 L20 20 L4 20 Z" />
                            </svg>
                        )}
                        {layer.type === 'star' && (
                            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: layer.opacity !== undefined ? layer.opacity : 1 }}>
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                        )}
                    </div>
                )}
                {/* Layer Type Icon Badge */}
                <div className="absolute bottom-0.5 right-0.5 bg-white/90 backdrop-blur-sm rounded px-1 text-[10px] leading-tight">
                    {getLayerTypeIcon()}
                </div>
            </button>

            {/* Name or Edit Input */}
            <div className="flex-1 min-w-0">
                {isEditing ? (
                    <input
                        ref={inputRef}
                        type="text"
                        value={editingName}
                        onChange={(e) => onEditingNameChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={onSaveRename}
                        className="w-full text-xs text-gray-700 bg-white border border-blue-500 rounded px-1 py-0.5 outline-none"
                    />
                ) : (
                    <button
                        onClick={(e) => onSelect(e.shiftKey || e.metaKey || e.ctrlKey)}
                        onDoubleClick={onStartRename}
                        className="w-full text-left"
                    >
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-700 truncate block font-medium">
                                {layer.name || `${layer.type} ${layer.id.slice(0, 6)}`}
                            </span>
                            {/* Effects Indicator */}
                            {hasEffects && (
                                <span className="text-[10px] font-bold text-gray-500 border border-gray-300 rounded px-0.5 bg-gray-100/50" title={t('layerPanel.effectsApplied')}>fx</span>
                            )}
                        </div>
                        {/* Opacity indicator */}
                        {layer.opacity !== undefined && layer.opacity < 1 && (
                            <span className="text-[10px] text-gray-400">
                                {Math.round(layer.opacity * 100)}%
                            </span>
                        )}
                    </button>
                )}
            </div>

            {/* Action Buttons */}
            {!isEditing && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    {/* Lock/Unlock */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onToggleLock()
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-all"
                        title={layer.locked ? t('layerPanel.unlock') : t('layerPanel.lock')}
                    >
                        {layer.locked ? (
                            <Lock className="w-3 h-3 text-gray-600" />
                        ) : (
                            <Unlock className="w-3 h-3 text-gray-400" />
                        )}
                    </button>

                    {/* Rename */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onStartRename()
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-all"
                        title={t('layerPanel.rename')}
                    >
                        <Pencil className="w-3 h-3 text-gray-600" />
                    </button>

                    {/* Visibility */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onToggleVisibility()
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-all"
                        title={layer.visible ? t('layerPanel.hide') : t('layerPanel.show')}
                    >
                        {layer.visible ? (
                            <Eye className="w-3.5 h-3.5 text-gray-600" />
                        ) : (
                            <EyeOff className="w-3.5 h-3.5 text-gray-400" />
                        )}
                    </button>

                    {/* Delete */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            if (confirm(t('layerPanel.confirmDeleteLayer'))) {
                                onDelete()
                            }
                        }}
                        className="p-1 hover:bg-red-100 rounded transition-all"
                        title={t('common.delete')}
                    >
                        <Trash2 className="w-3 h-3 text-red-600" />
                    </button>
                </div>
            )}
        </div>
    )
}
