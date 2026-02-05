"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    Plus,
    Home,
    User,
    HelpCircle,
    Paperclip,
    MapPin,
    Zap, // Keeping original Zap as well if used elsewhere, but we map it to Bolt below too? No, let's just use Zap or Bolt.
    Globe,
    Box,
    ArrowUp,
    ChevronRight,
    Check,
    Bell,
    ChevronDown,
    Banana,
    Palette,
    Star,
    Paintbrush,
    ShoppingBag,
    Video,
    Loader2,
    Folder,
    Info,
    Lightbulb,
    Zap as Bolt // Renaming Zap to Bolt for clarity as per design
} from "lucide-react"
// import { AgentDropdown } from "@/components/agent/agent-dropdown"
// import { ModeToggles } from "@/components/agent/mode-toggles"
import { useAgentStore } from "@/lib/store/agent-store"
import { Tooltip } from "@/components/ui/tooltip"
import { useI18n } from "@/lib/i18n/context"
import { LanguageSelector } from "@/components/ui/language-selector"

// Model options
const MODELS = {
    Image: [
        { id: 'gemini-2.5-flash-image', name: 'Gemini 3 Pro Image', desc: "Google's latest image generation model.", time: '15s', icon: '✨' },
        { id: 'zaiwen-nano-banana', name: 'Nano Banana Pro 4K', desc: '最高质量图像生成，支持4K精细画质', time: '30s', icon: '🍌' },
        { id: 'zaiwen-seedream', name: 'Seedream 4.0 Pro', desc: 'Seedream 4.0 最新版 - 电影级视觉效果', time: '20s', icon: '🎨' },
        { id: 'zaiwen-flux', name: 'FLUX.2 Pro', desc: 'FLUX 系列顶级模型 - 极致写实与构图', time: '30s', icon: '🎨' },
        { id: 'alibaba-qwen-max', name: 'Qwen Image Max', desc: "Alibaba's most professional design model.", time: '10s', icon: '🤖' },
        { id: 'volcengine-doubao', name: 'Doubao Seedream 5.0', desc: 'Doubao-Seedream 5.0 最新版 - 火山引擎绘图', time: '15s', icon: '🎨' },
        { id: 'kling-image-o1', name: 'Kling Omni-Image', desc: '可灵 Omni-Image (O1) - 多模态智能生成', time: '25s', icon: '✨' },
        { id: 'kling-v2-1', name: 'Kling V2.1', desc: '可灵 V2.1 - 最新版本', time: '20s', icon: '✨' },
    ],
    Video: [
        { id: 'kling-video-o1', name: 'Kling Omni-Video', desc: '可灵 Omni-Video (O1) - 多模态视频生成', time: '60s', icon: '🎬' },
        { id: 'volcengine-doubao-video', name: 'Doubao Seedance 1.5 Pro', desc: 'Doubao-Seedance 1.5 Pro 最新版 - 有声视频生成', time: '300s', icon: '🎬' },
        { id: 'veo-3.1', name: 'Veo 3.1', desc: 'Google 最新 Veo 3.1 视频模型', time: '180s', icon: '🎬' },
        { id: 'sora-2-pro', name: 'Sora 2', desc: 'OpenAI 最新 Sora 2 视频模型', time: '180s', icon: '🎬' },
        { id: 'kling-v2-6', name: 'Kling V2.6', desc: '可灵 V2.6 - 文生视频（支持声音）', time: '300s', icon: '🎬' },
    ],
    '3D': [
        { id: 'volcengine-doubao-3d', name: 'Doubao Seed3D 1.0', desc: 'Doubao-Seed3D 1.0 最新版 - 图像转3D', time: '180s', icon: '📦' },
    ]
}

