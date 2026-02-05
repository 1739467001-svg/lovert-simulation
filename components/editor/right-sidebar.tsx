"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { ArrowUp, Clock, Plus, Share2, Paperclip, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Send, Sparkles, FileText, X, Image as ImageIcon, ArrowRightToLine, Loader2, Trash2, Check, ChevronDown, MapPin, Zap, Globe, Box, Lightbulb } from 'lucide-react';
import { Button } from "@/components/ui/button"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useAgentStore } from "@/lib/store/agent-store"
import { useI18n } from "@/lib/i18n"
import { ModelPreferencePanel } from "@/components/agent/model-preference-panel"
import { ModelType } from "@/lib/models/types"
import { MessageBubble, StreamStep } from "@/components/agent/message-bubble"
import { AgentDropdown } from "@/components/agent/agent-dropdown"
import { ModeToggles } from "@/components/agent/mode-toggles"
import { SuggestedCards } from "@/components/agent/suggested-cards"
import { HistoryPanel } from "@/components/agent/history-panel"
import { FilesPanel } from "@/components/agent/files-panel"
import { Tooltip } from "@/components/ui/tooltip"
import { useSearchParams } from "next/navigation"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuPortal,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface RightSidebarProps {
    projectId: string
}

interface UploadedImage {
    id: string
    file: File
    preview: string
    base64?: string
}

interface ChatMessage {
    role: 'user' | 'agent'
    content?: string
    type?: 'text' | 'reasoning' | 'gallery' | 'image' | 'stream'
    isThinking?: boolean
    images?: string[]
    timestamp?: string
    streamSteps?: StreamStep[]
    id?: string
}

