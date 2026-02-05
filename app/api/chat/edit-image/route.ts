import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { modelRouter } from '@/lib/models/router'
import { ModelType } from '@/lib/models/types'
import { taskCancelManager } from '@/lib/task-cancel-manager'

/**
 * 专用图片编辑 API - 直接调用各厂商的 editImage 方法
 * 不进行任何图片分析、设计计划等步骤
 */
export async function POST(request: NextRequest) {
    const encoder = new TextEncoder()
    const sendEvent = (type: string, data: any) => {
        return encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`)
    }

    const stream = new ReadableStream({
        async start(controller) {
            let projectId: string = ''

            const safeSend = (type: string, data: any) => {
                try {
                    // 检查任务是否已被取消
                    if (projectId && taskCancelManager.isCancelled(projectId)) {
                        console.log(`[EditImage] Task cancelled, skipping event: ${type}`)
                        return false
                    }
                    controller.enqueue(sendEvent(type, data))
                    return true
                } catch (e) {
                    console.warn(`[EditImage] Failed to send event: ${type}`)
                    return false
                }
            }

            try {
                const body = await request.json()
                const { message, modelId, images, markers, locale } = body
                projectId = body.projectId

                // 🔥 Language mapping for AI responses
                const languageMap: Record<string, string> = {
                    'zh-CN': 'Simplified Chinese (简体中文)',
                    'zh-TW': 'Traditional Chinese (繁體中文)',
                    'en': 'English',
                    'de': 'German (Deutsch)',
                    'ru': 'Russian (Русский)',
                    'fr': 'French (Français)',
                    'ko': 'Korean (한국어)',
                    'pt': 'Portuguese (Português)',
                    'ja': 'Japanese (日本語)',
                    'it': 'Italian (Italiano)',
                }
                const userLanguage = locale && languageMap[locale] ? languageMap[locale] : 'Simplified Chinese (简体中文)'

                // 🔥 注册任务到取消管理器
                taskCancelManager.registerTask(projectId)

                console.log('========================================')
                console.log('[图片编辑 API] 收到请求')
                console.log('[图片编辑 API] 模型ID:', modelId)
                console.log('[图片编辑 API] 图片数量:', images?.length || 0)
                console.log('[图片编辑 API] 用户指令:', message)
                console.log('[图片编辑 API] 标记数量:', markers?.length || 0)
                console.log('========================================')

                if (!images || images.length === 0) {
                    console.log('[图片编辑 API] ❌ 错误：没有图片')
                    safeSend('error', { message: '图片编辑需要至少一张图片' })
                    controller.close()
                    return
                }

                if (!message || !message.trim()) {
                    console.log('[图片编辑 API] ❌ 错误：没有编辑指令')
                    safeSend('error', { message: '请输入编辑指令' })
                    controller.close()
                    return
                }

                // 确定使用哪个 provider
                let providerName = 'alibaba' // 默认使用阿里云
                let modelDisplayName = 'Qwen Image Edit Max'

                if (modelId === ModelType.ALIBABA_QWEN_EDIT || modelId === 'qwen-image-edit-max') {
                    providerName = 'alibaba'
                    modelDisplayName = 'Qwen Image Edit Max'
                } else if (modelId?.includes('volcengine') || modelId?.includes('doubao')) {
                    providerName = 'volcengine'
                    modelDisplayName = 'Doubao Image Edit'
                } else if (modelId?.includes('gemini') || modelId?.includes('newcoin')) {
                    providerName = 'newcoin'
                    modelDisplayName = 'Gemini Image Edit'
                }

                console.log(`[图片编辑 API] ✅ 选择厂商: ${providerName} (${modelDisplayName})`)

                // 通知开始
                safeSend('step', {
                    step: 'thinking',
                    title: '开始编辑',
                    content: `使用 ${modelDisplayName} 直接编辑图片...`
                })

                // 保存用户消息
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'user',
                        content: message,
                        type: 'image',
                        metadata: JSON.stringify({ images: images.slice(0, 1), editMode: true })
                    }
                })

                console.log('[图片编辑 API] 💾 已保存用户消息到数据库')

                // 直接调用 provider 的 editImage 方法
                safeSend('step', {
                    step: 'generating',
                    content: `正在编辑图片...`,
                    modelName: modelDisplayName,
                    startTime: Date.now()
                })

                const provider = (modelRouter as any).providers.get(providerName)
                if (!provider) {
                    console.log(`[图片编辑 API] ❌ 错误：厂商 ${providerName} 未配置`)
                    throw new Error(`Provider ${providerName} not configured`)
                }

                if (typeof provider.editImage !== 'function') {
                    console.log(`[图片编辑 API] ❌ 错误：厂商 ${providerName} 不支持 editImage`)
                    throw new Error(`Provider ${providerName} does not support editImage`)
                }

                console.log(`[图片编辑 API] 🚀 开始调用 ${providerName}.editImage()`)

                // 🔥 构建增强提示词，包含标记位置描述
                let enhancedPrompt = message
                if (markers && markers.length > 0) {
                    const markerDescriptions = markers.map((m: any) => {
                        // 将相对坐标 (0-1) 转换为位置描述
                        const xPos = m.relX < 0.33 ? '左侧' : m.relX > 0.66 ? '右侧' : '中间'
                        const yPos = m.relY < 0.33 ? '上方' : m.relY > 0.66 ? '下方' : '中间'
                        const position = `${yPos}${xPos}`
                        const percentage = `(约${Math.round((m.relX || 0) * 100)}%, ${Math.round((m.relY || 0) * 100)}%)`
                        return `标记${m.number}: 图片${position}区域 ${percentage}`
                    }).join('\n')

                    enhancedPrompt = `用户在图片上做了以下标记，请针对标记位置进行操作:\n${markerDescriptions}\n\n用户指令: ${message}`
                    console.log('[图片编辑 API] 📍 增强提示词:', enhancedPrompt)
                }

                console.log(`[图片编辑 API] 📝 编辑指令: "${enhancedPrompt}"`)
                const startTime = Date.now()

                // 🔥 使用增强提示词调用 editImage
                const resultUrl = await provider.editImage(images, enhancedPrompt)

                const processingTime = Date.now() - startTime
                console.log(`[图片编辑 API] ✅ 编辑完成！耗时: ${processingTime}ms (${(processingTime / 1000).toFixed(1)}s)`)
                console.log(`[图片编辑 API] 🖼️  结果图片: ${resultUrl}`)

                if (!resultUrl) {
                    console.log('[图片编辑 API] ❌ 错误：未返回结果图片')
                    throw new Error('编辑失败：未返回结果图片')
                }

                // 保存结果
                await prisma.generatedFile.create({
                    data: {
                        projectId,
                        fileType: 'image',
                        fileUrl: resultUrl,
                        prompt: message,
                        model: modelId || providerName,
                        agent: 'lumen',
                        metadata: JSON.stringify({
                            type: 'edit',
                            provider: providerName,
                            processingTime
                        })
                    }
                })

                console.log('[图片编辑 API] 💾 已保存结果到数据库')

                // 保存 AI 响应消息
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'agent',
                        content: '图片编辑完成！',
                        type: 'image',
                        metadata: JSON.stringify({
                            imageUrl: resultUrl,
                            model: modelDisplayName,
                            processingTime
                        })
                    }
                })

                safeSend('step', {
                    step: 'complete',
                    imageUrl: resultUrl,
                    content: `编辑完成！耗时 ${(processingTime / 1000).toFixed(1)}s`
                })

                safeSend('done', { success: true, imageUrl: resultUrl })
                console.log('[图片编辑 API] ✅ 全部完成，已发送结果给前端')
                console.log('========================================')

            } catch (error: any) {
                console.log('========================================')
                console.error('[图片编辑 API] ❌❌❌ 发生错误:', error)
                console.error('[图片编辑 API] 错误详情:', error.message)
                console.error('[图片编辑 API] 错误堆栈:', error.stack)
                console.log('========================================')
                safeSend('step', {
                    step: 'error',
                    content: `编辑失败: ${error.message || '未知错误'}`
                })
                safeSend('done', { success: false, error: error.message })
            } finally {
                // 🔥 清理任务状态
                if (projectId) {
                    taskCancelManager.completeTask(projectId)
                }
                try { controller.close() } catch (e) { }
            }
        }
    })

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        },
    })
}
