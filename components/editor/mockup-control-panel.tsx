"use client"

import React, { useState, useEffect } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { 
    X, 
    Sparkles, 
    Layers, 
    Maximize2, 
    RotateCw, 
    Sliders,
    Check,
    Loader2,
    ChevronDown,
    Info
} from 'lucide-react'
import { Tooltip } from '@/components/ui/tooltip'

interface MockupControlPanelProps {
    isOpen: boolean
    onClose: () => void
}

export function MockupControlPanel({ isOpen, onClose }: MockupControlPanelProps) {
    const { 
        mockupTargetId, 
        mockupState, 
        setMockupState,
        setMockupTargetId,
        layers,
        updateLayer
    } = useCanvasStore()
    
    const [selectedMaterial, setSelectedMaterial] = useState<string>('auto')
    const [selectedQuality, setSelectedQuality] = useState<'draft' | 'standard' | 'high' | '4k'>('standard')
    const [autoDetect, setAutoDetect] = useState(true)
    const [customPrompt, setCustomPrompt] = useState('')
    const [isProcessing, setIsProcessing] = useState(false)
    
    const targetLayer = layers.find(l => l.id === mockupTargetId)
    
    // 材质预设
    const materials = [
        { id: 'auto', name: '自动检测', icon: '🤖' },
        { id: 'paper', name: '纸张', icon: '📄' },
        { id: 'ceramic', name: '陶瓷', icon: '🏺' },
        { id: 'glass', name: '玻璃', icon: '🥃' },
        { id: 'plastic', name: '塑料', icon: '🧴' },
        { id: 'metal', name: '金属', icon: '⚙️' },
        { id: 'fabric', name: '织物', icon: '👕' },
        { id: 'wood', name: '木材', icon: '🪵' },
        { id: 'leather', name: '皮革', icon: '👜' }
    ]
    
    // 质量预设
    const qualities = [
        { id: 'draft', name: '草稿', desc: '512px, 快速预览' },
        { id: 'standard', name: '标准', desc: '1024px, 平衡质量' },
        { id: 'high', name: '高清', desc: '2048px, 高质量' },
        { id: '4k', name: '4K', desc: '3840px, 专业级' }
    ]
    
    const handleStartMockup = () => {
        if (!mockupTargetId) return
        
        // 进入 Mockup 模式
        setMockupState('mockup_mode')
    }
    
    const handleExitMockup = () => {
        setMockupState('idle')
        setMockupTargetId(null)
        onClose()
    }
    
    const handleApplySettings = async () => {
        if (!mockupTargetId) return
        
        setIsProcessing(true)
        
        try {
            // 这里可以应用设置到图层
            await updateLayer(mockupTargetId, {
                // 存储 Mockup 配置
                genPrompt: customPrompt || `Material: ${selectedMaterial}, Quality: ${selectedQuality}`
            })
            
            // 可以触发重新渲染
            console.log('Mockup settings applied:', {
                material: selectedMaterial,
                quality: selectedQuality,
                autoDetect,
                customPrompt
            })
        } catch (error) {
            console.error('Failed to apply settings:', error)
        } finally {
            setIsProcessing(false)
        }
    }
    
    if (!isOpen || !mockupTargetId) return null
    
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Mockup 智能贴图"
        >
            <div className="flex flex-col gap-6 max-h-[70vh] overflow-y-auto">
                {/* 目标图层信息 */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                    <div className="flex items-start gap-3">
                        <div className="w-12 h-12 bg-white rounded-lg shadow-sm flex items-center justify-center">
                            <Layers className="w-6 h-6 text-blue-600" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1">目标图层</h3>
                            <p className="text-sm text-gray-600">
                                {targetLayer?.width && targetLayer?.height 
                                    ? `${Math.round(targetLayer.width)} × ${Math.round(targetLayer.height)} px`
                                    : '未知尺寸'
                                }
                            </p>
                        </div>
                        <Tooltip content="查看图层详情" side="left">
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-gray-400 hover:text-gray-600"
                            >
                                <Info className="w-4 h-4" />
                            </Button>
                        </Tooltip>
                    </div>
                </div>
                
                {/* 智能检测开关 */}
                <div className="space-y-3">
                    <label className="flex items-center justify-between cursor-pointer group">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-pink-100 rounded-lg flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                                <div className="font-medium text-gray-900">AI 智能检测</div>
                                <div className="text-xs text-gray-500">自动识别表面、材质和光照</div>
                            </div>
                        </div>
                        <div 
                            className={`relative w-12 h-6 rounded-full transition-colors ${
                                autoDetect ? 'bg-blue-600' : 'bg-gray-300'
                            }`}
                            onClick={() => setAutoDetect(!autoDetect)}
                        >
                            <div 
                                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                                    autoDetect ? 'translate-x-6' : 'translate-x-0'
                                }`}
                            />
                        </div>
                    </label>
                </div>
                
                {/* 材质选择 */}
                <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Sliders className="w-4 h-4" />
                        材质类型
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {materials.map((material) => (
                            <button
                                key={material.id}
                                onClick={() => setSelectedMaterial(material.id)}
                                disabled={autoDetect && material.id !== 'auto'}
                                className={`relative flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                                    selectedMaterial === material.id
                                        ? 'border-blue-500 bg-blue-50 shadow-sm'
                                        : 'border-gray-200 bg-white hover:border-gray-300'
                                } ${
                                    autoDetect && material.id !== 'auto' 
                                        ? 'opacity-50 cursor-not-allowed' 
                                        : 'cursor-pointer'
                                }`}
                            >
                                <span className="text-2xl">{material.icon}</span>
                                <span className="text-xs font-medium text-gray-700">{material.name}</span>
                                {selectedMaterial === material.id && (
                                    <div className="absolute top-1 right-1 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                        <Check className="w-3 h-3 text-white" />
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* 质量选择 */}
                <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Maximize2 className="w-4 h-4" />
                        输出质量
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        {qualities.map((quality) => (
                            <button
                                key={quality.id}
                                onClick={() => setSelectedQuality(quality.id as any)}
                                className={`relative flex flex-col items-start gap-1 p-3 rounded-xl border-2 transition-all ${
                                    selectedQuality === quality.id
                                        ? 'border-blue-500 bg-blue-50 shadow-sm'
                                        : 'border-gray-200 bg-white hover:border-gray-300'
                                }`}
                            >
                                <span className="text-sm font-semibold text-gray-900">{quality.name}</span>
                                <span className="text-xs text-gray-500">{quality.desc}</span>
                                {selectedQuality === quality.id && (
                                    <div className="absolute top-2 right-2 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                        <Check className="w-3 h-3 text-white" />
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* 自定义提示词 */}
                <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700">
                        自定义提示词（可选）
                    </label>
                    <textarea
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="例如：增强光泽效果，添加环境反射..."
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm"
                        rows={3}
                    />
                </div>
                
                {/* 操作按钮 */}
                <div className="flex gap-3 pt-2 border-t border-gray-100">
                    <Button
                        variant="ghost"
                        onClick={handleExitMockup}
                        className="flex-1 text-gray-600 hover:text-gray-900"
                    >
                        取消
                    </Button>
                    {mockupState === 'idle' ? (
                        <Button
                            onClick={handleStartMockup}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/30"
                        >
                            <Sparkles className="w-4 h-4 mr-2" />
                            开始贴图
                        </Button>
                    ) : (
                        <Button
                            onClick={handleApplySettings}
                            disabled={isProcessing}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/30"
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    应用中...
                                </>
                            ) : (
                                <>
                                    <Check className="w-4 h-4 mr-2" />
                                    应用设置
                                </>
                            )}
                        </Button>
                    )}
                </div>
                
                {/* 提示信息 */}
                {mockupState === 'mockup_mode' && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <Info className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                            <div className="text-sm text-yellow-800">
                                <p className="font-medium mb-1">拖拽模式已激活</p>
                                <p className="text-yellow-700">
                                    将设计图片拖放到高亮区域，AI 将自动进行智能贴图和渲染
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    )
}

