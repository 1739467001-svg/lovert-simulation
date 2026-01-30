"use client"

import * as React from "react"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"

interface ModalProps {
    isOpen: boolean
    onClose: () => void
    children: React.ReactNode
    title?: string
    variant?: 'dark' | 'light'
    className?: string
}

export function Modal({ isOpen, onClose, children, title, variant = 'dark', className = '' }: ModalProps) {
    if (!isOpen) return null

    const isDark = variant === 'dark'

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
                    />
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className={`relative w-full max-w-lg rounded-2xl p-6 shadow-2xl ${isDark
                                    ? 'bg-[#121212] border border-white/10'
                                    : 'bg-white border border-gray-100'
                                } ${className}`}
                        >
                            <div className="flex items-center justify-between mb-4">
                                {title && (
                                    <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {title}
                                    </h2>
                                )}
                                <button
                                    onClick={onClose}
                                    className={`rounded-full p-2 transition-colors ${isDark
                                            ? 'hover:bg-white/10 text-gray-400'
                                            : 'hover:bg-gray-100 text-gray-500'
                                        }`}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            {children}
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    )
}
