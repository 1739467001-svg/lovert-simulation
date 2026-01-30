"use client"

import { ReactNode } from 'react'

interface TooltipProps {
    children: ReactNode
    content: string
    side?: 'top' | 'bottom' | 'left' | 'right'
}

export function Tooltip({ children, content, side = 'bottom' }: TooltipProps) {
    return (
        <div className="group relative inline-block">
            {children}
            <div className={`
                absolute z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded
                opacity-0 invisible group-hover:opacity-100 group-hover:visible
                transition-all duration-200 pointer-events-none whitespace-nowrap
                ${side === 'top' ? 'bottom-full left-1/2 -translate-x-1/2 mb-2' : ''}
                ${side === 'bottom' ? 'top-full left-1/2 -translate-x-1/2 mt-2' : ''}
                ${side === 'left' ? 'right-full top-1/2 -translate-y-1/2 mr-2' : ''}
                ${side === 'right' ? 'left-full top-1/2 -translate-y-1/2 ml-2' : ''}
            `}>
                {content}
                <div className={`
                    absolute w-0 h-0 border-4 border-transparent
                    ${side === 'top' ? 'top-full left-1/2 -translate-x-1/2 border-t-gray-900' : ''}
                    ${side === 'bottom' ? 'bottom-full left-1/2 -translate-x-1/2 border-b-gray-900' : ''}
                    ${side === 'left' ? 'left-full top-1/2 -translate-y-1/2 border-l-gray-900' : ''}
                    ${side === 'right' ? 'right-full top-1/2 -translate-y-1/2 border-r-gray-900' : ''}
                `} />
            </div>
        </div>
    )
}
