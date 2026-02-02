import React from 'react'
import { useCanvasStore, LayerEffect } from '@/lib/store/canvas-store'
import { X, Plus, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'

export function EffectsPanel({ onClose }: { onClose: () => void }) {
    const { layers, selectedIds, updateLayer } = useCanvasStore()

    const selectedLayer = layers.find(l => selectedIds.includes(l.id))

    if (!selectedLayer) return null

    const effects = selectedLayer.effects || []

    const addEffect = (type: 'dropShadow' | 'stroke' | 'outerGlow' | 'innerShadow' | 'innerGlow' | 'bevel') => {
        const newEffect: LayerEffect = {
            id: uuidv4(),
            type,
            isEnabled: true,
            params: type === 'dropShadow' || type === 'innerShadow' ? {
                color: '#000000',
                blur: 10,
                offsetX: 5,
                offsetY: 5,
                opacity: 0.5
            } : type === 'outerGlow' || type === 'innerGlow' ? {
                color: type === 'outerGlow' ? '#ffcc00' : '#ffffff',
                blur: 15,
                opacity: 0.8,
                offsetX: 0,
                offsetY: 0
            } : type === 'bevel' ? {
                highlightColor: '#ffffff',
                shadowColor: '#000000',
                blur: 5,
                size: 5,
                opacity: 1
            } : {
                color: '#000000',
                size: 2
            }
        }
        updateLayer(selectedLayer.id, { effects: [...effects, newEffect] })
    }

    const updateEffect = (effectId: string, updates: Partial<LayerEffect>) => {
        const newEffects = effects.map(e => e.id === effectId ? { ...e, ...updates } : e)
        updateLayer(selectedLayer.id, { effects: newEffects })
    }

    const updateEffectParams = (effectId: string, params: any) => {
        const newEffects = effects.map(e => e.id === effectId ? { ...e, params: { ...e.params, ...params } } : e)
        updateLayer(selectedLayer.id, { effects: newEffects })
    }

    const removeEffect = (effectId: string) => {
        const newEffects = effects.filter(e => e.id !== effectId)
        updateLayer(selectedLayer.id, { effects: newEffects })
    }

    return (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 p-4 z-50">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-800">图层效果</h3>
                <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
                    <X className="w-4 h-4 text-gray-500" />
                </button>
            </div>

            <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {effects.map(effect => (
                    <div key={effect.id} className="border border-gray-100 rounded p-3 bg-gray-50">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={effect.isEnabled}
                                    onChange={(e) => updateEffect(effect.id, { isEnabled: e.target.checked })}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm font-medium text-gray-700">
                                    {effect.type === 'dropShadow' ? '投影' :
                                        effect.type === 'innerShadow' ? '内阴影' :
                                            effect.type === 'outerGlow' ? '外发光' :
                                                effect.type === 'innerGlow' ? '内发光' :
                                                    effect.type === 'bevel' ? '斜面浮雕' : '描边'}
                                </span>
                            </div>
                            <button onClick={() => removeEffect(effect.id)} className="text-gray-400 hover:text-red-500">
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {effect.isEnabled && (
                            <div className="space-y-2 pl-6">
                                {/* Standard Color Picker (Not for Bevel) */}
                                {effect.type !== 'bevel' && (
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs text-gray-500">颜色</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={effect.params.color}
                                                onChange={(e) => updateEffectParams(effect.id, { color: e.target.value })}
                                                className="w-6 h-6 p-0 border-0 rounded cursor-pointer"
                                            />
                                            <input
                                                type="text"
                                                value={effect.params.color}
                                                onChange={(e) => updateEffectParams(effect.id, { color: e.target.value })}
                                                className="w-16 text-xs border border-gray-200 rounded px-1"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Bevel Specific Colors */}
                                {effect.type === 'bevel' && (
                                    <>
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs text-gray-500">高光</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="color"
                                                    value={effect.params.highlightColor || '#ffffff'}
                                                    onChange={(e) => updateEffectParams(effect.id, { highlightColor: e.target.value })}
                                                    className="w-6 h-6 p-0 border-0 rounded cursor-pointer"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs text-gray-500">阴影</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="color"
                                                    value={effect.params.shadowColor || '#000000'}
                                                    onChange={(e) => updateEffectParams(effect.id, { shadowColor: e.target.value })}
                                                    className="w-6 h-6 p-0 border-0 rounded cursor-pointer"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}

                                {(effect.type === 'dropShadow' || effect.type === 'outerGlow' || effect.type === 'innerShadow' || effect.type === 'innerGlow' || effect.type === 'bevel') && (
                                    <>
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="text-xs text-gray-500 w-12">不透明</label>
                                            <input
                                                type="range" min="0" max="1" step="0.01"
                                                value={effect.params.opacity ?? 1}
                                                onChange={(e) => updateEffectParams(effect.id, { opacity: parseFloat(e.target.value) })}
                                                className="flex-1 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                            />
                                            <span className="text-xs w-8 text-right">{Math.round((effect.params.opacity ?? 1) * 100)}%</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="text-xs text-gray-500 w-12">
                                                {effect.type === 'bevel' ? '柔化' : '模糊'}
                                            </label>
                                            <input
                                                type="range" min="0" max="100"
                                                value={effect.params.blur ?? 0}
                                                onChange={(e) => updateEffectParams(effect.id, { blur: parseInt(e.target.value) })}
                                                className="flex-1 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                            />
                                            <span className="text-xs w-8 text-right">{effect.params.blur}</span>
                                        </div>
                                        {/* Drop Shadow & Inner Shadow have offset */}
                                        {(effect.type === 'dropShadow' || effect.type === 'innerShadow') && (
                                            <div className="flex items-center justify-between gap-2">
                                                <label className="text-xs text-gray-500 w-12">X 偏移</label>
                                                <input
                                                    type="number"
                                                    value={effect.params.offsetX ?? 0}
                                                    onChange={(e) => updateEffectParams(effect.id, { offsetX: parseInt(e.target.value) })}
                                                    className="w-12 text-xs border border-gray-200 rounded px-1"
                                                />
                                                <label className="text-xs text-gray-500 w-12">Y 偏移</label>
                                                <input
                                                    type="number"
                                                    value={effect.params.offsetY ?? 0}
                                                    onChange={(e) => updateEffectParams(effect.id, { offsetY: parseInt(e.target.value) })}
                                                    className="w-12 text-xs border border-gray-200 rounded px-1"
                                                />
                                            </div>
                                        )}
                                    </>
                                )}

                                {(effect.type === 'stroke' || effect.type === 'bevel') && (
                                    <div className="flex items-center justify-between gap-2">
                                        <label className="text-xs text-gray-500 w-12">
                                            {effect.type === 'bevel' ? '深度' : '大小'}
                                        </label>
                                        <input
                                            type="range" min="0" max="100"
                                            value={effect.params.size ?? (effect.type === 'bevel' ? 5 : 1)}
                                            onChange={(e) => updateEffectParams(effect.id, { size: parseInt(e.target.value) })}
                                            className="flex-1 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                        />
                                        <span className="text-xs w-8 text-right">{effect.params.size}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                <button
                    onClick={() => addEffect('dropShadow')}
                    className="flex-1 min-w-[60px] flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-700 transition-colors whitespace-nowrap"
                    title="投影 (Drop Shadow)"
                >
                    <Plus className="w-3 h-3" /> 投影
                </button>
                <button
                    onClick={() => addEffect('innerShadow')}
                    className="flex-1 min-w-[60px] flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-700 transition-colors whitespace-nowrap"
                    title="内阴影 (Inner Shadow)"
                >
                    <Plus className="w-3 h-3" /> 内阴影
                </button>
                <button
                    onClick={() => addEffect('outerGlow')}
                    className="flex-1 min-w-[60px] flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-700 transition-colors whitespace-nowrap"
                    title="外发光 (Outer Glow)"
                >
                    <Plus className="w-3 h-3" /> 外发光
                </button>
                <button
                    onClick={() => addEffect('innerGlow')}
                    className="flex-1 min-w-[60px] flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-700 transition-colors whitespace-nowrap"
                    title="内发光 (Inner Glow)"
                >
                    <Plus className="w-3 h-3" /> 内发光
                </button>
                <button
                    onClick={() => addEffect('bevel')}
                    className="flex-1 min-w-[60px] flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-700 transition-colors whitespace-nowrap"
                    title="斜面浮雕 (Bevel)"
                >
                    <Plus className="w-3 h-3" /> 斜面
                </button>
                <button
                    onClick={() => addEffect('stroke')}
                    className="flex-1 min-w-[60px] flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-700 transition-colors whitespace-nowrap"
                    title="描边 (Stroke)"
                >
                    <Plus className="w-3 h-3" /> 描边
                </button>
            </div>
        </div>
    )
}
