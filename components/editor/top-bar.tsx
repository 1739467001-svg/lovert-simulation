"use client"

import { useRef, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
    ArrowLeft,
    Share2,
    Settings,
    MonitorPlay,
    ChevronDown,
    MousePointer2,
    Home,
    FolderOpen,
    Plus,
    Trash2,
    Image as ImageIcon,
    Undo2,
    Redo2,
    Copy,
    LayoutGrid,
    ZoomIn,
    ZoomOut
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useAgentStore } from "@/lib/store/agent-store"
import { Modal } from "@/components/ui/modal"
import { Input } from "@/components/ui/input"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuShortcut,
} from "@/components/ui/dropdown-menu"

export function TopBar() {
    const router = useRouter()
    const { zoom, setZoom, duplicateLayer, selectedIds, addLayer, projectId } = useCanvasStore()
    const { expandSidebar, setSidebarExpanded } = useAgentStore()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [projectName, setProjectName] = useState("Untitled")
    const [isEditing, setIsEditing] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    // New Project Modal State
    const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false)
    const [newProjectTitle, setNewProjectTitle] = useState("")
    const [isCreatingProject, setIsCreatingProject] = useState(false)

    // Placeholder handlers for now
    // 撤销/重做历史记录
    const [history, setHistory] = useState<any[]>([])
    const [historyIndex, setHistoryIndex] = useState(-1)

    const handleUndo = () => {
        if (historyIndex > 0) {
            setHistoryIndex(historyIndex - 1)
            // TODO: 恢复历史状态
            console.log("撤销")
        }
    }

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            setHistoryIndex(historyIndex + 1)
            // TODO: 恢复历史状态
            console.log("重做")
        }
    }

    const handleDeleteProject = async () => {
        if (!projectId) return

        const confirmed = confirm('确定要删除当前项目吗？此操作无法撤销。')
        if (!confirmed) return

        try {
            await fetch(`/api/projects/${projectId}`, {
                method: 'DELETE'
            })
            router.push('/home')
        } catch (error) {
            console.error("删除项目失败:", error)
        }
    }

    const handleNewProject = () => {
        setNewProjectTitle("")
        setIsNewProjectModalOpen(true)
    }

    const handleConfirmCreate = async () => {
        if (!newProjectTitle.trim()) return

        setIsCreatingProject(true)
        try {
            const response = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: newProjectTitle.trim() })
            })
            const data = await response.json()
            if (data.id) {
                // Open in new tab
                window.open(`/canvas/${data.id}`, '_blank')
                setIsNewProjectModalOpen(false)
            }
        } catch (error) {
            console.error("创建项目失败:", error)
        } finally {
            setIsCreatingProject(false)
        }
    }

    // Updated image upload handler
    const handleImportImage = () => {
        fileInputRef.current?.click()
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Simple file upload logic (similar to sidebar)
        const url = URL.createObjectURL(file)
        addLayer({
            type: 'image',
            name: `导入图片 ${new Date().toLocaleTimeString()}`,
            x: 100,
            y: 100,
            width: 300,
            height: 300,
            src: url,
            rotation: 0,
            scaleX: 1,
            scaleY: 1
        })
        e.target.value = '' // Reset
    }

    // Fetch project title on load
    useEffect(() => {
        if (projectId) {
            fetch(`/api/projects/${projectId}`)
                .then(res => res.json())
                .then(data => {
                    if (data.title) {
                        setProjectName(data.title)
                    }
                })
                .catch(err => console.error("Failed to fetch project title:", err))
        }
    }, [projectId])

    const saveProjectName = async () => {
        if (!projectId) return
        try {
            await fetch(`/api/projects/${projectId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: projectName })
            })
        } catch (error) {
            console.error("Failed to save project name:", error)
        }
    }

    const handleRename = async (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            await saveProjectName()
            setIsEditing(false)
        }
    }

    const handleBlur = async () => {
        await saveProjectName()
        setIsEditing(false)
    }

    // Auto-focus input when editing starts
    useEffect(() => {
        if (isEditing) {
            inputRef.current?.focus()
        }
    }, [isEditing])

    const handleShowAllImages = () => console.log("Show All Images")

    return (
        <header className="h-full flex items-center justify-between px-4 pointer-events-auto">
            {/* Hidden Input for Import */}
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileChange}
            />

            {/* Left */}
            <div className="flex items-center gap-4">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-gray-600 hover:bg-gray-100">
                            <div className="flex flex-col gap-1 w-4">
                                <div className="h-0.5 w-full bg-current rounded-full" />
                                <div className="h-0.5 w-full bg-current rounded-full" />
                                <div className="h-0.5 w-full bg-current rounded-full" />
                            </div>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-60 ml-2" align="start" sideOffset={8}>
                        <DropdownMenuItem onClick={() => router.push('/home')}>
                            <span className="flex items-center gap-2">
                                <Home className="w-4 h-4" />
                                <span className="text-xs">主页</span>
                            </span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => window.open('/projects', '_blank')}>
                            <span className="flex items-center gap-2">
                                <FolderOpen className="w-4 h-4" />
                                <span className="text-xs">项目库</span>
                            </span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleNewProject}>
                            <span className="flex items-center gap-2">
                                <Plus className="w-4 h-4" />
                                <span className="text-xs">新建项目</span>
                            </span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleDeleteProject} className="text-red-600 focus:text-red-600 focus:bg-red-50">
                            <span className="flex items-center gap-2">
                                <Trash2 className="w-4 h-4" />
                                <span className="text-xs">删除当前项目</span>
                            </span>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem onClick={handleImportImage}>
                            <span className="flex items-center gap-2">
                                <ImageIcon className="w-4 h-4" />
                                <span className="text-xs">导入图片</span>
                            </span>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem onClick={handleUndo} disabled={historyIndex <= 0}>
                            <span className="flex items-center gap-2 flex-1">
                                <Undo2 className="w-4 h-4" />
                                <span className="text-xs">撤销</span>
                            </span>
                            <DropdownMenuShortcut>⌘ Z</DropdownMenuShortcut>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleRedo} disabled={historyIndex >= history.length - 1}>
                            <span className="flex items-center gap-2 flex-1">
                                <Redo2 className="w-4 h-4" />
                                <span className="text-xs">重做</span>
                            </span>
                            <DropdownMenuShortcut>⌘ ⇧ Z</DropdownMenuShortcut>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => selectedIds.length > 0 && duplicateLayer(selectedIds[0])}>
                            <span className="flex items-center gap-2 flex-1">
                                <Copy className="w-4 h-4" />
                                <span className="text-xs">复制对象</span>
                            </span>
                            <DropdownMenuShortcut>⌘ D</DropdownMenuShortcut>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem onClick={handleShowAllImages}>
                            <span className="flex items-center gap-2 flex-1">
                                <LayoutGrid className="w-4 h-4" />
                                <span className="text-xs">显示所有图片</span>
                            </span>
                            <DropdownMenuShortcut>⇧ 1</DropdownMenuShortcut>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setZoom(Math.min(zoom + 0.1, 5))}>
                            <span className="flex items-center gap-2 flex-1">
                                <ZoomIn className="w-4 h-4" />
                                <span className="text-xs">放大</span>
                            </span>
                            <DropdownMenuShortcut>⌘ +</DropdownMenuShortcut>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setZoom(Math.max(zoom - 0.1, 0.1))}>
                            <span className="flex items-center gap-2 flex-1">
                                <ZoomOut className="w-4 h-4" />
                                <span className="text-xs">缩小</span>
                            </span>
                            <DropdownMenuShortcut>⌘ -</DropdownMenuShortcut>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                {isEditing ? (
                    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-blue-500 bg-white shadow-sm">
                        <input
                            ref={inputRef}
                            value={projectName}
                            onChange={(e) => setProjectName(e.target.value)}
                            onKeyDown={handleRename}
                            onBlur={handleBlur}
                            className="text-sm font-semibold text-gray-900 bg-transparent outline-none min-w-[60px] max-w-[200px]"
                        />
                    </div>
                ) : (
                    <div
                        className="flex items-center gap-2 hover:bg-gray-100/50 px-2 py-1.5 rounded-lg cursor-pointer transition-colors group select-none"
                        onClick={() => setIsEditing(true)}
                    >
                        <span className="text-sm font-semibold text-gray-900 group-hover:text-black">{projectName}</span>
                    </div>
                )}
            </div>

            {/* Right - Zoom Controls + AI Button */}
            <div
                className="flex items-center gap-3 transition-all duration-300"
                style={{
                    marginRight: expandSidebar ? '416px' : '0px'
                }}
            >
                {/* Zoom Controls - Always visible */}
                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-2 py-1.5 shadow-sm">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                        onClick={() => setZoom(Math.max(0.1, zoom / 1.2))}
                    >
                        <span className="text-base font-medium">−</span>
                    </Button>
                    <span className="text-xs font-medium text-gray-700 min-w-[45px] text-center">
                        {Math.round(zoom * 100)}%
                    </span>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                        onClick={() => setZoom(Math.min(5, zoom * 1.2))}
                    >
                        <span className="text-base font-medium">+</span>
                    </Button>
                </div>

                {/* AI Toggle Button - Only visible when sidebar is closed */}
                {!expandSidebar && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                        onClick={() => setSidebarExpanded(true)}
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                        </svg>
                    </Button>
                )}
            </div>

            {/* New Project Modal */}
            <Modal
                isOpen={isNewProjectModalOpen}
                onClose={() => setIsNewProjectModalOpen(false)}
                title="新建项目"
                variant="light"
                className="max-w-md"
            >
                <div className="flex flex-col gap-4 mt-2">
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium text-gray-700">项目名称</label>
                        <Input
                            value={newProjectTitle}
                            onChange={(e) => setNewProjectTitle(e.target.value)}
                            placeholder="请输入项目名称"
                            className="bg-gray-50 border-gray-200 text-gray-900 focus:bg-white transition-colors"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleConfirmCreate()
                            }}
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-end gap-2 mt-2">
                        <Button
                            variant="ghost"
                            onClick={() => setIsNewProjectModalOpen(false)}
                            className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                        >
                            取消
                        </Button>
                        <Button
                            onClick={handleConfirmCreate}
                            disabled={!newProjectTitle.trim() || isCreatingProject}
                            className="bg-black text-white hover:bg-gray-800"
                        >
                            {isCreatingProject ? '创建中...' : '创建'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </header>
    )
}