export function RightSidebar({ projectId }: RightSidebarProps) {
    const { t, locale } = useI18n()
    const [prompt, setPrompt] = useState("")
    const [isProcessing, setIsProcessing] = useState(false)
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
    const [isLoadingWelcome, setIsLoadingWelcome] = useState(true)
    const [currentStreamIndex, setCurrentStreamIndex] = useState<number | null>(null)
    const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const [selectedSkill, setSelectedSkill] = useState<{ icon: string; title: string } | null>(null)
    const abortControllerRef = useRef<AbortController | null>(null)
    const generatingLayerIdsRef = useRef<string[]>([])
    // 🔥 Track multi-image generation layout: accumulated X offset for horizontal arrangement
    const multiImageLayoutRef = useRef<{ count: number; nextX: number; startY: number }>({ count: 0, nextX: 0, startY: 0 })

    const [previewImage, setPreviewImage] = useState<string | null>(null);

    const { addLayer, updateLayer, layers, selectedIds, markers, updateMarker, removeMarker, requestSnapshot, canvasSnapshot } = useCanvasStore()
    const {
        selectedAgent,
        toggleHistory,
        toggleFiles,
        expandSidebar,
        setSidebarExpanded,
        setSelectedModel,
        toggleThinkingMode,
        toggleFastMode,
        toggleNetworkMode,
        toggleModelPreference,
        showModelPreference,
        fastMode,
        networkMode,
        thinkingMode
    } = useAgentStore()
    const hasInitialized = useRef(false)
    const scrollRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const searchParams = useSearchParams()
    const hasFilledPrompt = useRef(false)
    const pendingAutoSendRef = useRef<string | null>(null) // 🔥 Store prompt to auto-send after init

    // Auto-fill and mark for auto-send prompt from URL parameter (from homepage)
    useEffect(() => {
        if (hasFilledPrompt.current) return

        const urlPrompt = searchParams.get('prompt')
        const urlModel = searchParams.get('model')

        if (urlPrompt || urlModel) {
            if (urlPrompt) {
                const decodedPrompt = decodeURIComponent(urlPrompt)
                setPrompt(decodedPrompt)
                pendingAutoSendRef.current = decodedPrompt // Mark for auto-send
            }

            if (urlModel) {
                // Set the selected model from URL
                setSelectedModel(urlModel)
                console.log('[RightSidebar] Auto-selecting model from homepage:', urlModel)
            }

            hasFilledPrompt.current = true
            // Auto-expand sidebar to show the prompt
            setSidebarExpanded(true)

            // Remove params from URL to prevent re-filling on refresh
            if (typeof window !== 'undefined') {
                const url = new URL(window.location.href)
                url.searchParams.delete('prompt')
                url.searchParams.delete('model')
                window.history.replaceState({}, '', url.toString())
            }
        }
    }, [searchParams, setSidebarExpanded, setSelectedModel])



    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [chatHistory])

    // 🔥 Auto-analyze markers when added
    useEffect(() => {
        markers.forEach(async (marker) => {
            // 只分析没有描述且没有在分析中的标记
            if (!marker.description && !marker.isAnalyzing && marker.previewUrl) {
                // 标记为分析中
                updateMarker(marker.id, { isAnalyzing: true })

                try {
                    const response = await fetch('/api/chat/analyze-marker', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            imageUrl: marker.previewUrl,
                            relX: marker.relX,
                            relY: marker.relY
                        })
                    })

                    const data = await response.json()

                    if (data.success && data.description) {
                        updateMarker(marker.id, {
                            description: data.description,
                            isAnalyzing: false
                        })
                        console.log(`[Marker ${marker.number}] 分析结果:`, data.description)
                    } else {
                        updateMarker(marker.id, {
                            description: '标记区域',
                            isAnalyzing: false
                        })
                    }
                } catch (error) {
                    console.error('[Marker] 分析失败:', error)
                    updateMarker(marker.id, {
                        description: '标记区域',
                        isAnalyzing: false
                    })
                }
            }
        })
    }, [markers, updateMarker])

    // Load chat history from DB
    useEffect(() => {
        if (!projectId) return

        // 1. 获取或生成 sessionId (本地 + sessionStorage 双保险)
        // 优先从 localStorage 读取持久化 session
        const storageKey = `lovart_session_${projectId}`
        let storedSessionId = localStorage.getItem(storageKey)

        // 如果没有，生成新的并保存
        if (!storedSessionId) {
            storedSessionId = crypto.randomUUID()
            localStorage.setItem(storageKey, storedSessionId)
        }

        // 更新 State
        setSessionId(storedSessionId)

        // 2. Clear current UI state
        setIsProcessing(false)
        setCurrentStreamIndex(null)
        setUploadedImages([])
        setPrompt("")
        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
            abortControllerRef.current = null
        }

        const loadHistory = async () => {
            try {
                // 🔥 Fetch history with sessionId filtering
                // If this is a new session (created above), history will be empty (correct behavior for isolation)
                const response = await fetch(`/api/chat/history?projectId=${projectId}&sessionId=${storedSessionId}`)
                if (response.ok) {
                    const messages = await response.json()
                    if (messages.length > 0) {
                        setChatHistory(messages.map((m: any) => ({
                            role: m.role,
                            content: m.content,
                            type: m.type,
                            images: m.metadata ? JSON.parse(m.metadata).images : undefined,
                            timestamp: m.createdAt
                        })))
                    } else {
                        // Load initial welcome
                        setChatHistory([{
                            role: 'agent',
                            content: t('sidebar.welcome'),
                            type: 'text'
                        }])
                    }
                }
            } catch (error) {
                console.error('Failed to load history:', error)
            } finally {
                setIsLoadingWelcome(false)
            }
        }
        loadHistory()
    }, [projectId])

    // 🔥 Session ID State
    const [sessionId, setSessionId] = useState<string>('')

    // Convert file to base64
    const fileToBase64 = async (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.onerror = reject
            reader.readAsDataURL(file)
        })
    }

    // Handle file selection
    const handleFileSelect = async (files: FileList | null) => {
        if (!files) return

        const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'))
        if (imageFiles.length === 0) return

        // Limit to 5 images
        const remainingSlots = 5 - uploadedImages.length
        if (remainingSlots <= 0) {
            console.log('[Upload] Maximum 5 images reached')
            return
        }

        const filesToAdd = imageFiles.slice(0, remainingSlots)

        for (const file of filesToAdd) {
            const id = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
            const preview = URL.createObjectURL(file)
            const base64 = await fileToBase64(file)

            console.log('[Upload] Adding image:', { id, fileName: file.name })
            setUploadedImages(prev => [...prev, { id, file, preview, base64 }])
        }

        // Reset file input so the same file can be selected again if needed
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    // Handle paste event
    const handlePaste = useCallback(async (e: React.ClipboardEvent) => {
        const items = e.clipboardData?.items
        if (!items) return

        for (const item of Array.from(items)) {
            if (item.type.startsWith('image/')) {
                e.preventDefault()
                const file = item.getAsFile()
                if (file) {
                    const id = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
                    const preview = URL.createObjectURL(file)
                    const base64 = await fileToBase64(file)
                    setUploadedImages(prev => [...prev.slice(0, 4), { id, file, preview, base64 }])
                }
            }
        }
    }, [])

    // Handle drag events
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }, [])

    const handleDrop = useCallback(async (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        await handleFileSelect(e.dataTransfer.files)
    }, [])

    // Remove uploaded image
    const removeImage = (id: string) => {
        setUploadedImages(prev => {
            const img = prev.find(i => i.id === id)
            if (img) URL.revokeObjectURL(img.preview)
            return prev.filter(i => i.id !== id)
        })
    }

    // Stop generation
    const handleStop = async () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
            abortControllerRef.current = null
        }
        setIsProcessing(false)
        setCurrentStreamIndex(null)

        // 🔥 调用后端 API 停止生成
        try {
            await fetch('/api/chat/stop', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ projectId })
            })
            console.log('[Chat] Backend stop API called')
        } catch (e) {
            console.warn('[Chat] Failed to call stop API:', e)
        }

        // Add stopped message
        setChatHistory(prev => {
            const updated = [...prev]
            const streamIdx = updated.length - 1
            if (streamIdx >= 0 && updated[streamIdx]?.role === 'agent' && updated[streamIdx]?.type === 'stream') {
                // 🔥 Also remove 'generating' steps when user stops
                const filteredSteps = (updated[streamIdx].streamSteps || []).filter(step => step.step !== 'generating')
                updated[streamIdx] = {
                    ...updated[streamIdx],
                    streamSteps: [
                        ...filteredSteps,
                        { step: 'error', content: '生成已停止' }
                    ]
                }
            }
            return updated
        })

        // 🔥 Reset genStatus for all generating layers on stop
        if (generatingLayerIdsRef.current.length > 0) {
            generatingLayerIdsRef.current.forEach(id => {
                updateLayer(id, { genStatus: 'idle' })
            })
            generatingLayerIdsRef.current = []
        }

        console.log('[Chat] Generation stopped by user')
    }

    // Streaming chat handler
    const handleSend = async (inputOverride?: string, imagesOverride?: UploadedImage[]) => {
        const text = inputOverride || prompt
        const currentImages = imagesOverride || uploadedImages
        if ((!text.trim() && currentImages.length === 0) || isProcessing) return

        console.log('[Chat] Starting send, images:', currentImages.length, 'isProcessing:', isProcessing)

        // Create user message (UI only)
        const userImages = currentImages.map(img => img.preview)
        const markerImages = markers.map(m => m.previewUrl).filter(Boolean) as string[]
        const initialDisplayImages = markerImages.length > 0 ? markerImages : userImages

        const userMsg: ChatMessage = {
            role: 'user',
            content: text || (uploadedImages.length > 0 ? t('message.analyzeImages') : ''),
            type: (uploadedImages.length > 0 || markers.length > 0) ? 'image' : 'text',
            images: initialDisplayImages.length > 0 ? initialDisplayImages : undefined
        }

        setChatHistory(prev => {
            // 🔥 Remove welcome message if it exists (so auto-sent prompt becomes the first message)
            const history = prev.filter(msg => msg.id !== 'welcome')
            return [...history, userMsg]
        })

        // Get base64 images for API
        const imageBase64s = currentImages.map(img => img.base64).filter(Boolean)
        const allBase64s = markerImages.length > 0 ? markerImages : imageBase64s;

        setPrompt("")
        setSelectedSkill(null)
        setUploadedImages([])
        setIsProcessing(true)

        // 🔥 Reset multi-image layout tracking for this generation batch
        multiImageLayoutRef.current = { count: 0, nextX: 0, startY: 0 }

        // 🔥 Track targeted generation layers
        const targetGenLayers = layers.filter(l =>
            selectedIds.includes(l.id) &&
            (l.type === 'gen_frame' || l.type === 'video_gen_frame')
        )
        if (targetGenLayers.length > 0) {
            const ids = targetGenLayers.map(l => l.id)
            generatingLayerIdsRef.current = ids
            ids.forEach(id => updateLayer(id, { genStatus: 'generating' }))
        }

        // Add a streaming message placeholder
        const streamMsg: ChatMessage = {
            role: 'agent',
            type: 'stream',
            streamSteps: []
        }

        setChatHistory(prev => [...prev, streamMsg])
        setCurrentStreamIndex(chatHistory.length + 1)

        // Create abort controller for this request
        abortControllerRef.current = new AbortController()

        try {
            const selectedModel = useAgentStore.getState().selectedModel;
            const hasMarkers = markers.length > 0;
            const isEditModel = selectedModel === ModelType.ALIBABA_QWEN_EDIT;
            const shouldUseEditAPI = hasMarkers || isEditModel;
            const endpoint = shouldUseEditAPI ? '/api/chat/edit-image' : '/api/chat/stream';

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    projectId,
                    modelId: selectedModel,
                    thinkingMode: useAgentStore.getState().thinkingMode,
                    networkMode: useAgentStore.getState().networkMode,
                    autoModelSelection: useAgentStore.getState().autoModelSelection,
                    images: allBase64s,
                    // 🔥 发送标记位置信息给 AI
                    markers: markers.length > 0 ? markers.map(m => ({
                        number: m.number,
                        relX: m.relX,
                        relY: m.relY,
                        layerId: m.layerId
                    })) : undefined,
                    sessionId: sessionId, // 🔥 Pass sessionId for context isolation
                    locale: locale // 🔥 Pass user's language preference for AI responses
                }),
                signal: abortControllerRef.current.signal
            })

            if (!response.ok) throw new Error('Stream failed')
            if (!response.body) throw new Error('No response body')

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''
            let streamComplete = false

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                buffer += decoder.decode(value, { stream: true })
                const lines = buffer.split('\n\n')
                buffer = lines.pop() || ''

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6))
                            if (data.type === 'step') {
                                setChatHistory(prev => {
                                    const updated = [...prev]
                                    const streamIdx = updated.length - 1
                                    if (streamIdx >= 0 && updated[streamIdx]?.type === 'stream') {
                                        let updatedSteps = (updated[streamIdx].streamSteps || []).map(step => ({
                                            ...step,
                                            isLoading: false
                                        }))

                                        // 🔥 When 'complete' or 'error' step is received, remove all 'generating' steps
                                        // This ensures the loading placeholder is replaced by the actual result or error
                                        if (data.step === 'complete' || data.step === 'error') {
                                            updatedSteps = updatedSteps.filter(step => step.step !== 'generating')
                                        }

                                        updated[streamIdx] = {
                                            ...updated[streamIdx],
                                            streamSteps: [...updatedSteps, data as StreamStep]
                                        }
                                    }
                                    return updated
                                })

                                if (data.step === 'complete') {
                                    // 🔥 Reset genStatus for targeted layers on completion
                                    if (generatingLayerIdsRef.current.length > 0) {
                                        generatingLayerIdsRef.current.forEach(id => updateLayer(id, { genStatus: 'idle' }))
                                        generatingLayerIdsRef.current = []
                                    }

                                    const { zoom, stagePos } = useCanvasStore.getState()
                                    if (data.videoUrl) {
                                        const video = document.createElement('video')
                                        video.onloadedmetadata = () => {
                                            const width = video.videoWidth
                                            const height = video.videoHeight
                                            const x = (window.innerWidth / 2 - stagePos.x) / zoom - width / 2
                                            const y = (window.innerHeight / 2 - stagePos.y) / zoom - height / 2
                                            addLayer({ type: 'video', name: `AI 视频 ${new Date().toLocaleTimeString()}`, x, y, width, height, src: data.videoUrl! })
                                        }
                                        video.onerror = () => {
                                            const width = 1280
                                            const height = 720
                                            const x = (window.innerWidth / 2 - stagePos.x) / zoom - width / 2
                                            const y = (window.innerHeight / 2 - stagePos.y) / zoom - height / 2
                                            addLayer({ type: 'video', name: `AI 视频 ${new Date().toLocaleTimeString()}`, x, y, width, height, src: data.videoUrl! })
                                        }
                                        video.src = data.videoUrl
                                    } else if (data.imageUrl) {
                                        const img = new Image()
                                        img.onload = () => {
                                            const { zoom, stagePos, layers: currentLayers } = useCanvasStore.getState()
                                            const width = img.naturalWidth
                                            const height = img.naturalHeight
                                            const SPACING = 40 // Gap between images

                                            let x: number, y: number

                                            if (multiImageLayoutRef.current.count === 0) {
                                                // First image: calculate base position and avoid existing layers
                                                const existingLayerBounds = currentLayers
                                                    .filter(l => l.type === 'image' || l.type === 'video')
                                                    .map(l => ({ right: (l.x || 0) + (l.width || 0), y: l.y || 0 }))

                                                if (existingLayerBounds.length > 0) {
                                                    // Place to the right of rightmost existing image
                                                    const maxRight = Math.max(...existingLayerBounds.map(b => b.right))
                                                    x = maxRight + SPACING
                                                    y = existingLayerBounds[0].y // Align with first existing image
                                                } else {
                                                    // No existing images, use left side of viewport
                                                    x = (100 - stagePos.x) / zoom
                                                    y = (window.innerHeight / 2 - stagePos.y) / zoom - height / 2
                                                }

                                                multiImageLayoutRef.current = {
                                                    count: 1,
                                                    nextX: x + width + SPACING,
                                                    startY: y
                                                }
                                            } else {
                                                // Subsequent images: place to the right of previous
                                                x = multiImageLayoutRef.current.nextX
                                                y = multiImageLayoutRef.current.startY

                                                multiImageLayoutRef.current = {
                                                    count: multiImageLayoutRef.current.count + 1,
                                                    nextX: x + width + SPACING,
                                                    startY: y
                                                }
                                            }

                                            addLayer({ type: 'image', name: `AI 生成 ${new Date().toLocaleTimeString()}`, x, y, width, height, src: data.imageUrl! })
                                        }
                                        img.onerror = () => {
                                            const { zoom, stagePos } = useCanvasStore.getState()
                                            const width = 512
                                            const height = 512
                                            const SPACING = 40

                                            let x: number, y: number
                                            if (multiImageLayoutRef.current.count === 0) {
                                                x = (100 - stagePos.x) / zoom
                                                y = (window.innerHeight / 2 - stagePos.y) / zoom - height / 2
                                                multiImageLayoutRef.current = { count: 1, nextX: x + width + SPACING, startY: y }
                                            } else {
                                                x = multiImageLayoutRef.current.nextX
                                                y = multiImageLayoutRef.current.startY
                                                multiImageLayoutRef.current.count++
                                                multiImageLayoutRef.current.nextX = x + width + SPACING
                                            }

                                            addLayer({ type: 'image', name: `AI 生成 ${new Date().toLocaleTimeString()}`, x, y, width, height, src: data.imageUrl! })
                                        }
                                        img.src = data.imageUrl
                                    }
                                }
                            } else if (data.type === 'error') {
                                setChatHistory(prev => {
                                    const updated = [...prev]
                                    const streamIdx = updated.length - 1
                                    if (streamIdx >= 0 && updated[streamIdx]?.type === 'stream') {
                                        // 🔥 Also remove 'generating' steps when an error occurs
                                        const filteredSteps = (updated[streamIdx].streamSteps || []).filter(step => step.step !== 'generating')
                                        updated[streamIdx] = {
                                            ...updated[streamIdx],
                                            streamSteps: [...filteredSteps, { step: 'error', content: data.message }]
                                        }
                                    }
                                    return updated
                                })
                            } else if (data.type === 'done') {
                                streamComplete = true
                                break
                            }
                        } catch (e) { }
                    }
                }
                if (streamComplete) break
            }
        } catch (error: any) {
            console.error("Agent Error:", error)
            if (error.name !== 'AbortError') {
                setChatHistory(prev => {
                    const updated = [...prev]
                    const streamIdx = updated.length - 1
                    if (streamIdx >= 0 && updated[streamIdx]?.type === 'stream') {
                        updated[streamIdx] = {
                            ...updated[streamIdx],
                            streamSteps: [...(updated[streamIdx].streamSteps || []), { step: 'error', content: '处理过程中出现错误，请重试。' }]
                        }
                    }
                    return updated
                })
            }
        } finally {
            setIsProcessing(false)
            setCurrentStreamIndex(null)
            abortControllerRef.current = null
            if (generatingLayerIdsRef.current.length > 0) {
                generatingLayerIdsRef.current.forEach(id => updateLayer(id, { genStatus: 'idle' }))
                generatingLayerIdsRef.current = []
            }
        }
    }

    const handleCardClick = (cardPrompt: string, cardTitle: string, cardIcon: string) => {
        setPrompt(cardPrompt)
        setSelectedSkill({ icon: cardIcon, title: cardTitle })
    }

    // 🔥 Auto-send pending prompt from homepage after loading completes
    useEffect(() => {
        if (!isLoadingWelcome && pendingAutoSendRef.current && !isProcessing) {
            const promptToSend = pendingAutoSendRef.current
            pendingAutoSendRef.current = null // Clear to prevent re-sending
            console.log('[RightSidebar] Auto-sending prompt from homepage:', promptToSend)
            // Small delay to ensure UI is ready
            setTimeout(() => {
                handleSend(promptToSend, [])
            }, 300)
        }
    }, [isLoadingWelcome])

    // 清空对话
    const handleClearChat = async () => {
        if (!projectId) return

        // 确认对话框
        if (!confirm(t('confirm.clearChat'))) {
            return
        }

        try {
            // 停止当前生成
            if (abortControllerRef.current) {
                abortControllerRef.current.abort()
                abortControllerRef.current = null
            }
            setIsProcessing(false)
            setCurrentStreamIndex(null)

            // 调用 API 清空数据库中的消息
            const response = await fetch(`/api/chat/history?projectId=${projectId}`, {
                method: 'DELETE'
            })

            if (!response.ok) {
                throw new Error('Failed to clear chat history')
            }

            // 重置本地状态
            setChatHistory([{
                role: 'agent',
                content: t('sidebar.welcome'),
                type: 'text'
            }])
            setPrompt("")
            setSelectedSkill(null)
            setUploadedImages([])

            console.log('[Chat] Chat history cleared successfully')
        } catch (error) {
            console.error('[Chat] Failed to clear chat history:', error)
            alert('清空对话失败，请重试')
        }
    }

    // 切换到选中的历史对话
    const handleSelectConversation = async (selectedProjectId: string) => {
        if (selectedProjectId === projectId) {
            // 如果选择的是当前对话，不需要切换
            return
        }

        // 导航到选中的对话
        window.location.href = `/canvas?projectId=${selectedProjectId}`
    }

    const hasContent = prompt.trim() || uploadedImages.length > 0

    // 检查是否有真实的聊天消息（排除欢迎消息）
    const hasRealMessages = chatHistory.length > 1 || (chatHistory.length === 1 && chatHistory[0].type === 'stream')

    // Consume Pending Attachments (Mockup Flow)
    // Placed after handleSend to ensure visibility (if needed) but mainly to keep logic organized
    const { pendingAttachments, clearPendingAttachments } = useAgentStore()
    useEffect(() => {
        if (pendingAttachments.length > 0) {
            const processAttachments = async () => {
                const newImages: UploadedImage[] = []
                let shouldAutoExecute = false
                let autoPrompt = ""

                for (const att of pendingAttachments) {
                    const url = att.url
                    if (att.autoExecute) {
                        shouldAutoExecute = true
                        if (att.prompt) autoPrompt = att.prompt
                    }

                    const id = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

                    // Convert URL to Base64
                    let base64 = ""
                    try {
                        const res = await fetch(att.url.startsWith('http') ? `/api/image-proxy?url=${encodeURIComponent(att.url)}` : att.url)
                        const blob = await res.blob()
                        base64 = await new Promise(r => {
                            const reader = new FileReader()
                            reader.onload = () => r(reader.result as string)
                            reader.readAsDataURL(blob)
                        }) as string
                    } catch (e) { console.error(e) }

                    newImages.push({
                        id,
                        file: new File([], "attachment.png"),
                        preview: att.url,
                        base64
                    })
                }

                // Clear store immediately
                clearPendingAttachments()
                setSidebarExpanded(true)

                // Decision: Auto Execute or Just Add
                if (shouldAutoExecute && newImages.length > 0) {
                    handleSend(autoPrompt || "请融合这张图片", newImages)
                } else {
                    // Update state for manual sending
                    setUploadedImages(prev => [...prev, ...newImages])
                }
            }
            processAttachments()
        }
    }, [pendingAttachments, clearPendingAttachments, setSidebarExpanded, handleSend])

    return (
        <>
            {/* Main Sidebar Panel */}
            <aside
                className={`fixed top-4 right-4 bottom-4 z-[60] bg-[#F9FAFB] border border-gray-100 rounded-2xl flex flex-col shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-all duration-300 ease-in-out ${expandSidebar ? 'translate-x-0 w-[400px]' : 'translate-x-[calc(100%+2rem)] w-[400px] opacity-0 pointer-events-none'
                    }`}
            >
                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-[#F9FAFB] relative">
                    {/* Left side - Empty or Logo placeholder */}
                    <div className="w-8"></div>

                    {/* Right side - Action buttons */}
                    <div className="flex items-center gap-2">
                        <Tooltip content={!hasRealMessages ? t('sidebar.noConversation') : t('sidebar.newChat')} side="bottom">
                            <button
                                className="h-8 w-8 rounded-full flex items-center justify-center text-[#8B8B8B] hover:text-[#1F2937] hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#8B8B8B] transition-colors"
                                onClick={() => setChatHistory([{ role: 'agent', content: t('sidebar.welcome'), type: 'text' }])}
                                disabled={!hasRealMessages}
                            >
                                <Plus className="w-5 h-5" strokeWidth={2} />
                            </button>
                        </Tooltip>
                        <Tooltip content={!hasRealMessages ? t('sidebar.noConversation') : t('sidebar.clearChat')} side="bottom">
                            <button
                                className="h-8 w-8 rounded-full flex items-center justify-center text-[#8B8B8B] hover:text-red-500 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#8B8B8B] transition-colors"
                                onClick={handleClearChat}
                                disabled={isProcessing || !hasRealMessages}
                            >
                                <Trash2 className="w-5 h-5" strokeWidth={2} />
                            </button>
                        </Tooltip>
                        <Tooltip content={!hasRealMessages ? t('sidebar.noHistory') : t('sidebar.history')} side="bottom">
                            <button
                                className="h-8 w-8 rounded-full flex items-center justify-center text-[#8B8B8B] hover:text-[#1F2937] hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#8B8B8B] transition-colors"
                                onClick={toggleHistory}
                                disabled={!hasRealMessages}
                            >
                                <Clock className="w-5 h-5" strokeWidth={2} />
                            </button>
                        </Tooltip>
                        <Tooltip content={!hasRealMessages ? t('sidebar.noConversation') : t('sidebar.share')} side="bottom">
                            <button
                                className="h-8 w-8 rounded-full flex items-center justify-center text-[#8B8B8B] hover:text-[#1F2937] hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#8B8B8B] transition-colors"
                                disabled={!hasRealMessages}
                            >
                                <Share2 className="w-5 h-5" strokeWidth={2} />
                            </button>
                        </Tooltip>
                        <Tooltip content={!hasRealMessages ? t('sidebar.noFiles') : t('sidebar.files')} side="bottom">
                            <button
                                className="h-8 w-8 rounded-full flex items-center justify-center text-[#8B8B8B] hover:text-[#1F2937] hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#8B8B8B] transition-colors"
                                onClick={toggleFiles}
                                disabled={!hasRealMessages}
                            >
                                <FileText className="w-5 h-5" strokeWidth={2} />
                            </button>
                        </Tooltip>
                        <Tooltip content={t('sidebar.collapse')} side="bottom">
                            <button
                                className="h-8 w-8 rounded-full flex items-center justify-center text-[#8B8B8B] hover:text-[#1F2937] hover:bg-gray-100 transition-colors"
                                onClick={() => setSidebarExpanded(false)}
                            >
                                <ChevronsRight className="w-5 h-5" strokeWidth={2} />
                            </button>
                        </Tooltip>
                    </div>

                    {/* Overlay Panels */}
                    <HistoryPanel
                        currentProjectId={projectId}
                        onSelectConversation={handleSelectConversation}
                    />
                    <FilesPanel projectId={projectId} />
                </div>

                {expandSidebar && (
                    <>
                        {/* Chat Area */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-[#F9FAFB]" ref={scrollRef}>
                            {/* Welcome Message */}
                            {chatHistory.length === 1 && chatHistory[0].role === 'agent' && chatHistory[0].type !== 'stream' && (
                                <div className="space-y-6">
                                    <div className="flex items-start gap-3">
                                        <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center shrink-0">
                                            <svg className="w-5 h-5 text-[#CCFF00]" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 2L2 7L12 12L22 7L12 2Z" />
                                                <path d="M2 17L12 22L22 17" />
                                                <path d="M2 12L12 17L22 12" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 pt-1">
                                            <h3 className="text-[15px] font-semibold text-gray-900 mb-1.5 leading-tight">
                                                {t('sidebar.welcomeTitle')}
                                            </h3>
                                            <p className="text-[13px] text-gray-500 leading-relaxed">
                                                {t('sidebar.welcomeDesc')}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Suggested Cards */}
                                    <SuggestedCards onCardClick={handleCardClick} />
                                </div>
                            )}

                            {/* Chat Messages */}
                            {chatHistory.length > 1 && chatHistory.map((msg, i) => (
                                <MessageBubble
                                    key={i}
                                    role={msg.role}
                                    content={msg.content}
                                    type={msg.type}
                                    agentType={selectedAgent}
                                    images={msg.images}
                                    timestamp={msg.timestamp}
                                    isThinking={msg.isThinking}
                                    streamSteps={msg.streamSteps}
                                    messageIndex={i}
                                    onRetry={async (content, images, msgIndex) => {
                                        // 如果正在处理中，不允许重试
                                        if (isProcessing) return

                                        // 🔥 Rollback: clear subsequent messages from frontend state
                                        if (msgIndex !== undefined) {
                                            setChatHistory(prev => prev.slice(0, msgIndex))

                                            // Call backend to delete messages after this one
                                            try {
                                                const timestamp = chatHistory[msgIndex]?.timestamp
                                                if (timestamp) {
                                                    await fetch('/api/messages/rollback', {
                                                        method: 'DELETE',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({
                                                            projectId,
                                                            afterTimestamp: new Date(timestamp).toISOString()
                                                        })
                                                    })
                                                }
                                            } catch (e) {
                                                console.error('[Retry] Rollback API error:', e)
                                            }
                                        }

                                        // 🔥 只填充输入框，不自动发送，让用户修改后再发送
                                        setPrompt(content)

                                        // 如果有图片，恢复到上传图片列表
                                        if (images && images.length > 0) {
                                            setUploadedImages(images.map((url, idx) => ({
                                                id: `retry_${idx}_${Date.now()}`,
                                                file: new File([], 'retry.png'),
                                                preview: url,
                                                base64: url
                                            })))
                                        }

                                        // 聚焦输入框
                                        setTimeout(() => {
                                            textareaRef.current?.focus()
                                        }, 100)
                                    }}
                                />
                            ))}

                            {/* Processing indicator */}
                            {isProcessing && chatHistory[chatHistory.length - 1]?.streamSteps?.length === 0 && (
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <div className="flex gap-1">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                    <span>{t('message.thinking')}</span>
                                </div>
                            )}
                        </div>


                        {/* Full-Width Input Box Area */}
                        <div className="shrink-0 relative bg-white border-t border-gray-100">
                            {/* Content Preview (Markers & Image Pills) */}
                            {(markers.length > 0 || uploadedImages.length > 0) && (
                                <div className="px-4 pt-3 pb-1">
                                    {/* Markers Chips */}
                                    {markers.length > 0 && markers.map((marker) => (
                                        <div key={marker.id} className="inline-flex items-center gap-1 bg-orange-50 border border-orange-200 rounded-lg px-2 py-1 mr-1.5 mb-1.5 align-middle animate-in fade-in zoom-in duration-200 hover:bg-orange-100 transition-colors">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <div className="flex items-center gap-1 cursor-pointer">
                                                        {marker.previewUrl && (
                                                            <span
                                                                className="w-5 h-5 rounded overflow-hidden inline-block"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    marker.previewUrl && setPreviewImage(marker.previewUrl)
                                                                }}
                                                            >
                                                                <img
                                                                    src={marker.previewUrl}
                                                                    alt={`Marker ${marker.number}`}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            </span>
                                                        )}
                                                        <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">
                                                            {marker.number}
                                                        </span>
                                                        <span className="text-xs text-orange-700 font-medium max-w-[100px] truncate">
                                                            {marker.isAnalyzing ? (
                                                                <span className="animate-pulse">{t('upload.analyzing')}</span>
                                                            ) : (
                                                                marker.description || t('upload.markedArea')
                                                            )}
                                                        </span>
                                                        <ChevronDown className="w-3 h-3 text-orange-400" />
                                                    </div>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuPortal>
                                                    <DropdownMenuContent
                                                        side="top"
                                                        align="end"
                                                        sideOffset={12}
                                                        className="min-w-[140px] p-3 rounded-xl bg-white border-0 z-[100]"
                                                        style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.12)' }}
                                                    >
                                                        <p className="text-[11px] text-gray-400 font-normal mb-2.5">Object Marked</p>
                                                        <div className="flex items-center gap-2.5">
                                                            {marker.previewUrl && (
                                                                <img
                                                                    src={marker.previewUrl}
                                                                    className="w-8 h-8 rounded-lg object-cover"
                                                                />
                                                            )}
                                                            <span className="text-[13px] text-gray-800 flex-1">
                                                                {marker.description || t('upload.markedArea')}
                                                            </span>
                                                            <Check className="w-4 h-4 text-orange-500" strokeWidth={2.5} />
                                                        </div>
                                                        <div className="flex items-center gap-2.5 mt-3 pt-2.5 border-t border-gray-100">
                                                            <MapPin className="w-4 h-4 text-gray-400" />
                                                            <input
                                                                type="text"
                                                                placeholder={t('upload.customize')}
                                                                className="flex-1 text-[13px] text-gray-800 bg-transparent border-0 outline-none placeholder:text-gray-400"
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter' && e.currentTarget.value) {
                                                                        updateMarker(marker.id, { description: e.currentTarget.value })
                                                                        e.currentTarget.value = ''
                                                                    }
                                                                }}
                                                            />
                                                        </div>
                                                    </DropdownMenuContent>
                                                </DropdownMenuPortal>
                                            </DropdownMenu>

                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    removeMarker(marker.id)
                                                }}
                                                className="w-4 h-4 flex items-center justify-center text-orange-400 hover:text-orange-600 hover:bg-orange-200 rounded-full transition-colors ml-0.5"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}

                                    {/* Image Chips (Pills) */}
                                    {uploadedImages.map((img) => (
                                        <span
                                            key={img.id}
                                            className="inline-flex items-center gap-1 bg-gray-100 rounded px-1.5 py-0.5 mr-1.5 mb-1.5 align-middle animate-in fade-in zoom-in duration-200"
                                        >
                                            <span
                                                className="w-4 h-4 rounded-sm overflow-hidden inline-block cursor-pointer hover:opacity-80 transition-opacity"
                                                onClick={() => setPreviewImage(img.preview)}
                                            >
                                                <img
                                                    src={img.preview}
                                                    alt={img.file.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            </span>
                                            <span className="text-xs text-gray-700 max-w-[80px] truncate leading-none font-medium">
                                                {img.file.name}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    removeImage(img.id)
                                                }}
                                                className="w-4 h-4 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-gray-200 rounded-full transition-colors ml-1"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            <div className="p-3 relative">
                                <textarea
                                    ref={textareaRef}
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                                    onPaste={handlePaste}
                                    disabled={isProcessing}
                                    placeholder={
                                        isProcessing
                                            ? t('input.placeholderProcessing')
                                            : (uploadedImages.length > 0 ? t('input.placeholderWithImages') : t('input.placeholder'))
                                    }
                                    autoFocus={false}
                                    className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 resize-none px-2 text-[14px] text-gray-900 min-h-[60px] placeholder:text-[#BBB] leading-relaxed"
                                    rows={2}
                                />

                                {/* Bottom Action Row */}
                                <div className="flex items-center justify-between mt-1">
                                    {/* Left: Attachment & Agent */}
                                    <div className="flex items-center gap-1">
                                        <Tooltip content={uploadedImages.length >= 5 ? t('upload.maxImages') : t('tooltip.addImage')} side="top">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-[#999] hover:text-[#666] hover:bg-gray-50 rounded-full transition-all flex items-center justify-center p-0"
                                                onClick={() => fileInputRef.current?.click()}
                                                disabled={uploadedImages.length >= 5}
                                            >
                                                <Paperclip className="w-[18px] h-[18px]" strokeWidth={1.5} />
                                            </Button>
                                        </Tooltip>

                                        <AgentDropdown />
                                    </div>

                                    {/* Right: Actions */}
                                    <div className="flex items-center gap-0.5">
                                        {/* Mode Toggle Group (Turbo + Thinking) - Mutually Exclusive */}
                                        <div className="relative flex items-center bg-white border border-[#E5E7EB] rounded-full p-0.5">
                                            {/* Sliding Background */}
                                            <div 
                                                className={`absolute w-7 h-7 bg-[#F0F7FF] rounded-full transition-transform duration-300 ease-out ${
                                                    thinkingMode ? 'translate-x-7' : 'translate-x-0'
                                                }`}
                                                style={{ left: '2px', top: '2px' }}
                                            />
                                            
                                            {/* Turbo Mode (Lightbulb) */}
                                            <Tooltip content={t('mode.speedMode')} side="top">
                                                <button
                                                    onClick={() => {
                                                        if (!fastMode) {
                                                            toggleFastMode()
                                                            if (thinkingMode) toggleThinkingMode()
                                                        }
                                                    }}
                                                    className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-300 ${
                                                        fastMode 
                                                            ? 'text-[#147DFF]' 
                                                            : 'text-[#1F2937] hover:text-[#666]'
                                                    }`}
                                                >
                                                    <Lightbulb className="w-[16px] h-[16px]" strokeWidth={1.5} />
                                                </button>
                                            </Tooltip>

                                            {/* Thinking Mode (Zap) */}
                                            <Tooltip content={t('mode.deepThinking')} side="top">
                                                <button
                                                    onClick={() => {
                                                        if (!thinkingMode) {
                                                            toggleThinkingMode()
                                                            if (fastMode) toggleFastMode()
                                                        }
                                                    }}
                                                    className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-300 ${
                                                        thinkingMode 
                                                            ? 'text-[#147DFF]' 
                                                            : 'text-[#1F2937] hover:text-[#666]'
                                                    }`}
                                                >
                                                    <Zap className="w-[16px] h-[16px]" strokeWidth={1.5} />
                                                </button>
                                            </Tooltip>
                                        </div>

                                        {/* Network Mode */}
                                        <Tooltip content={t('mode.webSearch')} side="top">
                                            <button
                                                onClick={toggleNetworkMode}
                                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all border ${
                                                    networkMode 
                                                        ? 'text-[#147DFF] bg-[#F0F7FF] border-[#147DFF]' 
                                                        : 'text-[#1F2937] bg-white border-[#E5E7EB] hover:border-[#D1D5DB]'
                                                }`}
                                            >
                                                <Globe className="w-[18px] h-[18px]" strokeWidth={1.5} />
                                            </button>
                                        </Tooltip>

                                        {/* Model Picker - Permanently Active */}
                                        <div className="relative">
                                            <Tooltip content={t('tooltip.modelSelection')} side="top">
                                                <button
                                                    onClick={() => toggleModelPreference()}
                                                    className="w-8 h-8 rounded-full flex items-center justify-center transition-all bg-[#F0F7FF] border border-[#147DFF] text-[#147DFF] hover:bg-[#E6F2FF] ml-0.5"
                                                >
                                                    <Box className="w-[18px] h-[18px]" strokeWidth={1.5} />
                                                </button>
                                            </Tooltip>
                                            
                                            {/* Model Picker Panel */}
                                            <ModelPreferencePanel
                                                isOpen={showModelPreference}
                                                onClose={toggleModelPreference}
                                                side="top"
                                            />
                                        </div>

                                        {/* Send Button */}
                                        <Tooltip content={t('tooltip.send')} side="top">
                                            <Button
                                                size="icon"
                                                onClick={() => handleSend()}
                                                disabled={(!prompt.trim() && uploadedImages.length === 0) || isProcessing}
                                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ml-1.5 shadow-none border ${
                                                    hasContent
                                                        ? 'bg-[#1F2937] text-white hover:bg-[#111827] border-[#1F2937]'
                                                        : 'bg-white text-[#9CA3AF] hover:bg-[#F9FAFB] cursor-not-allowed border-[#E5E7EB]'
                                                } ${isProcessing ? 'bg-white border-[#E5E7EB]' : ''}`}
                                            >
                                                {isProcessing ? (
                                                    <Loader2 className="w-4 h-4 animate-spin text-[#147DFF]" />
                                                ) : (
                                                    <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
                                                )}
                                            </Button>
                                        </Tooltip>
                                    </div>
                                </div>

                                {/* Uploaded Images Preview */}
                                {uploadedImages.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mb-2 px-1">
                                        {uploadedImages.map((img) => (
                                            <div key={img.id} className="relative group">
                                                <img src={img.preview} alt="Upload" className="w-12 h-12 rounded-lg object-cover border border-gray-200" />
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); removeImage(img.id) }}
                                                    className="absolute -top-1.5 -right-1.5 bg-white rounded-full p-0.5 shadow-md border border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <X className="w-3 h-3 text-gray-500" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Hidden file input */}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => handleFileSelect(e.target.files)}
                        />


                        {/* Image Preview Modal */}
                        {previewImage && (
                            <div
                                className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 animate-in fade-in duration-200"
                                onClick={() => setPreviewImage(null)}
                            >
                                <div className="relative max-w-4xl max-h-[90vh] rounded-lg overflow-hidden shadow-2xl">
                                    <button
                                        onClick={() => setPreviewImage(null)}
                                        className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                    <img
                                        src={previewImage}
                                        alt="Preview"
                                        className="max-w-full max-h-[90vh] object-contain"
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                </div>
                            </div>
                        )}
                    </>
                )}
            </aside >
        </>
    )
}
