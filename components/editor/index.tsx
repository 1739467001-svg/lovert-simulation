"use client"

import dynamic from 'next/dynamic'

export const ChatCanvas = dynamic(
    () => import('./chat-canvas').then((mod) => mod.ChatCanvas),
    {
        ssr: false,
        loading: () => <div className="w-full h-full bg-gray-100 animate-pulse rounded-lg flex items-center justify-center text-gray-400">Loading Canvas Engine...</div>
    }
)
