"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    Plus,
    Home,
    FileText,
    User,
    HelpCircle,
    Paperclip,
    MapPin,
    Zap,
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
    Video
} from "lucide-react"

// Model options
const MODELS = {
    Image: [
        { id: 'nano-banana-pro', name: 'Nano Banana Pro', desc: "Google's latest image generation model.", time: '20s', icon: '🍌' },
        { id: 'gpt-image-1.5', name: 'GPT Image 1.5', desc: "OpenAI's most advanced image model.", time: '120s', icon: '🤖' },
        { id: 'flux-2-max', name: 'Flux.2 Max', desc: "BFL's image generation model", time: '10s', icon: '⚡' },
    ],
    Video: [
        { id: 'kling-pro', name: 'Kling Pro', desc: "High quality video generation", time: '60s', icon: '🎬' },
    ],
    '3D': [
        { id: 'mesh-gen', name: 'MeshGen', desc: "3D model generation", time: '45s', icon: '📦' },
    ]
}

// Category chips with icon components
const CATEGORIES = [
    { id: 'nano-banana', label: 'Nano Banana Pro', icon: Banana },
    { id: 'design', label: 'Design', icon: Palette },
    { id: 'branding', label: 'Branding', icon: Star },
    { id: 'illustration', label: 'Illustration', icon: Paintbrush },
    { id: 'ecommerce', label: 'E-Commerce', icon: ShoppingBag },
    { id: 'video', label: 'Video', icon: Video },
]

// Placeholder texts for typewriter effect
const PLACEHOLDER_TEXTS = [
    "让 Lovart 设计一张美丽的婚礼海报",
    "让 Lovart 创建一个温馨的咖啡厅风格菜单",
    "让 Lovart 制作一张高转化的电商产品图",
    "让 Lovart 打造引人注目的社交媒体视觉",
]



