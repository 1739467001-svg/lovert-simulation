"use client"

import * as React from "react"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Sparkles, Loader2, Upload, X, Image as ImageIcon } from "lucide-react"

interface AIEditDialogProps {
    isOpen: boolean
    onClose: () => void
    selectedIds: string[]
}

export function AIEditDialog({ isOpen, onClose, selectedIds }: AIEditDialogProps) {
    const [prompt, setPrompt] = React.useState("")
    const [isSubmitting, setIsSubmitting] = React.useState(false)
    const [additionalImages, setAdditionalImages] = React.useState<string[]>([])
    const fileInputRef = React.useRef<HTMLInputElement>(null)
    const textareaRef = React.useRef<HTMLTextAreaElement>(null)
    const editImage = useCanvasStore(state => state.editImage)
    const layers = useCanvasStore(state => state.layers)

    // 获取已选中图层的图片
    const selectedImages = React.useMemo(() => {
        return layers
            .filter(l => selectedIds.includes(l.id) && l.type === 'image' && l.src)
            .map(l => l.src!)
    }, [layers, selectedIds])

    // 所有图片（选中的 + 额外上传的）
    const allImages = React.useMemo(() => {
        return [...selectedImages, ...additionalImages]
    }, [selectedImages, additionalImages])

    // 处理文件上传
    const handleFileUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return
        
        // 限制最多 3 张图片
        const remainingSlots = 3 - allImages.length
        if (remainingSlots <= 0) {
            alert('最多支持 3 张图片')
            return
        }

        const filesToProcess = Array.from(files).slice(0, remainingSlots)
        
        for (const file of filesToProcess) {
            if (!file.type.startsWith('image/')) continue

            // 转换为 base64
            const reader = new FileReader()
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string
                setAdditionalImages(prev => [...prev, dataUrl])
            }
            reader.readAsDataURL(file)
        }
    }

    // 处理粘贴
    const handlePaste = React.useCallback((e: ClipboardEvent) => {
        const items = e.clipboardData?.items
        if (!items) return

        for (const item of Array.from(items)) {
            if (item.type.startsWith('image/')) {
                e.preventDefault()
                const file = item.getAsFile()
                if (file) {
                    handleFileUpload(new DataTransfer().files)
                    const reader = new FileReader()
                    reader.onload = (event) => {
                        const dataUrl = event.target?.result as string
                        setAdditionalImages(prev => {
                            if (prev.length + selectedImages.length >= 3) {
                                alert('最多支持 3 张图片')
                                return prev
                            }
                            return [...prev, dataUrl]
                        })
                    }
                    reader.readAsDataURL(file)
                }
            }
        }
    }, [selectedImages.length])

    // 监听粘贴事件
    React.useEffect(() => {
        if (isOpen) {
            document.addEventListener('paste', handlePaste)
            return () => document.removeEventListener('paste', handlePaste)
        }
    }, [isOpen, handlePaste])

    // 移除额外图片
    const removeAdditionalImage = (index: number) => {
        setAdditionalImages(prev => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!prompt || allImages.length === 0) return

        setIsSubmitting(true)
        try {
            // 如果有额外上传的图片，需要先上传到服务器
            const uploadedUrls: string[] = []
            
            for (const img of additionalImages) {
                if (img.startsWith('data:')) {
                    // 上传 base64 图片
                    const response = await fetch('/api/upload', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ image: img })
                    })
                    const data = await response.json()
                    if (data.url) {
                        uploadedUrls.push(data.url)
                    }
                } else {
                    uploadedUrls.push(img)
                }
            }

            // 合并所有图片 URL
            const allImageUrls = [...selectedImages, ...uploadedUrls]

            // 调用编辑 API
            await editImage(selectedIds, prompt)
            
            onClose()
            setPrompt("")
            setAdditionalImages([])
        } catch (error) {
            console.error("AI Edit failed:", error)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        onClose()
        setPrompt("")
        setAdditionalImages([])
    }

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title="AI 图像编辑" variant="light" className="max-w-[520px]">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="text-xs font-medium text-gray-400 mb-2 block px-1">
                        编辑指令 (支持融合 1-3 张图片)
                    </label>
                    <div className="relative">
                        <textarea
                            ref={textareaRef}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="描述你想要进行的修改，例如：'把背景换成夕阳' 或 '融合这两张图片的风格'...&#10;&#10;💡 提示：可以直接粘贴图片 (Ctrl/Cmd + V)"
                            className="w-full h-32 rounded-xl bg-gray-50 border-none p-4 text-gray-700 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all resize-none text-sm leading-relaxed"
                            autoFocus
                        />
                        <div className="absolute bottom-3 right-3">
                            <button
                                type="submit"
                                disabled={!prompt || isSubmitting || allImages.length === 0}
                                className="flex items-center gap-1.5 bg-zinc-500 hover:bg-zinc-600 text-white text-xs font-medium py-1.5 px-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                    <>
                                        <span>Run</span>
                                        <div className="w-px h-2.5 bg-white/30" />
                                        <span className="opacity-90">10</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* 图片预览区域 */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                        <span className="text-[10px] text-gray-400 font-medium">
                            已选择 {allImages.length} 张图片 {allImages.length < 3 && `(最多 3 张)`}
                        </span>
                        {allImages.length < 3 && (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600 font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                            >
                                <Upload className="w-3 h-3" />
                                上传图片
                            </button>
                        )}
                    </div>

                    {/* 图片网格 */}
                    <div className="grid grid-cols-3 gap-2">
                        {/* 已选中的图层 */}
                        {selectedImages.map((src, index) => (
                            <div key={`selected-${index}`} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-blue-200">
                                <img src={src} alt={`选中图片 ${index + 1}`} className="w-full h-full object-cover" />
                                <div className="absolute top-1 left-1 bg-blue-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                    {index + 1}
                                </div>
                            </div>
                        ))}

                        {/* 额外上传的图片 */}
                        {additionalImages.map((src, index) => (
                            <div key={`additional-${index}`} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-green-200">
                                <img src={src} alt={`上传图片 ${index + 1}`} className="w-full h-full object-cover" />
                                <div className="absolute top-1 left-1 bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                    {selectedImages.length + index + 1}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeAdditionalImage(index)}
                                    className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 transition-colors"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}

                        {/* 上传占位符 */}
                        {allImages.length < 3 && (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="aspect-square rounded-lg border-2 border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50 transition-colors flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-blue-500"
                            >
                                <Upload className="w-5 h-5" />
                                <span className="text-[9px] font-medium">上传</span>
                            </button>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between px-1 pt-2">
                    <span className="text-[10px] text-gray-400 font-medium">
                        💡 支持粘贴图片或拖拽上传
                    </span>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-xs text-gray-400 hover:text-gray-600 font-medium px-2 py-1 rounded hover:bg-gray-50 transition-colors"
                    >
                        取消
                    </button>
                </div>
            </form>

            {/* 隐藏的文件输入 */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
            />
        </Modal>
    )
}
