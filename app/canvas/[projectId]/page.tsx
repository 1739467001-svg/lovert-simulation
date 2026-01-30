"use client"

import { TopBar } from "@/components/editor/top-bar"
import { LeftToolbar } from "@/components/editor/left-toolbar"
import { RightSidebar } from "@/components/editor/right-sidebar"
import { ChatCanvas } from "@/components/editor"
import { ZoomControls } from "@/components/editor/zoom-controls"
import { ContextToolbar } from "@/components/editor/context-toolbar"
import { QuickActionsPanel } from "@/components/editor/quick-actions-panel"
import { useParams } from "next/navigation"
import { useEffect } from "react"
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

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-[#F5F5F5]">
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

                {/* Left Toolbar - Floating vertically centered or fixed position */}
                <div className="absolute left-6 top-24 bottom-6 w-16 pointer-events-auto flex flex-col justify-center">
                    <LeftToolbar />
                </div>

                {/* Zoom Controls - Top Right (Lovart style) */}
                <div
                    className="absolute top-4 z-40 pointer-events-auto transition-all duration-300 ease-in-out flex items-center gap-2"
                    style={{ right: expandSidebar ? '432px' : '16px' }}
                >
                    <ZoomControls />
                    <button
                        className="h-10 w-10 rounded-full bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)] flex items-center justify-center text-gray-900"
                        aria-label="AI"
                    >
                        <svg
                            className="w-6 h-6"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Right Sidebar - Handles its own fixed positioning, but we render it here */}
            {/* Note: RightSidebar uses z-40 and fixed, it will sit on top of everything */}
            <RightSidebar projectId={projectId} />
        </div>
    )
}
