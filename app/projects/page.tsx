"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import {
    Plus,
    Home,
    FileText,
    User,
    HelpCircle,
    Bell,
    ChevronDown,
    Zap,
    Trash2,
    Calendar,
    Search,
    Folder,
    Info
} from "lucide-react"

// Sidebar Icon Component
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

export default function ProjectsPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [projects, setProjects] = useState<any[]>([])
    const [searchQuery, setSearchQuery] = useState("")

    useEffect(() => {
        fetchProjects()
    }, [])

    const fetchProjects = () => {
        fetch('/api/projects')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setProjects(data)
                }
            })
            .catch(err => console.error("Failed to fetch projects:", err))
    }

    const handleCreateProject = async () => {
        if (isLoading) return
        setIsLoading(true)
        try {
            const res = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: 'Untitled Project',
                    content: { prompt: '' },
                    metadata: JSON.stringify({})
                })
            })
            const data = await res.json()
            if (data.id) {
                window.open(`/canvas/${data.id}`, '_blank')
            }
        } catch (error) {
            console.error('Failed to create project:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleDeleteProject = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation() // Prevent opening project
        if (!confirm('Are you sure you want to delete this project?')) return

        try {
            await fetch(`/api/projects/${id}`, { method: 'DELETE' })
            setProjects(prev => prev.filter(p => p.id !== id))
        } catch (error) {
            console.error("Failed to delete project:", error)
        }
    }

    const filteredProjects = projects.filter(p =>
        p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        'Untitled'.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Left Icon Sidebar */}
            <aside className="w-20 bg-transparent flex flex-col items-center justify-center fixed left-0 top-0 bottom-0 z-40 pointer-events-none">
                {/* Navigation Pill - Centered */}
                <div className="bg-white border-[0.5px] border-gray-300 rounded-full py-2 px-2 flex flex-col items-center gap-2 shadow-[0_4px_8px_rgba(0,0,0,0.04)] pointer-events-auto w-[52px]">
                    {/* Main Action Button */}
                    <button
                        onClick={handleCreateProject}
                        disabled={isLoading}
                        className="w-9 h-9 bg-[#141414] hover:bg-black disabled:opacity-50 text-white rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 mb-1">
                        {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus className="w-5 h-5" />}
                    </button>

                    <SidebarIcon icon={Home} label="Home" onClick={() => router.push('/home')} />
                    <SidebarIcon icon={Folder} label="Projects" active />
                    <SidebarIcon icon={User} label="Profile" />
                    <SidebarIcon icon={Info} label="Info" />
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-20 flex flex-col">
                {/* Top Header */}
                <header className="h-16 border-b border-gray-100 flex items-center justify-between px-8 bg-white/50 backdrop-blur-sm sticky top-0 z-30">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                            <span className="text-[#ccff00] font-bold text-sm">L</span>
                        </div>
                        <span className="font-semibold text-gray-900 text-base">Lovart</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative group">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-gray-600 transition-colors" />
                            <input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="搜索项目..."
                                className="pl-9 pr-4 py-1.5 bg-gray-100 border-transparent focus:bg-white focus:border-gray-200 focus:ring-0 rounded-lg text-sm w-64 transition-all"
                            />
                        </div>
                        <div className="w-px h-6 bg-gray-200 mx-1" />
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

                <div className="flex-1 p-8 max-w-[1600px] mx-auto w-full">
                    <div className="flex items-center justify-between mb-8">
                        <h1 className="text-2xl font-bold text-gray-900">项目</h1>
                        <span className="text-sm text-gray-500">共 {filteredProjects.length} 个项目</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                        {/* New Project Card */}
                        <motion.div
                            whileHover={{ y: -2 }}
                            onClick={handleCreateProject}
                            className="aspect-[4/3] bg-gray-50 rounded-2xl cursor-pointer flex flex-col items-center justify-center gap-3 hover:bg-gray-100 transition-colors border border-dashed border-gray-300 hover:border-gray-400 group"
                        >
                            <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Plus className="w-6 h-6 text-gray-600" />
                            </div>
                            <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900">新建项目</span>
                        </motion.div>

                        {/* Project Cards */}
                        {filteredProjects.map((project) => (
                            <motion.div
                                key={project.id}
                                whileHover={{ y: -2 }}
                                onClick={() => window.open(`/canvas/${project.id}`, '_blank')}
                                className="group relative aspect-[4/3] bg-white rounded-2xl shadow-sm border border-gray-100 cursor-pointer overflow-hidden hover:shadow-md transition-all"
                            >
                                {/* Thumbnail */}
                                <div className="absolute inset-0 bg-gray-50 flex items-center justify-center overflow-hidden">
                                    {project.thumbnail ? (
                                        <img src={project.thumbnail} alt={project.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-50 text-gray-300">
                                            <FileText className="w-10 h-10 opacity-20" />
                                        </div>
                                    )}
                                </div>

                                {/* Overlay Gradient */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                                {/* Delete Button - Visible on Hover */}
                                <button
                                    onClick={(e) => handleDeleteProject(e, project.id)}
                                    className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-lg text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 shadow-sm"
                                    title="删除项目"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>

                                {/* Project Info - Bottom */}
                                <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-2 group-hover:translate-y-0 transition-transform">
                                    <h3 className="text-white font-medium truncate mb-1 text-sm drop-shadow-sm">
                                        {project.title || "Untitled"}
                                    </h3>
                                    <div className="flex items-center gap-1.5 text-white/80 text-xs">
                                        <Calendar className="w-3 h-3" />
                                        <span>
                                            {new Date(project.updatedAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>

                                {/* Fallback for non-hover state (clean view) */}
                                <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 group-hover:opacity-0 transition-opacity">
                                    <h3 className="font-medium text-gray-900 truncate text-sm">
                                        {project.title || "Untitled"}
                                    </h3>
                                    <p className="text-xs text-gray-400 mt-1">
                                        更新于 {new Date(project.updatedAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    )
}
