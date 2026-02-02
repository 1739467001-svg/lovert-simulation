import { useEffect } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'

export function useKeyboardShortcuts() {
    const {
        selectedIds,
        layers,
        removeLayer,
        duplicateLayer,
        moveUp,
        moveDown,
        bringToFront,
        sendToBack,
        toggleLock,
        toggleVisibility,
        setTool,
        setZoom,
        zoom,
        groupLayers,
        ungroupLayers
    } = useCanvasStore()

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
            const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey

            // 如果在输入框中，不处理快捷键
            const target = e.target as HTMLElement
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
                return
            }

            const selectedId = selectedIds[0]

            // ===== 工具切换快捷键 =====
            if (!cmdOrCtrl && !e.shiftKey) {
                switch (e.key.toLowerCase()) {
                    case 'v':
                        e.preventDefault()
                        setTool('select')
                        break
                    case 'h':
                        e.preventDefault()
                        setTool('hand')
                        break
                    case 'm':
                        e.preventDefault()
                        setTool('mark')
                        break
                    case 't':
                        e.preventDefault()
                        setTool('text')
                        break
                    case 'p':
                        e.preventDefault()
                        setTool('pencil')
                        break
                    case 'a':
                        e.preventDefault()
                        setTool('generator')
                        break
                    case 'f':
                        e.preventDefault()
                        setTool('smart-board')
                        break
                }
            }

            // ===== 删除 =====
            if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !cmdOrCtrl) {
                e.preventDefault()
                removeLayer(selectedId)
            }

            // ===== Cmd/Ctrl + 快捷键 =====
            if (cmdOrCtrl && !e.shiftKey) {
                switch (e.key.toLowerCase()) {
                    case 'c':
                        // 复制（在右键菜单中实现）
                        e.preventDefault()
                        if (selectedId) {
                            duplicateLayer(selectedId)
                        }
                        break
                    case 'd':
                        // 复制对象
                        e.preventDefault()
                        if (selectedId) {
                            duplicateLayer(selectedId)
                        }
                        break
                    case 'g':
                        // 创建编组或解散编组
                        e.preventDefault()
                        if (selectedIds.length >= 2) {
                            groupLayers(selectedIds)
                            console.log('已创建编组')
                        } else if (selectedIds.length === 1) {
                            const layer = layers.find(l => l.id === selectedIds[0])
                            if (layer?.type === 'group') {
                                ungroupLayers(selectedIds[0])
                                console.log('已解散编组')
                            }
                        }
                        break
                    case ']':
                        // 上移一层
                        e.preventDefault()
                        if (selectedId) {
                            moveUp(selectedId)
                        }
                        break
                    case '[':
                        // 下移一层
                        e.preventDefault()
                        if (selectedId) {
                            moveDown(selectedId)
                        }
                        break
                    case '=':
                    case '+':
                        // 放大
                        e.preventDefault()
                        setZoom(Math.min(zoom * 1.2, 5))
                        break
                    case '-':
                    case '_':
                        // 缩小
                        e.preventDefault()
                        setZoom(Math.max(zoom / 1.2, 0.1))
                        break
                    case '0':
                        // 重置缩放
                        e.preventDefault()
                        setZoom(1)
                        break
                    case 'z':
                        // 撤销
                        e.preventDefault()
                        console.log('撤销功能待实现')
                        break
                }
            }

            // ===== Cmd/Ctrl + Shift + 快捷键 =====
            if (cmdOrCtrl && e.shiftKey) {
                switch (e.key.toLowerCase()) {
                    case 'z':
                        // 重做
                        e.preventDefault()
                        console.log('重做功能待实现')
                        break
                    case 'h':
                        // 显示/隐藏
                        e.preventDefault()
                        if (selectedId) {
                            toggleVisibility(selectedId)
                        }
                        break
                    case 'l':
                        // 锁定/解锁
                        e.preventDefault()
                        if (selectedId) {
                            toggleLock(selectedId)
                        }
                        break
                }
            }

            // ===== 单独的快捷键（无修饰键）=====
            if (!cmdOrCtrl && !e.shiftKey && !e.altKey) {
                switch (e.key) {
                    case ']':
                        // 移动至顶层
                        e.preventDefault()
                        if (selectedId) {
                            bringToFront(selectedId)
                        }
                        break
                    case '[':
                        // 移动至底层
                        e.preventDefault()
                        if (selectedId) {
                            sendToBack(selectedId)
                        }
                        break
                }
            }

            // ===== Shift + 数字键 =====
            if (e.shiftKey && !cmdOrCtrl) {
                switch (e.key) {
                    case '1':
                        // 显示所有图片
                        e.preventDefault()
                        console.log('显示所有图片功能待实现')
                        break
                }
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [selectedIds, layers, zoom, removeLayer, duplicateLayer, moveUp, moveDown, bringToFront, sendToBack, toggleLock, toggleVisibility, setTool, setZoom, groupLayers, ungroupLayers])
}

