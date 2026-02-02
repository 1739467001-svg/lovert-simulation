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

// HMR-safe tracking: Use window object to persist initialization state across HMR
declare global {
    interface Window {
        __CANVAS_INITIALIZED_PROJECT_ID__?: string
    }
}

export default function CanvasPage() {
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
            {/* Left Toolbar - Floating (visual only, still occupies space for now to avoid layout shift issues with LayerPanel) 
                Actually, let's make it transparent so the child can define its own shape. 
            */}
            <div className="flex-none z-50 h-full pointer-events-none">
                <LeftToolbar
                    isLayersOpen={isLayerPanelOpen}
                    onToggleLayers={() => setIsLayerPanelOpen(!isLayerPanelOpen)}
                />
            </div>

            {/* Layer Panel - Collapsible Column */}
            <div
                style={{ width: isLayerPanelOpen ? 240 : 0, opacity: isLayerPanelOpen ? 1 : 0 }}
                className={`flex-none h-full z-40 bg-white border-r transition-all duration-300 ease-in-out overflow-hidden`}
            >
                <div className="w-[240px] h-full">
                    <LayerPanel isOpen={isLayerPanelOpen} onClose={() => setIsLayerPanelOpen(false)} />
                </div>
            </div>

            {/* Main Content Area (Canvas + Overlays) */}
            <div className="flex-1 relative h-full min-w-0">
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
            </div>
        </div>
    )
}