// Category chips with icon components - will be translated dynamically
const CATEGORY_CONFIGS = [
    { id: 'gemini-2.5-flash-image', key: 'nanoBanana' as const, icon: Banana },
    { id: 'design', key: 'design' as const, icon: Palette },
    { id: 'branding', key: 'branding' as const, icon: Star },
    { id: 'illustration', key: 'illustration' as const, icon: Paintbrush },
    { id: 'ecommerce', key: 'ecommerce' as const, icon: ShoppingBag },
    { id: 'video', key: 'video' as const, icon: Video },
]

// Placeholder texts for typewriter effect - will be set dynamically based on locale



export default function HomePage() {
    const { t, locale } = useI18n()
    const [prompt, setPrompt] = useState("")
    const [selectedCategory, setSelectedCategory] = useState('gemini-2.5-flash-image')
    const [showModelPicker, setShowModelPicker] = useState(false)
    const [modelTab, setModelTab] = useState<'Image' | 'Video' | '3D'>('Image')
    const [selectedModel, setSelectedModel] = useState(MODELS.Image[0])
    const [autoMode, setAutoMode] = useState(true)
    const [uploadedFile, setUploadedFile] = useState<{ name: string; preview: string; base64?: string } | null>(null)
    const [placeholderText, setPlaceholderText] = useState("")
    const [placeholderIndex, setPlaceholderIndex] = useState(0)

    const { thinkingMode, fastMode, networkMode, toggleFastMode, toggleNetworkMode } = useAgentStore()

    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [recentProjects, setRecentProjects] = useState<any[]>([])
    
    // Get placeholder text based on locale
    const PLACEHOLDER_TEXTS = [t('home.placeholder')]

    // Typewriter effect for placeholder
    useEffect(() => {
        if (prompt) return // Don't show placeholder animation when user is typing

        let currentText = ""
        let currentIndex = 0
        let isDeleting = false
        let textIndex = placeholderIndex

        const type = () => {
            const fullText = PLACEHOLDER_TEXTS[textIndex]

            if (!isDeleting) {
                currentText = fullText.substring(0, currentIndex + 1)
                currentIndex++

                if (currentIndex === fullText.length) {
                    setTimeout(() => {
                        isDeleting = true
                    }, 2000) // Wait 2s before deleting
                }
            } else {
                currentText = fullText.substring(0, currentIndex - 1)
                currentIndex--

                if (currentIndex === 0) {
                    isDeleting = false
                    textIndex = (textIndex + 1) % PLACEHOLDER_TEXTS.length
                    setPlaceholderIndex(textIndex)
                }
            }

            setPlaceholderText(currentText)
        }

        const timer = setInterval(type, isDeleting ? 50 : 100)
        return () => clearInterval(timer)
    }, [prompt, placeholderIndex])

    useEffect(() => {
        fetch('/api/projects?limit=10')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setRecentProjects(data)
                }
            })
            .catch(err => console.error("Failed to fetch recent projects:", err))
    }, [])

    const handleCreateProject = async () => {
        if (isLoading) return
        setIsLoading(true)
        try {
            // Generate a short title from the prompt (max 30 characters)
            let title = 'Untitled Project'
            if (prompt.trim()) {
                // Extract key words
                const cleanPrompt = prompt.trim()
                title = cleanPrompt.length > 30 ? cleanPrompt.substring(0, 30) + '...' : cleanPrompt
            }

            const res = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title,
                    content: { prompt }, // Store full prompt in content
                    metadata: JSON.stringify({
                        thinkingMode,
                        networkMode,
                        uploadedFile: uploadedFile ? { name: uploadedFile.name, preview: uploadedFile.preview } : null
                    })
                })
            })
            const data = await res.json()
            if (data.id) {
                // Open in new tab with prompt as query parameter
                const modelParam = selectedModel.id ? `&model=${selectedModel.id}` : ''
                window.open(`/canvas/${data.id}?prompt=${encodeURIComponent(prompt)}${modelParam}`, '_blank')
                // Clear the input
                setPrompt("")
            }
        } catch (error) {
            console.error('Failed to create project:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleSubmit = () => {
        if (prompt.trim()) {
            handleCreateProject()
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSubmit()
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Left Icon Sidebar */}
            <aside className="w-20 bg-transparent flex flex-col items-center justify-center fixed left-0 top-0 bottom-0 z-40 pointer-events-none">
                {/* Navigation Pill - Centered */}
                {/* Navigation Pill - Centered */}
                <div className="bg-white border-[0.5px] border-gray-300 rounded-full py-2 px-2 flex flex-col items-center gap-2 shadow-[0_4px_8px_rgba(0,0,0,0.04)] pointer-events-auto w-[52px]">
                    {/* Main Action Button - Above Home */}
                    <button
                        onClick={() => handleCreateProject()}
                        disabled={isLoading}
                        className="w-9 h-9 bg-[#141414] hover:bg-black disabled:opacity-50 text-white rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 mb-3 mt-1 shadow-sm">
                        {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus className="w-5 h-5" />}
                    </button>

                    <SidebarIcon icon={Home} label={t('sidebar.home')} active />
                    <SidebarIcon icon={Folder} label={t('sidebar.projects')} onClick={() => router.push('/projects')} />
                    <SidebarIcon icon={User} label={t('sidebar.profile')} />
                    <SidebarIcon icon={Info} label={t('sidebar.info')} />
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-16 flex flex-col">
                {/* Top Header */}
                <header className="h-16 border-b border-gray-100 flex items-center justify-between px-6">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg overflow-hidden">
                            <img 
                                src="/loadingLottie-v2.gif" 
                                alt="Lovart" 
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <span className="font-semibold text-gray-900 text-base">Lovart</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <LanguageSelector />
                        <Tooltip content={t('header.notifications')} side="bottom">
                            <button className="w-8 h-8 text-gray-400 hover:text-gray-600 flex items-center justify-center">
                                <Bell className="w-5 h-5" />
                            </button>
                        </Tooltip>
                        <button className="bg-black text-white text-sm font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 hover:bg-gray-800 transition-colors">
                            {t('header.upgrade')} <span className="flex items-center gap-0.5"><Zap className="w-3.5 h-3.5 fill-current" /> 0</span>
                        </button>
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium text-sm">
                            du
                        </div>
                    </div>
                </header>


                {/* Hero Section */}
                <div className="flex-1 flex flex-col items-center pt-24 px-8 pb-32">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center max-w-2xl mx-auto w-full"
                    >
                        {/* Logo + Title */}
                        <div className="flex items-center justify-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl overflow-hidden">
                                <img 
                                    src="/loadingLottie-v2.gif" 
                                    alt="Lovart" 
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <h1 className="text-3xl font-bold text-gray-900">{t('home.title')}</h1>
                        </div>
                        <p className="text-gray-400 mb-8">{t('home.subtitle')}</p>

                        {/* Prompt Input Card - REDESIGNED */}
                        <div className="bg-[#F7F7F7] border-[0.5px] border-[#C4C4C4] rounded-[16px] shadow-[0px_4px_16px_0px_rgba(0,0,0,0.1)] w-full max-w-[730px] mx-auto relative flex flex-col min-h-[121px]">
                            <div className="p-4 flex-1 relative">
                                {/* Textarea */}
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={placeholderText}
                                    className="w-full resize-none border-none outline-none bg-transparent text-[#363636] placeholder-[#363636] text-[14px] leading-[1.8] min-h-[80px] font-sans"
                                    rows={3}
                                />

                                {/* Bottom Row */}
                                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                                    {/* Left side */}
                                    <div className="flex items-center gap-2 pointer-events-auto">
                                        <Tooltip content={t('tooltip.addImage')} side="top">
                                            <label className="w-8 h-8 rounded-full border-[0.5px] border-[#C4C4C4] flex items-center justify-center transition-colors hover:bg-black/5 cursor-pointer text-[#363636]">
                                                <Paperclip className="w-4 h-4" />
                                                <input
                                                    type="file"
                                                    className="hidden"
                                                    accept="image/*"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0]
                                                        if (file) {
                                                            const reader = new FileReader()
                                                            reader.onload = (ev) => {
                                                                setUploadedFile({
                                                                    name: file.name,
                                                                    preview: ev.target?.result as string,
                                                                    base64: ev.target?.result as string
                                                                })
                                                            }
                                                            reader.readAsDataURL(file)
                                                        }
                                                    }}
                                                />
                                            </label>
                                        </Tooltip>

                                        {uploadedFile && (
                                            <div className="flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                                                <img src={uploadedFile.preview} alt="Preview" className="w-6 h-6 rounded object-cover" />
                                                <span className="text-xs text-gray-500 max-w-[80px] truncate">{uploadedFile.name}</span>
                                                <button
                                                    onClick={() => setUploadedFile(null)}
                                                    className="text-gray-400 hover:text-gray-600 text-sm leading-none"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right side - Action icons */}
                                    <div className="flex items-center gap-1 pointer-events-auto">
                                        <Tooltip content={t('tooltip.inspiration')} side="top">
                                            <button className="w-7 h-8 rounded-md flex items-center justify-center text-[#363636] hover:bg-[#0C0C0D0A] transition-colors">
                                                <Lightbulb className="w-5 h-5" />
                                            </button>
                                        </Tooltip>
                                        <Tooltip content={t('tooltip.speedMode')} side="top">
                                            <button
                                                onClick={toggleFastMode}
                                                className={`w-7 h-8 rounded-md flex items-center justify-center transition-colors ${fastMode ? 'text-[#147DFF] bg-[#3D9BFF1A]' : 'text-[#363636] hover:bg-[#0C0C0D0A]'}`}
                                            >
                                                <Bolt className="w-5 h-5" />
                                            </button>
                                        </Tooltip>
                                        <Tooltip content={t('tooltip.webSearch')} side="top">
                                            <button
                                                onClick={toggleNetworkMode}
                                                className={`w-7 h-8 rounded-md flex items-center justify-center transition-colors ${networkMode ? 'text-[#147DFF] bg-[#3D9BFF1A]' : 'text-[#363636] hover:bg-[#0C0C0D0A]'}`}
                                            >
                                                <Globe className="w-5 h-5" />
                                            </button>
                                        </Tooltip>
                                        <Tooltip content={t('tooltip.modelSelection')} side="top">
                                            <button
                                                onClick={() => setShowModelPicker(!showModelPicker)}
                                                className="w-7 h-8 rounded-md flex items-center justify-center transition-colors mx-1 w-8 h-8 rounded-full border-[0.5px] bg-[#3D9BFF1A] border-[#147DFF] text-[#147DFF]"
                                            >
                                                <Box className="w-4 h-4" />
                                            </button>
                                        </Tooltip>

                                        <Tooltip content="发送" side="top">
                                            <button
                                                onClick={handleSubmit}
                                                disabled={(!prompt.trim() && !uploadedFile) || isLoading}
                                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ml-1 ${(!prompt.trim() && !uploadedFile) || isLoading
                                                    ? 'bg-[#2F3640] text-white opacity-50 cursor-not-allowed'
                                                    : 'bg-[#2F3640] text-white hover:bg-[#4A535F] shadow-md transform hover:scale-105'
                                                    }`}
                                            >
                                                {isLoading ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
                                                )}
                                            </button>
                                        </Tooltip>
                                    </div>
                                </div>

                                {/* Model Picker Popup */}
                                <AnimatePresence>
                                    {showModelPicker && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                            transition={{ duration: 0.2 }}
                                            className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[360px] bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden z-50 flex flex-col max-h-[480px]"
                                        >
                                            {/* Header - Fixed */}
                                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
                                                <span className="font-semibold text-gray-900 text-base">{t('tooltip.modelSelection')}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm text-gray-500 font-medium">{t('model.auto')}</span>
                                                    <button
                                                        onClick={() => setAutoMode(!autoMode)}
                                                        className={`w-9 h-5 rounded-full transition-colors relative ${autoMode ? 'bg-gray-900' : 'bg-gray-200'}`}
                                                    >
                                                        <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${autoMode ? 'translate-x-4' : 'translate-x-0'}`} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Tabs - Segmented Control */}
                                            <div className="px-4 pt-3 pb-1 flex-shrink-0">
                                                <div className="flex bg-gray-100 p-1 rounded-lg">
                                                    {(['Image', 'Video', '3D'] as const).map((tab) => (
                                                        <button
                                                            key={tab}
                                                            onClick={() => setModelTab(tab)}
                                                            className={`flex-1 py-1.5 text-sm font-medium transition-all rounded-md ${modelTab === tab
                                                                ? 'bg-white text-gray-900 shadow-sm'
                                                                : 'text-gray-500 hover:text-gray-700'
                                                                }`}
                                                        >
                                                            {t(`modelTab.${tab.toLowerCase()}` as any)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Model List - Scrollable */}
                                            <div className="p-2 flex-1 overflow-y-auto min-h-[0]">
                                                <div className="flex flex-col gap-1">
                                                    {MODELS[modelTab].map((model) => (
                                                        <button
                                                            key={model.id}
                                                            onClick={() => {
                                                                setSelectedModel(model)
                                                                setShowModelPicker(false)
                                                            }}
                                                            className={`w-full px-3 py-3 rounded-xl text-left hover:bg-gray-50 flex items-start gap-3 transition-colors group ${selectedModel.id === model.id ? 'bg-gray-50' : ''
                                                                }`}
                                                        >
                                                            <span className="text-2xl mt-0.5 filter grayscale group-hover:grayscale-0 transition-all">{model.icon}</span>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="font-semibold text-gray-900 truncate pr-2">{model.name}</span>
                                                                    {selectedModel.id === model.id && (
                                                                        <div className="bg-black text-white rounded-full p-0.5">
                                                                            <Check className="w-3 h-3" strokeWidth={3} />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{model.desc}</p>
                                                                <div className="flex items-center gap-2 mt-1.5">
                                                                    <span className="text-[10px] font-medium bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-xs">{model.time}</span>
                                                                </div>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Category Chips */}
                        <div className="flex items-center justify-center gap-2 mt-5">
                            {CATEGORY_CONFIGS.map((cat) => {
                                const IconComponent = cat.icon
                                const label = cat.key === 'nanoBanana' ? 'Nano Banana Pro' : t(`category.${cat.key}` as any)
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs transition-all border whitespace-nowrap
                    ${selectedCategory === cat.id
                                                ? 'bg-orange-50 text-orange-600 border-orange-200 font-medium'
                                                : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                                            }`}
                                    >
                                        <IconComponent className="w-3.5 h-3.5" />
                                        <span>{label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </motion.div>
                </div>

                {/* Recent Projects Section */}
                <section className="px-8 pb-8">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900">{t('home.recentProjects')}</h2>
                        <button 
                            onClick={() => router.push('/projects')}
                            className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors"
                        >
                            {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="grid grid-cols-5 gap-4">
                        {/* New Project Card */}
                        <div
                            onClick={handleCreateProject}
                            className="aspect-[4/3] bg-white rounded-xl cursor-pointer flex flex-col items-center justify-center gap-2 hover:bg-gray-50 transition-colors group border border-gray-200"
                        >
                            <div className="w-10 h-10 bg-white border border-gray-200 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Plus className="w-5 h-5 text-gray-600" />
                            </div>
                            <span className="text-xs font-medium text-gray-900">{t('home.newProject')}</span>
                        </div>

                        {/* Project List */}
                        {recentProjects.slice(0, 4).map((project) => (
                            <Link href={`/canvas/${project.id}`} key={project.id} className="block group">
                                <div className="aspect-[4/3] bg-white rounded-xl overflow-hidden border border-gray-200 hover:shadow-lg transition-all relative">
                                    {/* Preview - Show generated images in grid */}
                                    {project.generatedFiles && project.generatedFiles.length > 0 ? (
                                        <div className={`w-full h-full bg-white p-1 grid gap-1 ${
                                            project.generatedFiles.length === 1 ? 'grid-cols-1' :
                                            project.generatedFiles.length === 2 ? 'grid-cols-2' :
                                            project.generatedFiles.length === 3 ? 'grid-cols-2 grid-rows-2' :
                                            'grid-cols-2 grid-rows-2'
                                        }`}>
                                            {project.generatedFiles.slice(0, 4).map((file: any, idx: number) => (
                                                <div 
                                                    key={file.id} 
                                                    className={`relative overflow-hidden rounded ${
                                                        project.generatedFiles.length === 3 && idx === 0 ? 'col-span-2' : ''
                                                    }`}
                                                >
                                                    <img
                                                        src={file.fileUrl}
                                                        alt={file.fileName || `Image ${idx + 1}`}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-300">
                                            <div className="text-center">
                                                <Box className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                                <p className="text-xs">{t('home.noImages')}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <h3 className="font-medium text-gray-900 text-xs truncate mt-2">{project.title}</h3>
                                <p className="text-[10px] text-gray-400 mt-0.5">
                                    {t('common.updatedAt')} {new Date(project.updatedAt).toLocaleDateString(locale === 'zh-CN' ? 'zh-CN' : locale === 'zh-TW' ? 'zh-TW' : locale)}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Inspiration Section */}
                <section className="px-8 pb-12">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900">{t('home.inspiration')}</h2>
                    </div>

                    {/* Category Tabs */}
                    <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2">
                        {[
                            'inspiration.all',
                            'inspiration.brandDesign',
                            'inspiration.poster',
                            'inspiration.illustration',
                            'inspiration.uiDesign',
                            'inspiration.character',
                            'inspiration.film',
                            'inspiration.product',
                            'inspiration.architecture'
                        ].map((key, index) => (
                            <button
                                key={key}
                                className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${index === 0
                                    ? 'bg-gray-900 text-white font-medium'
                                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                                    }`}
                            >
                                {t(key as any)}
                            </button>
                        ))}
                    </div>

                    {/* Inspiration Grid */}
                    <div className="grid grid-cols-4 gap-4">
                        {/* Placeholder inspiration cards */}
                        {[1, 2, 3, 4].map((item) => (
                            <div key={item} className="group cursor-pointer">
                                <div className="aspect-[4/3] bg-gray-200 rounded-xl overflow-hidden mb-3">
                                    <div className="w-full h-full bg-gradient-to-br from-gray-300 to-gray-400 group-hover:scale-105 transition-transform" />
                                </div>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <span>👤 Designer</span>
                                    <span>👁 1.2k</span>
                                    <span>❤️ 89</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    )
}

function SidebarIcon({ icon: Icon, label, active, onClick }: { icon: any; label: string; active?: boolean; onClick?: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 group relative
        ${active
                    ? 'bg-[#526D87]/15 text-[#141414]'
                    : 'text-[#141414] hover:bg-gray-50'
                }
      `}
            title={label}
        >
            <Icon className={`w-5 h-5 ${active ? 'stroke-[2px]' : 'stroke-[2px]'}`} />
        </button>
    )
}

function ActionIcon({ icon: Icon }: { icon: any }) {
    return (
        <button className="w-8 h-8 text-gray-300 hover:text-gray-500 rounded-lg flex items-center justify-center transition-colors">
            <Icon className="w-[18px] h-[18px]" />
        </button>
    )
}