export default function HomePage() {
    const [prompt, setPrompt] = useState("")
    const [selectedCategory, setSelectedCategory] = useState('nano-banana')
    const [showModelPicker, setShowModelPicker] = useState(false)
    const [modelTab, setModelTab] = useState<'Image' | 'Video' | '3D'>('Image')
    const [selectedModel, setSelectedModel] = useState(MODELS.Image[0])
    const [autoMode, setAutoMode] = useState(true)
    const [uploadedFile, setUploadedFile] = useState<{ name: string; preview: string } | null>(null)
    const [placeholderText, setPlaceholderText] = useState("")
    const [placeholderIndex, setPlaceholderIndex] = useState(0)

    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [recentProjects, setRecentProjects] = useState<any[]>([])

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
                // Extract key words or use first part of prompt
                const cleanPrompt = prompt.trim().replace(/^让\s*Lovart\s*/i, '')
                title = cleanPrompt.length > 30 ? cleanPrompt.substring(0, 30) + '...' : cleanPrompt
            }
            
            const res = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title,
                    content: { prompt } // Store full prompt in content
                })
            })
            const data = await res.json()
            if (data.id) {
                // Open in new tab with prompt as query parameter
                window.open(`/canvas/${data.id}?prompt=${encodeURIComponent(prompt)}`, '_blank')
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
            <aside className="w-20 bg-white border-r border-gray-100 flex flex-col items-center justify-center fixed left-0 top-0 bottom-0 z-40">
                {/* Navigation Pill - Centered */}
                <div className="bg-gray-100 rounded-full py-5 px-2 flex flex-col items-center gap-5">
                    {/* Main Action Button - Above Home */}
                    <button
                        onClick={() => handleCreateProject()}
                        disabled={isLoading}
                        className="w-10 h-10 bg-black hover:bg-gray-800 disabled:opacity-50 text-white rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-105">
                        {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus className="w-5 h-5" />}
                    </button>
                    
                    <SidebarIcon icon={Home} label="Home" active />
                    <SidebarIcon icon={FileText} label="Projects" />
                    <SidebarIcon icon={User} label="Profile" />
                    <SidebarIcon icon={HelpCircle} label="Help" />
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-16 flex flex-col">
                {/* Top Header */}
                <header className="h-16 border-b border-gray-100 flex items-center justify-between px-6">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                            <span className="text-[#ccff00] font-bold text-sm">L</span>
                        </div>
                        <span className="font-semibold text-gray-900 text-base">Lovart</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <button className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1">
                            简体中文 <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button className="w-8 h-8 text-gray-400 hover:text-gray-600 flex items-center justify-center">
                            <Bell className="w-5 h-5" />
                        </button>
                        <button className="bg-black text-white text-sm font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 hover:bg-gray-800 transition-colors">
                            升级 <span className="flex items-center gap-0.5"><Zap className="w-3.5 h-3.5 fill-current" /> 0</span>
                        </button>
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium text-sm">
                            du
                        </div>
                    </div>
                </header>

                {/* Top Banner */}
                <div className="bg-gradient-to-r from-orange-50 to-orange-100 py-2.5 px-4 text-center text-sm">
                    <span className="inline-flex items-center gap-2">
                        <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded">NEW</span>
                        <span className="text-gray-700">立即升级，畅享 Nano Banana Pro，最高立减 50%！</span>
                        <Link href="#" className="text-orange-500 font-medium hover:underline flex items-center gap-1">
                            立即升级 <ChevronRight className="w-3 h-3" />
                        </Link>
                    </span>
                </div>

                {/* Hero Section */}
                <div className="flex-1 flex flex-col items-center justify-center px-8 pb-32">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center max-w-2xl mx-auto w-full"
                    >
                        {/* Logo + Title */}
                        <div className="flex items-center justify-center gap-3 mb-3">
                            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                                <span className="text-[#ccff00] font-bold text-lg">L</span>
                            </div>
                            <h1 className="text-3xl font-bold text-gray-900">Lovart 让设计更简单</h1>
                        </div>
                        <p className="text-gray-400 mb-8">懂你的设计代理，帮你搞定一切</p>

                        {/* Prompt Input Card - EXACT MATCH */}
                        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm w-full max-w-[750px] mx-auto relative">
                            <div className="p-5">
                                {/* Textarea - Full Width, Larger */}
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={placeholderText}
                                    className="w-full resize-none border-none outline-none text-gray-900 placeholder-gray-400 text-[15px] min-h-[72px] leading-relaxed"
                                    rows={3}
                                />

                                {/* Bottom Row - Paperclip on left, icons on right */}
                                <div className="flex items-center justify-between mt-3">
                                    {/* Left side - Upload button + file preview */}
                                    <div className="flex items-center gap-3">
                                        <label className="text-gray-400 hover:text-gray-600 cursor-pointer transition-colors">
                                            <Paperclip className="w-[18px] h-[18px]" />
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
                                                                preview: ev.target?.result as string
                                                            })
                                                        }
                                                        reader.readAsDataURL(file)
                                                    }
                                                }}
                                            />
                                        </label>
                                        {uploadedFile && (
                                            <div className="flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-lg">
                                                <img src={uploadedFile.preview} alt="Preview" className="w-6 h-6 rounded object-cover" />
                                                <span className="text-xs text-gray-500 max-w-[80px] truncate">{uploadedFile.name}</span>
                                                <button
                                                    onClick={() => setUploadedFile(null)}
                                                    className="text-gray-400 hover:text-gray-600 text-sm"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right side - Action icons */}
                                    <div className="flex items-center gap-2">
                                        <button className="w-8 h-8 text-gray-400 hover:text-gray-600 rounded-full flex items-center justify-center transition-colors hover:bg-gray-50">
                                            <MapPin className="w-[18px] h-[18px]" />
                                        </button>
                                        <button className="w-8 h-8 text-gray-400 hover:text-gray-600 rounded-full flex items-center justify-center transition-colors hover:bg-gray-50">
                                            <Zap className="w-[18px] h-[18px]" />
                                        </button>
                                        <button className="w-8 h-8 text-gray-400 hover:text-gray-600 rounded-full flex items-center justify-center transition-colors hover:bg-gray-50">
                                            <Globe className="w-[18px] h-[18px]" />
                                        </button>
                                        <button
                                            onClick={() => setShowModelPicker(!showModelPicker)}
                                            className="w-8 h-8 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center hover:bg-blue-100 transition-colors"
                                        >
                                            <Box className="w-[18px] h-[18px]" />
                                        </button>
                                        <button
                                            onClick={handleSubmit}
                                            disabled={!prompt.trim() || isLoading}
                                            className="w-8 h-8 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-100 disabled:cursor-not-allowed rounded-full flex items-center justify-center transition-colors"
                                        >
                                            {isLoading ? <div className="w-3 h-3 border-2 border-gray-400/30 border-t-gray-600 rounded-full animate-spin" /> : <ArrowUp className="w-[18px] h-[18px] text-gray-600" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Model Picker Popup */}
                            <AnimatePresence>
                                {showModelPicker && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-[320px] bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50"
                                    >
                                        {/* Header */}
                                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                                            <span className="font-semibold text-gray-900">Models</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-gray-500">Auto</span>
                                                <button
                                                    onClick={() => setAutoMode(!autoMode)}
                                                    className={`w-10 h-5 rounded-full transition-colors ${autoMode ? 'bg-blue-500' : 'bg-gray-200'}`}
                                                >
                                                    <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${autoMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Tabs */}
                                        <div className="flex border-b border-gray-100">
                                            {(['Image', 'Video', '3D'] as const).map((tab) => (
                                                <button
                                                    key={tab}
                                                    onClick={() => setModelTab(tab)}
                                                    className={`flex-1 py-2.5 text-sm font-medium transition-colors ${modelTab === tab
                                                        ? 'text-gray-900 border-b-2 border-gray-900'
                                                        : 'text-gray-400 hover:text-gray-600'
                                                        }`}
                                                >
                                                    {tab}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Model List */}
                                        <div className="p-2">
                                            <p className="text-xs text-gray-400 px-2 py-1">{modelTab}</p>
                                            {MODELS[modelTab].map((model) => (
                                                <button
                                                    key={model.id}
                                                    onClick={() => {
                                                        setSelectedModel(model)
                                                        setShowModelPicker(false)
                                                    }}
                                                    className={`w-full px-3 py-3 rounded-lg text-left hover:bg-gray-50 flex items-start gap-3 transition-colors ${selectedModel.id === model.id ? 'bg-gray-50' : ''
                                                        }`}
                                                >
                                                    <span className="text-xl mt-0.5">{model.icon}</span>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between">
                                                            <span className="font-medium text-gray-900">{model.name}</span>
                                                            {selectedModel.id === model.id && (
                                                                <Check className="w-4 h-4 text-blue-500" />
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-400 mt-0.5">{model.desc}</p>
                                                        <p className="text-xs text-gray-300 mt-1">{model.time}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Category Chips */}
                        <div className="flex items-center justify-center gap-2 mt-5">
                            {CATEGORIES.map((cat) => {
                                const IconComponent = cat.icon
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
                                        <span>{cat.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </motion.div>
                </div>

                {/* Recent Projects Section */}
                <section className="px-8 pb-8">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900">最近项目</h2>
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
                            <span className="text-xs font-medium text-gray-900">新建项目</span>
                        </div>

                        {/* Project List */}
                        {recentProjects.slice(0, 4).map((project) => (
                            <Link href={`/canvas/${project.id}`} key={project.id} className="block group">
                                <div className="aspect-[4/3] bg-white rounded-xl overflow-hidden border border-gray-200 hover:shadow-lg transition-all relative">
                                    {/* Preview */}
                                    {project.thumbnail ? (
                                        <div className="w-full h-full bg-white flex items-center justify-center p-2">
                                            <img
                                                src={project.thumbnail}
                                                alt={project.title}
                                                className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-50 text-3xl group-hover:scale-105 transition-transform">
                                            📄
                                        </div>
                                    )}
                                </div>
                                <h3 className="font-medium text-gray-900 text-xs truncate mt-2">{project.title}</h3>
                                <p className="text-[10px] text-gray-400 mt-0.5">
                                    更新于 {new Date(project.updatedAt).toLocaleDateString('zh-CN')}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Inspiration Section */}
                <section className="px-8 pb-12">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900">灵感发现</h2>
                    </div>
                    
                    {/* Category Tabs */}
                    <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2">
                        {['全部', '品牌设计', '海报与广告', '插画', 'UI设计', '角色设计', '影片与分镜', '产品设计', '建筑设计'].map((category, index) => (
                            <button
                                key={category}
                                className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
                                    index === 0
                                        ? 'bg-gray-900 text-white font-medium'
                                        : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                                }`}
                            >
                                {category}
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

function SidebarIcon({ icon: Icon, label, active }: { icon: any; label: string; active?: boolean }) {
    return (
        <button
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors group relative
        ${active ? 'bg-white text-gray-900' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'}
      `}
            title={label}
        >
            <Icon className="w-[22px] h-[22px]" />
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
