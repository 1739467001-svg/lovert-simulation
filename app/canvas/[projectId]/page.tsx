"use client"

import { TopBar } from "@/components/editor/top-bar"
import { LeftToolbar } from "@/components/editor/left-toolbar"
import { RightSidebar } from "@/components/editor/right-sidebar"
import { ChatCanvas } from "@/components/editor"
import { ContextToolbar } from "@/components/editor/context-toolbar"
import { QuickActionsPanel } from "@/components/editor/quick-actions-panel"
import { KeyboardShortcutsPanel } from "@/components/editor/keyboard-shortcuts-panel"
import { LayerPanel } from "@/components/editor/layer-panel"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useAgentStore } from "@/lib/store/agent-store"
import { useI18n } from "@/lib/i18n"

// HMR-safe tracking: Use window object to persist initialization state across HMR
declare global {
    interface Window {
        __CANVAS_INITIALIZED_PROJECT_ID__?: string
    }
}

export default function CanvasPage() {
    const { t } = useI18n()
    const params = useParams()
    const projectId = params?.projectId as string

    const { initialize, setProjectId } = useCanvasStore()
    const { expandSidebar } = useAgentStore()

    useEffect(() => {
        if (!projectId) return

        // HMR-safe: Use window object to track which projectId has been initialized
        // This prevents re-initialization when HMR reloads the module
        if (typeof window !== 'undefined' && window.__CANVAS_INITIALIZED_PROJECT_ID__ === projectId) {
            return
        }

        // Mark as initialized BEFORE any async work
        if (typeof window !== 'undefined') {
            window.__CANVAS_INITIALIZED_PROJECT_ID__ = projectId
        }
        setProjectId(projectId)

        const fetchProject = async () => {
            try {
                const res = await fetch(`/api/projects/${projectId}`)
                if (res.ok) {
                    const data = await res.json()
                    if (data.content) {
                        try {
                            const parsed = JSON.parse(data.content)
                            // Only initialize if we have a valid layer array
                            if (Array.isArray(parsed)) {
                                initialize(parsed)
                            }
                        } catch (e) {
                            console.error("Failed to parse project content:", e)
                        }
                    }
                }
            } catch (err) {
                console.error("Failed to fetch project:", err)
            }
        }

        fetchProject()
    }, [projectId, initialize, setProjectId])

    const [isLayerPanelOpen, setIsLayerPanelOpen] = useState(false)

    return (
        <div className="flex w-screen h-screen overflow-hidden bg-[#F5F5F5]">
            {/* Layer Panel - Slides in from left, pushes content */}
            <div
                style={{ 
                    width: isLayerPanelOpen ? 260 : 0,
                }}
                className="flex-none h-full z-40 bg-white border-r border-gray-200 transition-all duration-300 ease-in-out overflow-hidden"
            >
                <div className="w-[260px] h-full">
                    <LayerPanel isOpen={isLayerPanelOpen} onClose={() => setIsLayerPanelOpen(false)} />
                </div>
            </div>

            {/* Main Content Area - Gets pushed right when layer panel opens */}
            <div className="flex-1 relative h-full min-w-0 transition-all duration-300 ease-in-out">
                {/* Left Toolbar - Floating, always visible */}
                <div className="absolute left-4 top-1/2 -translate-y-1/2 z-50 pointer-events-none">
                    <LeftToolbar
                        isLayersOpen={isLayerPanelOpen}
                        onToggleLayers={() => setIsLayerPanelOpen(!isLayerPanelOpen)}
                    />
                </div>
                {/* Canvas Layers - Background */}
                <div className="absolute inset-0 z-0">
                    <ChatCanvas imageUrl={null} />
                </div>

                {/* UI Overlays - Pointer events managed to allow click-through to canvas */}
                <div className="absolute inset-0 z-10 pointer-events-none">
                    {/* Top Bar */}
                    <div className="absolute top-4 left-4 right-4 h-14 pointer-events-auto">
                        <TopBar />
                    </div>

                    {/* Removed: Zoom Controls now in TopBar */}
                </div>

                {/* Right Sidebar - Handles its own fixed positioning, but we usually want it to squeeze too? 
                    For now keeping it as is, or moving it outside if it's fixed.
                    The original code had it at the end. 
                    If it's fixed right-0, it overlays.
                */}
                <RightSidebar projectId={projectId} />

                {/* Keyboard Shortcuts Panel - Floating button */}
                <KeyboardShortcutsPanel />

                {/* Layer Toggle Button - Bottom Left */}
                <button
                    onClick={() => setIsLayerPanelOpen(!isLayerPanelOpen)}
                    className={`fixed left-6 bottom-6 w-12 h-12 rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.08)] flex items-center justify-center transition-all z-50 group hover:scale-105
                        ${isLayerPanelOpen ? 'bg-black text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}
                    `}
                    title={t('canvas.layers')}
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                        <polyline points="2 17 12 22 22 17"></polyline>
                        <polyline points="2 12 12 17 22 12"></polyline>
                    </svg>
                    
                    {/* Tooltip */}
                    <span className="absolute left-full ml-3 bg-black text-white text-xs px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl">
                        {t('canvas.layerPanel')}
                    </span>
                </button>
            </div>
        </div>
    )
}
