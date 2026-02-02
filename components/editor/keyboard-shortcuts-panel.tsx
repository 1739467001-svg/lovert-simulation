"use client"

import { useState, useEffect } from 'react'
import { X, Keyboard } from 'lucide-react'

export function KeyboardShortcutsPanel() {
    const [isOpen, setIsOpen] = useState(false)

    // ESC 键关闭面板
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false)
            }
            // ⌘ / 打开快捷键面板
            if (e.key === '/' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setIsOpen(true)
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen])

    const shortcuts = [
        {
            category: '工具切换',
            items: [
                { key: 'V', description: '选择工具' },
                { key: 'H', description: '手型工具' },
                { key: 'M', description: '标记工具' },
                { key: 'T', description: '文字工具' },
                { key: 'P', description: '铅笔工具' },
                { key: 'A', description: 'AI 图像生成器' },
                { key: 'F', description: '智能画板' },
            ]
        },
        {
            category: '编辑操作',
            items: [
                { key: '⌘ C', description: '复制图层' },
                { key: '⌘ V', description: '粘贴图层' },
                { key: '⌘ D', description: '复制对象' },
                { key: '⌘ G', description: '创建/解散编组' },
                { key: 'Delete', description: '删除选中图层' },
                { key: '⌘ Z', description: '撤销' },
                { key: '⌘ ⇧ Z', description: '重做' },
            ]
        },
        {
            category: '图层顺序',
            items: [
                { key: '⌘ ]', description: '上移一层' },
                { key: '⌘ [', description: '下移一层' },
                { key: ']', description: '移动至顶层' },
                { key: '[', description: '移动至底层' },
            ]
        },
        {
            category: '图层属性',
            items: [
                { key: '⇧ ⌘ H', description: '显示/隐藏' },
                { key: '⇧ ⌘ L', description: '锁定/解锁' },
            ]
        },
        {
            category: '视图操作',
            items: [
                { key: '⌘ +', description: '放大' },
                { key: '⌘ -', description: '缩小' },
                { key: '⌘ 0', description: '重置缩放' },
                { key: '⇧ 1', description: '显示所有图片' },
            ]
        }
    ]

    return (
        <>
            {/* 触发按钮 */}
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 z-50 w-12 h-12 bg-black text-white rounded-full shadow-lg hover:bg-gray-800 transition-all flex items-center justify-center group"
                title="键盘快捷键 (⌘ /)"
            >
                <Keyboard className="w-5 h-5" />
                <span className="absolute right-14 bg-black text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    快捷键 (⌘ /)
                </span>
            </button>

            {/* 快捷键面板 */}
            {isOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* 头部 */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                                    <Keyboard className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-900">键盘快捷键</h2>
                                    <p className="text-xs text-gray-500">提高工作效率的快捷方式</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* 内容 */}
                        <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {shortcuts.map((section, idx) => (
                                    <div key={idx} className="space-y-3">
                                        <h3 className="text-sm font-semibold text-gray-900 mb-3">
                                            {section.category}
                                        </h3>
                                        <div className="space-y-2">
                                            {section.items.map((item, itemIdx) => (
                                                <div
                                                    key={itemIdx}
                                                    className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors"
                                                >
                                                    <span className="text-sm text-gray-700">
                                                        {item.description}
                                                    </span>
                                                    <kbd className="px-2 py-1 text-xs font-mono bg-gray-100 border border-gray-200 rounded shadow-sm text-gray-700">
                                                        {item.key}
                                                    </kbd>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 底部提示 */}
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                            <p className="text-xs text-gray-500 text-center">
                                按 <kbd className="px-1.5 py-0.5 text-xs font-mono bg-white border border-gray-200 rounded">ESC</kbd> 或点击外部关闭此面板
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

