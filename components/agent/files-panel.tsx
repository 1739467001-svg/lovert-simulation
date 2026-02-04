"use client"

import { X, FolderOpen, Image, Video, Box, Download, Trash2, Loader2 } from 'lucide-react'
import { useAgentStore } from '@/lib/store/agent-store'
import { useState, useEffect } from 'react'

interface GeneratedFile {
    id: string
    fileType: 'image' | 'video' | '3d' | 'audio'
    fileUrl: string
    fileName?: string
    fileSize?: number
    width?: number
    height?: number
    duration?: number
    thumbnail?: string
    prompt?: string
    model?: string
    agent?: string
    metadata?: any
    createdAt: string
}

interface FilesPanelProps {
    projectId: string
}

export function FilesPanel({ projectId }: FilesPanelProps) {
    const { showFiles, toggleFiles } = useAgentStore()
    const [files, setFiles] = useState<GeneratedFile[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [filterType, setFilterType] = useState<'all' | 'image' | 'video' | '3d'>('all')

    // 加载文件列表
    useEffect(() => {
        if (showFiles && projectId) {
            loadFiles()
        }
    }, [showFiles, projectId])

    const loadFiles = async () => {
        setIsLoading(true)
        try {
            const url = filterType === 'all'
                ? `/api/files?projectId=${projectId}`
                : `/api/files?projectId=${projectId}&fileType=${filterType}`

            const response = await fetch(url)
            if (response.ok) {
                const data = await response.json()
                setFiles(data)
            }
        } catch (error) {
            console.error('Failed to load files:', error)
        } finally {
            setIsLoading(false)
        }
    }

    // 删除文件
    const handleDelete = async (fileId: string) => {
        if (!confirm('确定要删除这个文件吗？')) return

        try {
            const response = await fetch(`/api/files?fileId=${fileId}`, {
                method: 'DELETE'
            })
            if (response.ok) {
                setFiles(files.filter(f => f.id !== fileId))
            }
        } catch (error) {
            console.error('Failed to delete file:', error)
        }
    }

    // 下载文件
    const handleDownload = async (url: string, filename: string) => {
        try {
            // For external URLs that might not have CORS headers, use a more direct method
            // If it's a known problematic domain or we want to be safe, use the proxy
            const downloadUrl = url.startsWith('http') && !url.includes(window.location.host)
                ? `/api/image-proxy?url=${encodeURIComponent(url)}`
                : url;

            const response = await fetch(downloadUrl)
            if (!response.ok) throw new Error('Fetch failed')

            const blob = await response.blob()
            const link = document.createElement('a')
            link.href = URL.createObjectURL(blob)
            link.download = filename
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(link.href)
        } catch (error) {
            console.error('Download failed:', error)
            // Fallback: Try opening in a new tab if blob download fails
            window.open(url, '_blank')
        }
    }

    // 格式化文件大小
    const formatFileSize = (bytes?: number) => {
        if (!bytes) return '-'
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    // 格式化时间
    const formatTime = (dateString: string) => {
        const date = new Date(dateString)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffMins = Math.floor(diffMs / 60000)
        const diffHours = Math.floor(diffMs / 3600000)
        const diffDays = Math.floor(diffMs / 86400000)

        if (diffMins < 1) return '刚刚'
        if (diffMins < 60) return `${diffMins}分钟前`
        if (diffHours < 24) return `${diffHours}小时前`
        if (diffDays < 7) return `${diffDays}天前`
        return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
    }

    // 获取文件图标
    const getFileIcon = (type: string) => {
        switch (type) {
            case 'image': return <Image className="w-4 h-4" />
            case 'video': return <Video className="w-4 h-4" />
            case '3d': return <Box className="w-4 h-4" />
            default: return <FolderOpen className="w-4 h-4" />
        }
    }

    if (!showFiles) return null

    const filteredFiles = filterType === 'all'
        ? files
        : files.filter(f => f.fileType === filterType)

    return (
        <>
            <div
                className="fixed inset-0 z-40"
                onClick={toggleFiles}
            />
            <div className="absolute top-12 right-4 w-[360px] bg-white rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 z-50 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <h3 className="font-semibold text-sm text-gray-900">已生成文件</h3>
                    <button
                        onClick={toggleFiles}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1 px-4 py-3 border-b border-gray-100">
                    <button
                        onClick={() => setFilterType('all')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${filterType === 'all'
                                ? 'bg-gray-900 text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        全部
                    </button>
                    <button
                        onClick={() => setFilterType('image')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${filterType === 'image'
                                ? 'bg-gray-900 text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        图片
                    </button>
                    <button
                        onClick={() => setFilterType('video')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${filterType === 'video'
                                ? 'bg-gray-900 text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        视频
                    </button>
                    <button
                        onClick={() => setFilterType('3d')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${filterType === '3d'
                                ? 'bg-gray-900 text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        3D
                    </button>
                </div>

                {/* File List */}
                <div className="max-h-[500px] overflow-y-auto">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-16">
                            <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
                        </div>
                    ) : filteredFiles.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 px-4">
                            <FolderOpen className="w-12 h-12 text-gray-300 mb-3" />
                            <p className="text-sm text-gray-400">暂无文件</p>
                        </div>
                    ) : (
                        <div className="p-3 space-y-2">
                            {filteredFiles.map((file) => (
                                <div
                                    key={file.id}
                                    className="group relative bg-white border border-gray-200 rounded-lg p-3 hover:border-gray-300 hover:shadow-sm transition-all"
                                >
                                    {/* Thumbnail */}
                                    <div className="flex items-start gap-3">
                                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center">
                                            {file.fileType === 'image' ? (
                                                <img
                                                    src={file.fileUrl}
                                                    alt="preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : file.fileType === 'video' && file.thumbnail ? (
                                                <img
                                                    src={file.thumbnail}
                                                    alt="preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="text-gray-400">
                                                    {getFileIcon(file.fileType)}
                                                </div>
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2 mb-1">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-gray-400">
                                                        {getFileIcon(file.fileType)}
                                                    </span>
                                                    <span className="text-xs font-medium text-gray-900 capitalize">
                                                        {file.fileType}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] text-gray-400 shrink-0">
                                                    {formatTime(file.createdAt)}
                                                </span>
                                            </div>

                                            {file.prompt && (
                                                <p className="text-xs text-gray-600 line-clamp-2 mb-2">
                                                    {file.prompt}
                                                </p>
                                            )}

                                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                                                {file.model && (
                                                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">
                                                        {file.model.split('-')[0]}
                                                    </span>
                                                )}
                                                {file.width && file.height && (
                                                    <span>{file.width}×{file.height}</span>
                                                )}
                                                {file.fileSize && (
                                                    <span>{formatFileSize(file.fileSize)}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => handleDownload(
                                                file.fileUrl,
                                                `lovart-${file.fileType}-${file.id}.${file.fileType === 'video' ? 'mp4' : file.fileType === '3d' ? 'glb' : 'png'}`
                                            )}
                                            className="w-6 h-6 flex items-center justify-center bg-white hover:bg-gray-100 text-gray-600 rounded shadow-sm transition-colors"
                                            title="下载"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(file.id)}
                                            className="w-6 h-6 flex items-center justify-center bg-white hover:bg-red-50 text-gray-600 hover:text-red-600 rounded shadow-sm transition-colors"
                                            title="删除"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer Stats */}
                {!isLoading && files.length > 0 && (
                    <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>共 {files.length} 个文件</span>
                            <button
                                onClick={loadFiles}
                                className="text-blue-600 hover:text-blue-700 font-medium"
                            >
                                刷新
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </>
    )
}
