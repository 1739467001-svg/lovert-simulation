"use client"

import React, { useEffect, useRef } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import {
    Copy,
    Clipboard,
    ChevronUp,
    ChevronDown,
    ChevronsUp,
    ChevronsDown,
    Send,
    Group,
    EyeOff,
    Lock,
    Download,
    Trash2
} from 'lucide-react'

interface ContextMenuProps {
    x: number
    y: number
    onClose: () => void
}

export function ContextMenu({ x, y, onClose }: ContextMenuProps) {
    const {
        selectedIds,
        removeLayer,
        duplicateLayer,
        moveUp,
        moveDown,
        bringToFront,
        sendToBack,
        toggleLock,
        toggleVisibility
    } = useCanvasStore()
    const menuRef = useRef<HTMLDivElement>(null)

    const selectedId = selectedIds[0]

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose()
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [onClose])

    if (selectedIds.length === 0) return null

    return (
        <div
            ref={menuRef}
            className="fixed z-[100] bg-white rounded-xl shadow-2xl border border-gray-100 py-1.5 w-56 animate-in fade-in zoom-in-95 duration-100"
            style={{ top: y, left: x }}
        >
            <MenuItem
                icon={Copy}
                label="复制"
                shortcut="⌘ C"
                onClick={() => { duplicateLayer(selectedId); onClose(); }}
            />
            <MenuItem
                icon={Clipboard}
                label="粘贴"
                shortcut="⌘ V"
                onClick={() => { /* Implement global paste? */ onClose(); }}
            />

            <MenuSeparator />

            <MenuItem
                icon={ChevronUp}
                label="上移一层"
                shortcut="⌘ ]"
                onClick={() => { moveUp(selectedId); onClose(); }}
            />
            <MenuItem
                icon={ChevronDown}
                label="下移一层"
                shortcut="⌘ ["
                onClick={() => { moveDown(selectedId); onClose(); }}
            />
            <MenuItem
                icon={ChevronsUp}
                label="移动至顶层"
                shortcut="]"
                onClick={() => { bringToFront(selectedId); onClose(); }}
            />
            <MenuItem
                icon={ChevronsDown}
                label="移动至底层"
                shortcut="["
                onClick={() => { sendToBack(selectedId); onClose(); }}
            />

            <MenuSeparator />

            <MenuItem
                icon={Send}
                label="发送至对话"
                shortcut="⌘ ↵"
                onClick={() => { /* Implement send to chat */ onClose(); }}
            />
            <MenuItem
                icon={Group}
                label="创建编组"
                shortcut="⌘ G"
                onClick={() => { onClose(); }}
            />

            <MenuSeparator />

            <MenuItem
                icon={EyeOff}
                label="显示/隐藏"
                shortcut="⇧ ⌘ H"
                onClick={() => { toggleVisibility(selectedId); onClose(); }}
            />
            <MenuItem
                icon={Lock}
                label="锁定/解锁"
                shortcut="⇧ ⌘ L"
                onClick={() => { toggleLock(selectedId); onClose(); }}
            />

            <div className="relative group/submenu">
                <MenuItem
                    icon={Download}
                    label="导出"
                    hasSubmenu
                    onClick={() => { }}
                />
                <div className="hidden group-hover/submenu:block absolute left-full top-0 ml-0.5 bg-white rounded-xl shadow-xl border border-gray-100 py-1 w-24">
                    <MenuItem label="PNG" onClick={() => { onClose(); }} />
                    <MenuItem label="JPG" onClick={() => { onClose(); }} />
                    <MenuItem label="SVG" onClick={() => { onClose(); }} />
                </div>
            </div>

            <MenuSeparator />

            <MenuItem
                icon={Trash2}
                label="删除"
                variant="danger"
                onClick={() => { removeLayer(selectedId); onClose(); }}
            />
        </div>
    )
}

function MenuItem({
    icon: Icon,
    label,
    shortcut,
    onClick,
    variant = 'default',
    hasSubmenu = false
}: {
    icon?: any,
    label: string,
    shortcut?: string,
    onClick: () => void,
    variant?: 'default' | 'danger',
    hasSubmenu?: boolean
}) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-sm transition-colors
                ${variant === 'danger' ? 'text-red-500 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'}`}
        >
            <div className="flex items-center gap-2.5">
                {Icon && <Icon className="w-4 h-4 opacity-70" />}
                <span className={Icon ? "" : "ml-6"}>{label}</span>
            </div>
            <div className="flex items-center gap-1">
                {shortcut && <span className="text-[10px] text-gray-400 font-medium tracking-tighter">{shortcut}</span>}
                {hasSubmenu && <span className="text-[10px] text-gray-400 opacity-50 ml-1">▶</span>}
            </div>
        </button>
    )
}

function MenuSeparator() {
    return <div className="h-px bg-gray-100 my-1 mx-2" />
}
