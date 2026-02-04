import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { AGENT_PERSONAS } from '@/lib/agent/personas-v3'
import { detectSkill, generateSkillPrompt, LOVART_SKILLS } from '@/lib/skills/skill-definitions'
import { VolcengineProvider } from '@/lib/models/volcengine'

/**
 * Streaming Chat API with SSE (Server-Sent Events)
 * 使用 V3 Agent 系统
 */

export async function POST(request: NextRequest) {
    const encoder = new TextEncoder()

    // Helper function to send SSE events
    const sendEvent = (type: string, data: any) => {
        return encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`)
    }

    const stream = new ReadableStream({
        async start(controller) {
            // 安全发送事件的辅助函数
            const safeSend = (type: string, data: any) => {
                try {
                    controller.enqueue(sendEvent(type, data))
                    return true
                } catch (e) {
                    console.warn(`[StreamChat] Failed to send event (controller closed): ${type}`)
                    return false
                }
            }

            try {
                const { message, projectId, modelId, thinkingMode, images, networkMode, autoModelSelection, sessionId } = await request.json()

                // Allow empty message if images are provided
                if ((!message && (!images || images.length === 0)) || !projectId) {
                    controller.enqueue(sendEvent('error', { message: '消息或图片是必需的' }))
                    controller.close()
                    return
                }

                const apiKey = process.env.ALIBABA_CLOUD_ACCESS_KEY_ID
                if (!apiKey) {
                    controller.enqueue(sendEvent('error', { message: 'API 密钥未配置' }))
                    controller.close()
                    return
                }

                const hasImages = images && images.length > 0
                const effectiveMessage = message || (hasImages ? '请分析这些图片的设计风格和特点' : '')

                // 检查项目是否存在，如果不存在则创建
                let project = await prisma.project.findUnique({
                    where: { id: projectId }
                })

                if (!project) {
                    console.log(`[StreamChat] Project ${projectId} not found, creating new project`)
                    project = await prisma.project.create({
                        data: {
                            id: projectId,
                            title: effectiveMessage.substring(0, 50) || 'Untitled Project',
                            content: '{}'
                        }
                    })
                }

                // Fetch previous messages for context
                const allProjectMessages = await prisma.message.findMany({
                    where: { projectId },
                    orderBy: { createdAt: 'desc' },
                    take: 50 // Fetch more to allow for filtering
                })

                // Filter by sessionId if provided
                let previousMessages = allProjectMessages
                if (sessionId) {
                    previousMessages = allProjectMessages.filter(msg => {
                        try {
                            const meta = JSON.parse(msg.metadata || '{}')
                            return meta.sessionId === sessionId
                        } catch (e) { return false }
                    })
                }

                // Limit to 15 for context after filtering
                previousMessages = previousMessages.slice(0, 15)

                // Filter by sessionId if provided
                let previousMessages = allProjectMessages
                if (sessionId) {
                    previousMessages = allProjectMessages.filter(msg => {
                        try {
                            const meta = JSON.parse(msg.metadata || '{}')
                            return meta.sessionId === sessionId
                        } catch (e) { return false }
                    })
                }

                // Limit to 15 for context after filtering
                previousMessages = previousMessages.slice(0, 15)

                // Format history for context - include image generation details for context continuity
                const chatHistory = previousMessages.reverse().map(msg => {
                    let content = msg.content || ''

                    // 🔥 For assistant messages with generated images, add context about what was generated
                    if (msg.role === 'agent' && msg.metadata) {
                        try {
                            const meta = JSON.parse(msg.metadata)
                            if (meta.images && meta.images.length > 0) {
                                // Add image generation context
                                const imageCount = meta.images.length
                                const imageInfo = imageCount > 1
                                    ? `[已生成 ${imageCount} 张图片]`
                                    : '[已生成 1 张图片]'
                                content = `${content} ${imageInfo}`
                            }
                            if (meta.imageIndex && meta.totalImages) {
                                content = `${content} [第 ${meta.imageIndex}/${meta.totalImages} 张]`
                            }
                        } catch (e) { /* ignore parse errors */ }
                    }

                    return {
                        role: msg.role === 'user' ? 'user' : 'assistant',
                        content
                    }
                })

                // 🔥 Extract images from history for reference (用户上传图片 + AI生成图片)
                const historyImages: string[] = []
                const generatedImages: string[] = [] // AI 生成的图片，用于后续问题上下文
                for (const msg of previousMessages) {
                    if (msg.metadata) {
                        try {
                            const meta = JSON.parse(msg.metadata)
                            if (msg.role === 'user' && meta.images && Array.isArray(meta.images)) {
                                historyImages.push(...meta.images)
                            }
                            // 🔥 Also extract AI-generated images for context continuity
                            if (msg.role === 'agent' && meta.images && Array.isArray(meta.images)) {
                                generatedImages.push(...meta.images)
                            }
                        } catch (e) { /* ignore parse error */ }
                    }
                    if (historyImages.length >= 3 && generatedImages.length >= 5) break
                }
                console.log(`[StreamChat] Found ${historyImages.length} user images, ${generatedImages.length} AI-generated images from history`)

                // Save user message
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'user',
                        content: effectiveMessage,
                        type: hasImages ? 'image' : 'text',
                        metadata: JSON.stringify({
                            images: hasImages ? images.slice(0, 3) : undefined,
                            sessionId: sessionId
                        })
                    }
                })

                // ========== 阶段 1: 意图识别与初步分析 ==========
                // 所有模式（快速/思考）都会先经过此步骤，以确保非设计需求（如打招呼、问你是谁）能直接文字回复

                // 准备分析变量
                let analysis: {
                    type?: 'general_chat' | 'needs_clarification' | 'design_generation';
                    reply?: string;
                    agent?: string;
                    category?: string;
                    isPhysicalMockup?: boolean;
                    understanding: string;
                    needsClarification?: boolean;
                    clarificationQuestions?: string[];
                    imageCount?: number; // Number of images requested (1-10)
                    sequentialPrompts?: string[]; // 🔥 New: Prompts for each image in sequential generation
                } = {
                    understanding: '' // Start empty to prevent using placeholder as fallback reply
                }

                const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'

                // 发送初步思考状态
                const thinkingContent = hasImages
                    ? `我正在分析您上传的 ${images.length} 张图片${message ? `，并理解您的需求："${message}"` : '的设计风格'}`
                    : generatedImages.length > 0
                        ? `正在结合之前生成的 ${generatedImages.length} 张图片来理解您的请求...`
                        : '正在分析您的请求...'

                controller.enqueue(sendEvent('step', {
                    step: 'thinking',
                    title: '意图识别...',
                    content: thinkingContent,
                    isCollapsible: true,
                    isExpanded: true
                }))

                // 执行意图分类
                // 🔥 Use vision model if user uploaded images OR if there are AI-generated images in history (for follow-up context)
                const imagesToAnalyze = hasImages ? images : generatedImages.slice(0, 3)
                const shouldUseVision = hasImages || (generatedImages.length > 0)

                if (shouldUseVision && imagesToAnalyze.length > 0) {
                    try {
                        const cocoPersona = AGENT_PERSONAS.coco
                        const entryPrompt = `${cocoPersona.systemPrompt}

                        IMPORTANT: Analyze the user's request (and the uploaded/reference images) and classify it into one of three types:
                        1. "general_chat": The user is asking a question, greeting, chatting, OR asking a FOLLOW-UP question about the previous conversation (e.g., "Who are you?", "What did I just ask?", "Explain these images").
                        2. "needs_clarification": The user wants a design but the request is VAGUE or incomplete (e.g., "Make a poster like this", "Improve this logo").
                        3. "design_generation": The user has provided a SPECIFIC design request that can be acted upon immediately.

                        🔥 CRITICAL: If the previous assistant message asked a clarification question (like "您是希望我...吗?", "需要我生成...吗?"), and the user's current response is a CONFIRMATION (e.g., "是的", "对", "好的", "是", "好", "确定", "可以", "生成吧", "yes", "ok", "sure"), you MUST classify as "design_generation" and extract the design intent from the PREVIOUS messages and the reference images.

                        JSON Output Format:
                        {
                        "type": "general_chat" | "needs_clarification" | "design_generation",
                        "reply": "Your answer to the user (for general_chat)",
                        "agent": "lumen|cameron|vireo|poster|ipman" (for design tasks),
                        "category": "The SPECIFIC physical product or medium (e.g., 'T-shirt', 'Poster', 'Logo', 'Book Cover', 'Packaging'). DO NOT generalize.",
                        "isPhysicalMockup": boolean (true if the design should be presented on a physical product mockup),
                        "understanding": "Detailed understanding - for confirmations, extract the full intent from previous context and images",
                        "clarificationQuestions": ["Question 1", "Question 2"], // Only for needs_clarification
                        "imageCount": number, (if user specifies how many images to generate, extract the count, max 10)
                        "sequentialPrompts": ["Prompt 1", "Prompt 2"...] // 🔥 IF user implies a range (e.g. "1-3" -> "1","2","3") or sequence ("A,B,C"), EXPAND the range into individual items. Do NOT generate "-" unless asked.
                        }`

                        const structuralMessages: any[] = []
                        chatHistory.forEach(h => { structuralMessages.push({ role: h.role, content: h.content }) })

                        const currentContent: any[] = []
                        for (let i = 0; i < Math.min(imagesToAnalyze.length, 3); i++) {
                            currentContent.push({ type: 'image_url', image_url: { url: imagesToAnalyze[i] } })
                        }
                        currentContent.push({ type: 'text', text: entryPrompt })
                        structuralMessages.push({ role: 'user', content: currentContent })

                        const visionResponse = await fetch(`${baseUrl}/compatible-mode/v1/chat/completions`, {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
                                messages: structuralMessages,
                                max_tokens: 800
                            })
                        })

                        if (visionResponse.ok) {
                            const visionResult = await visionResponse.json()
                            let content = visionResult.choices?.[0]?.message?.content
                            if (content) {
                                // 尝试从内容中提取 JSON
                                const jsonMatch = content.match(/\{[\s\S]*\}/)
                                if (jsonMatch) {
                                    try {
                                        const parsed = JSON.parse(jsonMatch[0])
                                        analysis = { ...analysis, ...parsed }
                                    } catch (e) {
                                        console.warn('[StreamChat] Vision JSON parse failed')
                                        analysis.understanding = content.substring(0, 500)
                                    }
                                } else {
                                    // 如果没有 JSON，则将全文作为理解（可能是直接回复了文字）
                                    analysis.understanding = content.substring(0, 500)
                                    // 如果内容看起来像对话（没有设计相关的词），尝试设为 general_chat
                                    if (content.length > 5 && !content.includes('{')) {
                                        analysis.type = 'general_chat'
                                        analysis.reply = content
                                    }
                                }
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Vision analysis error:', e)
                    }
                } else {
                    try {
                        const cocoPersona = AGENT_PERSONAS.coco
                        const messages = [
                            {
                                role: 'system',
                                content: `${cocoPersona.systemPrompt}

IMPORTANT: Analyze the user's request and classify it into one of three types:
1. "general_chat": The user is asking a question, greeting, chatting, OR asking a FOLLOW-UP question about the previous conversation (e.g., "Who are you?", "What did I just ask?", "Explain your previous answer").
2. "needs_clarification": The user wants a design but the request is VAGUE or incomplete (e.g., "Make a poster", "Design a logo").
3. "design_generation": The user has provided a SPECIFIC design request that can be acted upon immediately.

🔥 CRITICAL: If the previous assistant message asked a clarification question (like "您是希望我...吗?", "需要我生成...吗?"), and the user's current response is a CONFIRMATION (e.g., "是的", "对", "好的", "是", "好", "确定", "可以", "生成吧", "yes", "ok", "sure", "generate"), you MUST classify as "design_generation" and extract the design intent from the PREVIOUS messages.

Example: If assistant asked "您是希望我根据已有风格生成数字3的同系列设计吗?" and user says "是的", you should:
- type: "design_generation"
- understanding: Extract from previous context (e.g., "生成数字3的玻璃材质设计")
- agent: appropriate agent based on previous context

JSON Output Format:
{
    "type": "general_chat" | "needs_clarification" | "design_generation",
    "reply": "Your answer to the user (for general_chat)",
    "agent": "lumen|cameron|vireo|poster|ipman"(for design tasks),
    "category": "The SPECIFIC physical product or medium (e.g., 'T-shirt', 'Poster', 'Logo', 'Book Cover', 'Packaging'). DO NOT generalize.",
    "isPhysicalMockup": boolean (true if the design should be presented on a physical product mockup),
    "understanding": "summary of request - for confirmations, extract the full intent from previous context",
    "clarificationQuestions": ["Question 1", "Question 2"], // Only for needs_clarification
    "imageCount": number, (if user specifies how many images to generate, extract the count, max 10)
    "sequentialPrompts": ["Prompt 1", "Prompt 2"...] // 🔥 IF user implies a range (e.g. "1-3" -> "1","2","3") or sequence ("A,B,C"), EXPAND the range into individual items. Do NOT generate "-" unless asked.
}
`
                            }
                        ]

                        chatHistory.forEach(h => { messages.push({ role: h.role, content: h.content || '' }) })
                        messages.push({ role: 'user', content: effectiveMessage })

                        const analysisResponse = await fetch(`${baseUrl}/api/v1/services/aigc/text-generation/generation`, {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                model: process.env.ALIBABA_MODEL_TEXT || 'qwen-turbo',
                                input: { messages },
                                parameters: { result_format: 'message' }
                            })
                        })

                        if (analysisResponse.ok) {
                            const result = await analysisResponse.json()
                            const content = result.output?.choices?.[0]?.message?.content
                            if (content) {
                                const jsonMatch = content.match(/\{[\s\S]*\}/)
                                if (jsonMatch) {
                                    try {
                                        analysis = { ...analysis, ...JSON.parse(jsonMatch[0]) }
                                    } catch (e) {
                                        console.warn('[StreamChat] Text JSON parse failed')
                                        analysis.understanding = content.substring(0, 500)
                                    }
                                } else {
                                    // 兜底：如果没返回 JSON 但返回了文字，尝试解析为闲聊
                                    analysis.understanding = content.substring(0, 500)
                                    if (content.length > 2) {
                                        analysis.type = 'general_chat'
                                        analysis.reply = content
                                    }
                                }
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Text analysis error:', e)
                    }
                }

                // 处理非设计请求
                if (analysis.type === 'general_chat') {
                    const reply = analysis.reply || analysis.understanding || "我在这里，请问有什么可以帮您的？";
                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: reply,
                            type: 'text',
                            metadata: JSON.stringify({ agent: 'coco', category: 'general_chat', sessionId: sessionId })
                        }
                    })

                    controller.enqueue(sendEvent('step', {
                        step: 'complete',
                        content: reply,
                        title: '回复',
                        projectId: projectId
                    }))

                    controller.enqueue(sendEvent('done', { success: true, projectId }))
                    controller.close()
                    return
                }

                // 处理模糊请求
                if (analysis.type === 'needs_clarification' || (analysis.needsClarification && analysis.clarificationQuestions && analysis.clarificationQuestions.length > 0)) {
                    const questions = analysis.clarificationQuestions || []
                    const clarificationContent = analysis.reply ||
                        `我来为您设计一张${analysis.category || '作品'}。为了创作出最符合您需求的方案，我需要了解一些关键信息：\n\n${questions.map((q, i) => `${i + 1}. ${q}`).join('\n\n')}\n\n请提供这些信息，我将为您创作专业的${analysis.category || '设计'}！`

                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: clarificationContent,
                            type: 'text',
                            metadata: JSON.stringify({
                                agent: 'coco',
                                category: analysis.category || 'design',
                                needsClarification: true,
                                sessionId: sessionId
                            })
                        }
                    })

                    controller.enqueue(sendEvent('step', {
                        step: 'complete',
                        content: clarificationContent,
                        title: '需求澄清',
                        projectId: projectId
                    }))

                    controller.enqueue(sendEvent('done', { success: true, projectId }))
                    controller.close()
                    return
                }

                // 🔥 完完整整解决的关键：如果既不是 general_chat 也不是 design_generation，且没有明确 reply，
                // 则视为需要进一步沟通或分类失败，不要盲目进入生成流程
                if (analysis.type !== 'design_generation') {
                    // 确保 fallbackReply 不再是无意义的占位符
                    const fallbackReply = analysis.reply || analysis.understanding || "我收到了您的请求，但还不确定您是否想要开始设计（如制作海报、Logo等）。您可以直接告诉我想做什么，或者和我闲聊。";

                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: fallbackReply,
                            type: 'text',
                            metadata: JSON.stringify({ agent: 'coco', category: 'undetermined', sessionId: sessionId })
                        }
                    })

                    controller.enqueue(sendEvent('step', {
                        step: 'complete',
                        content: fallbackReply,
                        title: '分析中',
                        projectId: projectId
                    }))

                    controller.enqueue(sendEvent('done', { success: true, projectId }))
                    controller.close()
                    return
                }

                // 保存推理消息（仅限设计任务）
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'agent',
                        content: analysis.understanding,
                        type: 'reasoning',
                        metadata: JSON.stringify({ agent: 'coco', category: analysis.category || 'design', sessionId: sessionId })
                    }
                })

                // 显示结论（意图识别）
                controller.enqueue(sendEvent('step', {
                    step: 'understanding',
                    title: '意图识别',
                    content: analysis.understanding
                }))

                // ========== 阶段 2: 准备设计流 (只有 design_generation 意图才会到达这里) ==========

                // ========== 提前检查模型可用性 ==========
                if (modelId && !autoModelSelection) {
                    // 用户手动选择了模型，需要提前检查配置是否完整
                    let modelCheckError = ''

                    if (modelId === 'gemini-2.5-flash-image' || modelId === 'Gemini 3 Pro Image') {
                        if (!process.env.GOOGLE_GEMINI_API_KEY && !process.env.NEWCOIN_API_KEY) {
                            modelCheckError = '⚠️ Gemini 3 Pro Image 模型未配置\n\n请检查 GOOGLE_GEMINI_API_KEY 或 NEWCOIN_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                        }
                    } else if (modelId === 'alibaba-qwen-max' || modelId === 'Qwen Image Max') {
                        if (!process.env.ALIBABA_CLOUD_ACCESS_KEY_ID && !process.env.DASHSCOPE_API_KEY) {
                            modelCheckError = '⚠️ Qwen Image Max 模型未配置\n\n请检查 ALIBABA_CLOUD_ACCESS_KEY_ID 或 DASHSCOPE_API_KEY 环境变量。\n\n建议使用：\n- Doubao Seedream（国内稳定）\n- Gemini 3 Pro Image（需要代理）'
                        }
                    } else if (modelId === 'volcengine-doubao' || modelId === 'Doubao Seedream' || modelId === 'volcengine-doubao-video' || modelId === 'volcengine-doubao-3d') {
                        if (!process.env.ARK_API_KEY) {
                            modelCheckError = '⚠️ 火山引擎模型未配置\n\n请检查 ARK_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Gemini 3 Pro Image（需要代理）'
                        }
                    } else if (modelId?.startsWith('kling-')) {
                        if (!process.env.KLING_ACCESS_KEY || !process.env.KLING_SECRET_KEY) {
                            modelCheckError = '⚠️ 可灵模型未配置\n\n请检查 KLING_ACCESS_KEY 和 KLING_SECRET_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                        }
                    } else if (modelId === 'replicate-flux-pro' || modelId === 'replicate-flux-schnell') {
                        if (!process.env.REPLICATE_API_TOKEN) {
                            modelCheckError = '⚠️ Replicate 模型未配置\n\n请检查 REPLICATE_API_TOKEN 环境变量。\n\n建议使用国内模型：\n- Qwen Image Max\n- Doubao Seedream'
                        }
                    } else if (modelId === 'openai-dalle3' || modelId === 'GPT Image 1.5') {
                        if (!process.env.OPENAI_API_KEY) {
                            modelCheckError = '⚠️ OpenAI DALL-E 3 模型未配置\n\n请检查 OPENAI_API_KEY 环境变量。\n\n建议使用国内模型：\n- Qwen Image Max\n- Doubao Seedream'
                        }
                    } else if (modelId === 'veo-3.1' || modelId === 'sora-2-pro' || modelId === 'veo-3.1-fast' || modelId?.startsWith('zaiwen-')) {
                        if (!process.env.ZAIWEN_API_KEY) {
                            modelCheckError = '⚠️ 在问 AI 模型未配置\n\n请检查 ZAIWEN_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                        }
                    }

                    if (modelCheckError) {
                        // 发送错误消息
                        controller.enqueue(sendEvent('step', {
                            step: 'error',
                            content: modelCheckError
                        }))

                        // 保存错误消息到数据库
                        await prisma.message.create({
                            data: {
                                projectId,
                                role: 'agent',
                                content: modelCheckError,
                                type: 'text',
                                metadata: JSON.stringify({
                                    agent: 'lumen',
                                    error: true,
                                    errorType: 'model_not_configured',
                                    selectedModel: modelId,
                                    sessionId: sessionId
                                })
                            }
                        })
                    }
                }
                // ========== 模型可用性检查结束 ==========

                // ========== 自动模型选择和输出类型判断 ==========
                let finalModelId = modelId
                let outputType: 'image' | 'video' | '3d' = 'image'

                // 根据用户选择的模型判断输出类型
                if (modelId) {
                    if (modelId.includes('video') || modelId === 'volcengine-doubao-video' || modelId === 'kling-video-o1' || modelId === 'veo-3.1' || modelId === 'sora-2-pro' || modelId === 'veo-3.1-fast') {
                        outputType = 'video'
                    } else if (modelId.includes('3d') || modelId === 'volcengine-doubao-3d') {
                        outputType = '3d'
                    } else {
                        outputType = 'image'
                    }
                }

                if (autoModelSelection) {
                    // 使用 AI 判断应该生成什么类型的内容
                    try {
                        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
                        const analysisResponse = await fetch(`${baseUrl}/api/v1/services/aigc/text-generation/generation`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${apiKey}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                model: process.env.ALIBABA_MODEL_TEXT || 'qwen-turbo',
                                input: {
                                    messages: [
                                        {
                                            role: 'system',
                                            content: `你是一个智能助手，需要判断用户需求应该生成什么类型的内容。

返回 JSON 格式：
{
  "outputType": "image|video|3d",
  "reason": "判断理由"
}

判断标准：
- image: 静态图片、海报、Logo、插画、设计稿等
- video: 动画、视频、动态效果、故事板等
- 3d: 3D模型、立体效果、产品建模等`
                                        },
                                        {
                                            role: 'user',
                                            content: effectiveMessage
                                        }
                                    ]
                                },
                                parameters: { result_format: 'message' }
                            })
                        })

                        if (analysisResponse.ok) {
                            const result = await analysisResponse.json()
                            const content = result.output?.choices?.[0]?.message?.content
                            if (content) {
                                const jsonMatch = content.match(/\{[\s\S]*\}/)
                                if (jsonMatch) {
                                    const parsed = JSON.parse(jsonMatch[0])
                                    outputType = parsed.outputType || 'image'
                                    console.log(`[AutoModel] Detected output type: ${outputType}, reason: ${parsed.reason}`)
                                }
                            }
                        }
                    } catch (e) {
                        console.error('[AutoModel] Failed to detect output type:', e)
                    }

                    // 根据输出类型选择最佳模型
                    if (outputType === 'video') {
                        finalModelId = 'volcengine-doubao-video'
                    } else if (outputType === '3d') {
                        finalModelId = 'volcengine-doubao-3d'
                    } else {
                        // 图片类型，选择最佳图片模型
                        finalModelId = 'gemini-2.5-flash-image'
                    }

                    controller.enqueue(sendEvent('step', {
                        step: 'thinking',
                        title: '智能模型选择',
                        content: `已自动选择 ${outputType === 'video' ? '视频生成' : outputType === '3d' ? '3D生成' : '图片生成'}模型`
                    }))
                }
                // ========== 自动模型选择结束 ==========

                // ========== Skill 检测 ==========
                const detectedSkill = detectSkill(effectiveMessage)
                let skillUsed = false

                if (detectedSkill) {
                    console.log(`[Skills] Detected skill: ${detectedSkill.name}`)

                    // 显示 Skill 识别结果
                    controller.enqueue(sendEvent('step', {
                        step: 'thinking',
                        title: `识别到专业技能：${detectedSkill.name}`,
                        content: `${detectedSkill.icon} 我会使用【${detectedSkill.name}】技能为您创建${detectedSkill.category}。`
                    }))

                    // 保存 Skill 识别消息
                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: `我会使用【${detectedSkill.name}】技能为您创建${detectedSkill.category}。`,
                            type: 'text',
                            metadata: JSON.stringify({
                                agent: 'lumen',
                                skillDetected: detectedSkill.id,
                                skillName: detectedSkill.name
                            })
                        }
                    })

                    skillUsed = true
                }

                // ========== 快速模式（默认）：跳过多智能体分析，直接生成 ==========
                // 只有开启思考模式时才进行深度分析
                if (!thinkingMode) {
                    // Step 1: 如果用户上传了图片，先分析图片内容
                    if (hasImages && images && images.length > 0) {
                        controller.enqueue(sendEvent('step', {
                            step: 'thinking',
                            title: skillUsed && detectedSkill ? '分析产品图片' : '分析图片',
                            content: `正在分析您上传的 ${images.length} 张图片...`
                        }))

                        try {
                            const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'

                            // 构建多模态消息
                            const visionContent: any[] = []

                            // 添加图片（最多3张）
                            for (let i = 0; i < Math.min(images.length, 3); i++) {
                                visionContent.push({
                                    type: 'image_url',
                                    image_url: { url: images[i] }
                                })
                            }

                            // 根据是否使用 Skill 调整分析提示
                            const analysisPrompt = skillUsed && detectedSkill
                                ? `我正在使用【${detectedSkill.name}】技能。用户需求："${effectiveMessage}"

请详细分析这${images.length}张图片，并按以下格式输出：

【图片分析】
产品特征: [详细描述产品的外观、材质、风格等]
颜色: [主要颜色和配色方案]
材质: [材质特点]

【${detectedSkill.category}方案建议】
根据【${detectedSkill.name}】的专业要求，我建议：
1. [建议1]
2. [建议2]
3. [建议3]

【需要确认的信息】
为了创建最佳的${detectedSkill.category}，请告诉我：
1. [问题1]
2. [问题2]
3. [问题3]`
                                : `请详细分析这${images.length}张图片的设计风格、色彩、构图、元素等特点。用户需求："${effectiveMessage}"

请按以下格式输出：

【图片分析】
[描述图片的整体风格和主题]

【设计特点】
1. [特点1]
2. [特点2]
3. [特点3]

【色彩分析】
[主色调、配色方案]

【设计元素】
[关键元素及其作用]`

                            visionContent.push({
                                type: 'text',
                                text: analysisPrompt
                            })

                            const analysisResponse = await fetch(`${baseUrl}/compatible-mode/v1/chat/completions`, {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${apiKey}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
                                    messages: [
                                        {
                                            role: 'user',
                                            content: visionContent
                                        }
                                    ],
                                    max_tokens: 1000
                                })
                            })

                            if (analysisResponse.ok) {
                                const result = await analysisResponse.json()
                                const analysisContent = result.choices?.[0]?.message?.content

                                if (analysisContent) {
                                    // 显示图片分析结果
                                    controller.enqueue(sendEvent('step', {
                                        step: 'understanding',
                                        title: skillUsed && detectedSkill ? `${detectedSkill.icon} 专业分析` : '图片分析完成',
                                        content: analysisContent
                                    }))

                                    // 保存分析结果
                                    await prisma.message.create({
                                        data: {
                                            projectId,
                                            role: 'agent',
                                            content: analysisContent,
                                            type: 'reasoning',
                                            metadata: JSON.stringify({
                                                agent: 'lumen',
                                                analysisType: 'image_analysis',
                                                imageCount: images.length,
                                                skillUsed: skillUsed && detectedSkill ? detectedSkill.id : null
                                            })
                                        }
                                    })

                                    // 如果分析中包含"需要确认"或"请告诉我"等关键词，暂停生成，等待用户回复
                                    if (analysisContent.includes('需要确认') || analysisContent.includes('请告诉我') || analysisContent.includes('请提供')) {
                                        controller.enqueue(sendEvent('step', {
                                            step: 'complete',
                                            content: '我已经完成分析。请提供上述信息，我将为您创建专业的设计！',
                                            title: '等待您的确认',
                                            projectId: projectId
                                        }))

                                        controller.enqueue(sendEvent('done', { success: true, projectId }))
                                        controller.close()
                                        return
                                    }
                                }
                            }
                        } catch (e) {
                            console.error('[StreamChat] Image analysis error:', e)
                        }
                    } else {
                        // Step 1: AI 分析需求并给出生成计划（文本模式）
                        controller.enqueue(sendEvent('step', {
                            step: 'thinking',
                            title: '理解需求',
                            content: '正在理解您的设计需求...'
                        }))
                    }

                    // Step 2: 使用 AI 分析需求并给出生成计划
                    let designPlan = hasImages
                        ? `基于您上传的图片，我将为您生成相似风格的设计...`
                        : skillUsed && detectedSkill
                            ? `我将使用【${detectedSkill.name}】为您生成专业的${detectedSkill.category}...`
                            : `我已理解您的需求，正在为您生成设计...`

                    try {
                        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
                        const planResponse = await fetch(`${baseUrl}/api/v1/services/aigc/text-generation/generation`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${apiKey}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                model: process.env.ALIBABA_MODEL_TEXT || 'qwen-turbo',
                                input: {
                                    messages: [
                                        {
                                            role: 'system',
                                            content: skillUsed && detectedSkill
                                                ? `你是一位专业的${detectedSkill.category}设计师。${detectedSkill.analysisPrompt}。用1-2句话说明你将要生成什么样的设计。`
                                                : '你是一位专业的设计师，需要分析用户需求并给出设计计划。用1-2句话说明你将要生成什么样的设计。'
                                        },
                                        {
                                            role: 'user',
                                            content: hasImages
                                                ? `用户上传了图片并说："${effectiveMessage}"。请说明你将生成什么样的设计。`
                                                : `用户需求："${effectiveMessage}"。请说明你将生成什么样的设计。`
                                        }
                                    ]
                                },
                                parameters: { result_format: 'message', max_tokens: 200 }
                            })
                        })

                        if (planResponse.ok) {
                            const result = await planResponse.json()
                            const content = result.output?.choices?.[0]?.message?.content
                            if (content) {
                                designPlan = content
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Design plan error:', e)
                    }

                    // 显示设计计划
                    controller.enqueue(sendEvent('step', {
                        step: 'understanding',
                        title: '设计方案',
                        content: designPlan
                    }))

                    // 保存设计计划消息
                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: designPlan,
                            type: 'reasoning',
                            metadata: JSON.stringify({ agent: 'lumen' })
                        }
                    })

                    // 网络搜索步骤（如果启用了联网模式）
                    let arcSearchResults: any[] = []
                    let searchImages: string[] = []
                    if (networkMode && !hasImages) {
                        try {
                            controller.enqueue(sendEvent('step', {
                                step: 'thinking',
                                title: '启动联网搜索',
                                content: `正在使用火山引擎联网搜索分析"${effectiveMessage}"...`,
                                isLoading: true
                            }))

                            const volcengine = new VolcengineProvider()

                            // Buffer for accumulation
                            let reasoningBuffer = ''
                            let hasSentThinkingStart = false

                            await volcengine.chatStream(
                                [
                                    {
                                        role: 'system',
                                        content: `你是AI个人助手，需实现“边想边搜边答”，核心规则如下：
一、思考与搜索判断（必须实时输出思考过程）：
1. 若问题涉及“时效性（如近3年数据）、知识盲区（如具体企业薪资）、信息不足”，必须调用web_search；
2. 思考时需说明“是否需要搜索”“为什么搜”“搜索关键词是什么”。

二、回答规则：
1. 优先使用搜索到的资料，引用格式为\`[1] (URL地址)\`；
2. 结构清晰（用序号、分段），多使用简单易懂的表述；
3. 结尾需列出所有参考资料（格式：1. [资料标题](URL)）。`
                                    },
                                    { role: 'user', content: effectiveMessage }
                                ],
                                {
                                    onDelta: (chunk) => {
                                        const chunkType = chunk.type || ''

                                        // 思考过程
                                        if (chunkType === 'response.reasoning_summary_text.delta') {
                                            reasoningBuffer += chunk.delta || ''

                                            // 仅发送一次开始思考的状态，避免刷屏
                                            if (!hasSentThinkingStart) {
                                                safeSend('step', {
                                                    step: 'thinking',
                                                    title: 'AI 思考中',
                                                    content: '正在进行深度思考和分析...'
                                                })
                                                hasSentThinkingStart = true
                                            }
                                        }

                                        // 搜索状态
                                        else if (chunkType.includes('web_search_call')) {
                                            if (chunkType.includes('in_progress')) {
                                                safeSend('step', {
                                                    step: 'searching',
                                                    title: '正在联网搜索',
                                                    content: '正在查询实时公开网络信息...',
                                                    isLoading: true
                                                })
                                            } else if (chunkType.includes('completed')) {
                                                safeSend('step', {
                                                    step: 'searching',
                                                    title: '搜索完成',
                                                    isLoading: false
                                                })
                                            }
                                        }

                                        // 搜索关键词
                                        else if (chunkType === 'response.output_item.done') {
                                            const item = chunk.item
                                            if (item && item.id?.startsWith('ws_') && item.action?.query) {
                                                safeSend('step', {
                                                    step: 'thinking',
                                                    title: '搜索关键词',
                                                    content: `本次搜索关键词：${item.action.query}`
                                                })
                                            }
                                        }

                                        // 最终回答的文本片段 (意味着思考结束)
                                        // 最终回答的文本片段 (意味着思考结束)
                                        else if (chunkType === 'response.output_text.delta') {
                                            // Do nothing to prevent fragmentation
                                        }
                                    }
                                }
                            )

                            // Flush any remaining reasoning buffer at the end of the stream
                            if (reasoningBuffer) {
                                safeSend('step', {
                                    step: 'thinking',
                                    title: 'AI 思考完成',
                                    content: reasoningBuffer
                                })
                            }

                            // 注意：这里的 chatStream 是流式的，上面的逻辑需要与外层控制流协调
                            // 为了简化，这里我们仅使用它进行联网搜索和分析，
                            // 然后继续原来的图片生成流程。

                        } catch (e) {
                            console.error('[StreamChat] Ark Search error:', e)
                        }
                    }

                    // 直接调用生成 API（先准备参数，但不发送"开始生成"消息）
                    const negativeConstraints = skillUsed && detectedSkill
                        ? detectedSkill.negativePrompt
                        : "NO watermark, NO distorted elements."

                    // 🔥 referenceImages: 优先使用当前消息图片，其次历史图片，最后搜索图片
                    const referenceImages = hasImages
                        ? images.slice(0, 3)
                        : (historyImages.length > 0 ? historyImages.slice(0, 3)
                            : (searchImages.length > 0 ? searchImages.slice(0, 3) : undefined))

                    const hasReferenceImages = hasImages || historyImages.length > 0 || searchImages.length > 0
                    if (!hasImages && historyImages.length > 0) {
                        console.log(`[StreamChat] Using ${historyImages.length} images from history as reference`)
                    }

                    // 使用 Skill 的专业 Prompt 模板，如果没有 Skill 则使用 AI 生成的设计方案
                    const basePrompt = designPlan || effectiveMessage
                    const finalPrompt = skillUsed && detectedSkill
                        ? generateSkillPrompt(detectedSkill, basePrompt)
                        : hasReferenceImages
                            ? `Professional design. Target: ${basePrompt}. Style: similar to reference images. ${negativeConstraints}`
                            : `Professional design. ${basePrompt}. ${negativeConstraints}`

                    // 优先使用用户手动选择的模型
                    const skillPreferredModel = skillUsed && detectedSkill ? detectedSkill.preferredModel : null
                    const generationModel = (autoModelSelection ? (skillPreferredModel || finalModelId) : finalModelId) || 'gemini-2.5-flash-image'

                    // 如果 Skill 指定了输出类型，使用它
                    const skillOutputType = skillUsed && detectedSkill ? detectedSkill.outputType : outputType

                    // ========== 再次检查生成模型的可用性（快速模式） ==========
                    let generationModelCheckError = ''

                    // 🔥 Analyze for multiple products (Batch Generation)
                    let targetProducts: string[] = []

                    // Only analyze if text length is sufficient and likely contains multiple items
                    if (effectiveMessage.length > 2 && (effectiveMessage.includes('、') || effectiveMessage.includes(',') || effectiveMessage.includes('和') || effectiveMessage.includes(' '))) {
                        try {
                            const analysisResponse = await fetch('https://ark.cn-beijing.volces.com/api/v3/chat/completions', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${process.env.VOLCENGINE_API_KEY || process.env.VOLCENGINE_API_KEY_DOUBAO}`
                                },
                                body: JSON.stringify({
                                    model: 'ep-20250203160455-24hzh', // Use Doubao Pro for analysis
                                    messages: [
                                        {
                                            role: 'system',
                                            content: `Analyze the user's design request. If the user explicitly lists multiple specific physical products/items to design for (e.g. "T-shirt, Mug, Bag"), extract them into a JSON array. 
                                            Ignore abstract concepts. If only one product or general request, return empty array.
                                            Format: {"products": ["Product A", "Product B"]}
                                            Example: "Design a logo for T-shirt and Mug" -> {"products": ["T-shirt", "Mug"]}`
                                        },
                                        {
                                            role: 'user',
                                            content: effectiveMessage
                                        }
                                    ],
                                    parameters: { result_format: 'message' }
                                })
                            })

                            if (analysisResponse.ok) {
                                const result = await analysisResponse.json()
                                const content = result.choices?.[0]?.message?.content
                                console.log('[BatchGen] Analysis response:', content)
                                if (content) {
                                    const jsonMatch = content.match(/\{[\s\S]*\}/)
                                    if (jsonMatch) {
                                        try {
                                            const parsed = JSON.parse(jsonMatch[0])
                                            if (parsed.products && Array.isArray(parsed.products) && parsed.products.length > 1) {
                                                targetProducts = parsed.products
                                                console.log(`[BatchGen] Detected multiple products: ${targetProducts.join(', ')}`)

                                                // Notify user
                                                safeSend('step', {
                                                    step: 'thinking',
                                                    title: '多产品批量生成',
                                                    content: `识别到多个产品需求，将分别生成：${targetProducts.join('、')}`
                                                })
                                            }
                                        } catch (e) {
                                            console.error('[BatchGen] JSON parse failed:', e)
                                        }
                                    }
                                }
                            } else {
                                const errorText = await analysisResponse.text()
                                console.error('[BatchGen] API call failed:', analysisResponse.status, errorText)
                            }
                        } catch (e) {
                            console.error('[BatchGen] Analysis failed:', e)
                        }
                    }

                    if (generationModel === 'gemini-2.5-flash-image' || generationModel === 'Gemini 3 Pro Image') {
                        if (!process.env.GOOGLE_GEMINI_API_KEY && !process.env.NEWCOIN_API_KEY) {
                            generationModelCheckError = '⚠️ Gemini 3 Pro Image 模型当前不可用\n\n请检查 GOOGLE_GEMINI_API_KEY 或 NEWCOIN_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                        }
                    } else if (generationModel === 'alibaba-qwen-max' || generationModel === 'Qwen Image Max') {
                        if (!process.env.ALIBABA_CLOUD_ACCESS_KEY_ID && !process.env.DASHSCOPE_API_KEY) {
                            generationModelCheckError = '⚠️ Qwen Image Max 模型当前不可用\n\n请检查 ALIBABA_CLOUD_ACCESS_KEY_ID 或 DASHSCOPE_API_KEY 环境变量。\n\n建议使用：\n- Doubao Seedream（国内稳定）\n- Gemini 3 Pro Image（需要代理）'
                        }
                    } else if (generationModel === 'volcengine-doubao' || generationModel === 'Doubao Seedream' || generationModel === 'volcengine-doubao-video' || generationModel === 'volcengine-doubao-3d') {
                        if (!process.env.ARK_API_KEY) {
                            generationModelCheckError = '⚠️ 火山引擎模型当前不可用\n\n请检查 ARK_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Gemini 3 Pro Image（需要代理）'
                        }
                    } else if (generationModel?.startsWith('kling-')) {
                        if (!process.env.KLING_ACCESS_KEY || !process.env.KLING_SECRET_KEY) {
                            generationModelCheckError = '⚠️ 可灵模型当前不可用\n\n请检查 KLING_ACCESS_KEY 和 KLING_SECRET_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                        }
                    } else if (generationModel === 'replicate-flux-pro' || generationModel === 'replicate-flux-schnell') {
                        if (!process.env.REPLICATE_API_TOKEN) {
                            generationModelCheckError = '⚠️ Replicate 模型当前不可用\n\n请检查 REPLICATE_API_TOKEN 环境变量。\n\n建议使用国内模型：\n- Qwen Image Max\n- Doubao Seedream'
                        }
                    } else if (generationModel === 'openai-dalle3' || generationModel === 'GPT Image 1.5') {
                        if (!process.env.OPENAI_API_KEY) {
                            generationModelCheckError = '⚠️ OpenAI DALL-E 3 模型当前不可用\n\n请检查 OPENAI_API_KEY 环境变量。\n\n建议使用国内模型：\n- Qwen Image Max\n- Doubao Seedream'
                        }
                    }

                    if (generationModelCheckError) {
                        // 发送错误消息
                        safeSend('step', {
                            step: 'error',
                            content: generationModelCheckError
                        })

                        // 保存错误消息到数据库
                        await prisma.message.create({
                            data: {
                                projectId,
                                role: 'agent',
                                content: generationModelCheckError,
                                type: 'text',
                                metadata: JSON.stringify({
                                    agent: 'lumen',
                                    error: true,
                                    errorType: 'model_not_available',
                                    selectedModel: generationModel
                                })
                            }
                        })

                        safeSend('done', { success: false, error: generationModelCheckError })

                        try {
                            controller.close()
                        } catch (e) {
                            console.warn('[StreamChat] Controller already closed')
                        }
                        return
                    }
                    // ========== 生成模型可用性检查结束 ==========

                    // 模型可用，现在可以发送"开始生成"消息
                    const modelDisplayName = generationModel === 'gemini-2.5-flash-image' ? 'Gemini 3 Pro Image' :
                        generationModel === 'alibaba-qwen-max' ? 'Qwen Image Max' :
                            generationModel === 'volcengine-doubao-video' ? 'Doubao Seedance' :
                                generationModel === 'volcengine-doubao-3d' ? 'Doubao Seed3D' :
                                    generationModel === 'kling-v2-1' ? 'Kling v2.1' :
                                        generationModel === 'veo-3.1' ? 'Veo 3.1' :
                                            generationModel === 'sora-2-pro' ? 'Sora 2' :
                                                generationModel === 'veo-3.1-fast' ? 'Veo 3.1 Fast' :
                                                    generationModel || 'Nano Banana Pro'

                    const estimatedTime = generationModel === 'gemini-2.5-flash-image' ? 120 :
                        generationModel === 'alibaba-qwen-max' ? 90 :
                            generationModel === 'volcengine-doubao-video' ? 180 :
                                generationModel === 'volcengine-doubao-3d' ? 150 :
                                    generationModel === 'kling-v2-1' ? 120 :
                                        generationModel === 'veo-3.1' ? 180 :
                                            generationModel === 'sora-2-pro' ? 180 :
                                                generationModel === 'veo-3.1-fast' ? 60 : 120

                    const estimatedMinutes = Math.ceil(estimatedTime / 60)

                    // 告诉用户即将开始生成，并说明预计时间
                    const generationNotice = skillOutputType === 'video'
                        ? `现在开始生成视频，使用 ${modelDisplayName} 模型，预计需要 ${estimatedMinutes} 分钟。`
                        : skillOutputType === '3d'
                            ? `现在开始生成3D模型，使用 ${modelDisplayName} 模型，预计需要 ${estimatedMinutes} 分钟。`
                            : `现在开始生成设计图，使用 ${modelDisplayName} 模型，预计需要 ${estimatedMinutes} 分钟。`

                    safeSend('step', {
                        step: 'thinking',
                        title: '开始生成',
                        content: generationNotice
                    })

                    // 保存生成通知消息
                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: generationNotice,
                            type: 'text',
                            metadata: JSON.stringify({
                                agent: 'lumen',
                                model: generationModel,
                                estimatedTime: estimatedTime
                            })
                        }
                    })

                    // 🔥 Batch Generation Loop - supports both multiple products AND imageCount
                    // Priority: targetProducts > imageCount > default (1)
                    const requestedImageCount = Math.min(Math.max(analysis.imageCount || 1, 1), 10) // Cap at 10
                    const iterationCount = targetProducts.length > 0 ? targetProducts.length : requestedImageCount
                    const generatedResults: { product: string | null, imageUrl: string, videoUrl: string, modelUrl: string, imageIndex: number }[] = []

                    // Log multi-image generation intent
                    if (requestedImageCount > 1 && targetProducts.length === 0) {
                        console.log(`[StreamChat] Sequential multi-image generation: ${requestedImageCount} images requested`)
                        safeSend('step', {
                            step: 'thinking',
                            title: '多图生成模式',
                            content: `将为您逐张生成 ${requestedImageCount} 张风格一致的设计`
                        })
                    }

                    for (let i = 0; i < iterationCount; i++) {
                        // For product-based generation, use product name; for imageCount, use index
                        const product = targetProducts.length > 0 ? targetProducts[i] : null
                        const isMultiImageMode = targetProducts.length === 0 && requestedImageCount > 1

                        // Prepare prompt and status content
                        let currentPrompt = finalPrompt
                        let statusContent = skillOutputType === 'video' ? '正在生成视频...' : skillOutputType === '3d' ? '正在生成3D模型...' : '正在生成您的设计...'

                        if (product) {
                            // Inject product name into prompt
                            currentPrompt = finalPrompt.replace('User request:', `User request (Design target: ${product}):`)
                            statusContent = `正在生成 ${product} 设计... (${i + 1}/${iterationCount})`
                        } else if (isMultiImageMode) {
                            // Multi-image generation with consistent style
                            // 🔥 Check for sequential prompts
                            if (analysis.sequentialPrompts && analysis.sequentialPrompts[i]) {
                                currentPrompt = analysis.sequentialPrompts[i]
                            }
                            statusContent = `正在生成第 ${i + 1}/${requestedImageCount} 张图片...`
                        }

                        // Send generation step
                        safeSend('step', {
                            step: 'generating',
                            content: statusContent,
                            modelName: modelDisplayName,
                            estimatedTime: estimatedTime,
                            startTime: Date.now()
                        })

                        // Call Generation API
                        const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                prompt: currentPrompt,
                                model: generationModel,
                                agentType: 'lumen',
                                projectId,
                                referenceImages,
                                outputType: skillOutputType,
                                skillId: skillUsed && detectedSkill ? detectedSkill.id : undefined
                            })
                        })

                        if (!genResponse.ok) {
                            const errorData = await genResponse.json()
                            let errorMessage = errorData.error || '生成失败'
                            if (genResponse.status === 429 || errorMessage.includes('quota exceeded')) {
                                errorMessage = '⚠️ API 请求次数已达到限制'
                            }
                            const errorPrefix = product ? `${product} ` : (isMultiImageMode ? `第${i + 1}张 ` : '')
                            safeSend('step', { step: 'error', content: `${errorPrefix}生成失败: ${errorMessage}` })
                            continue
                        }

                        const genResult = await genResponse.json()
                        const imageUrl = genResult.imageUrl || genResult.imageBase64 || ''
                        const videoUrl = genResult.videoUrl || ''
                        const modelUrl = genResult.modelUrl || ''

                        if (imageUrl || videoUrl || modelUrl) {
                            generatedResults.push({ product, imageUrl, videoUrl, modelUrl, imageIndex: i + 1 })

                            // Save to GeneratedFile
                            await prisma.generatedFile.create({
                                data: {
                                    projectId,
                                    fileType: videoUrl ? 'video' : modelUrl ? '3d' : 'image',
                                    fileUrl: videoUrl || modelUrl || imageUrl,
                                    thumbnail: videoUrl || modelUrl ? imageUrl : undefined,
                                    prompt: currentPrompt,
                                    model: generationModel,
                                    agent: 'lumen',
                                    metadata: JSON.stringify({
                                        product,
                                        imageIndex: isMultiImageMode ? i + 1 : undefined,
                                        totalImages: isMultiImageMode ? requestedImageCount : undefined,
                                        outputType: skillOutputType,
                                        autoSelected: autoModelSelection,
                                        hasReferenceImages: hasImages || searchImages.length > 0,
                                        skillUsed: skillUsed && detectedSkill ? detectedSkill.id : null,
                                        skillName: skillUsed && detectedSkill ? detectedSkill.name : null
                                    })
                                }
                            })

                            // Send individual completion step
                            // For batch, send 'complete' means one item shows up
                            const completionContent = product
                                ? `${product} 设计完成`
                                : (isMultiImageMode ? `第 ${i + 1}/${requestedImageCount} 张完成` : '设计完成')

                            safeSend('step', {
                                step: 'complete',
                                content: completionContent,
                                imageUrl: imageUrl,
                                videoUrl: videoUrl,
                                modelUrl: modelUrl,
                                title: product || (isMultiImageMode ? `图片 ${i + 1}` : undefined),
                                isCollapsible: iterationCount > 1 // Collapse intermediate steps if batch
                            })
                        }
                    }

                    // ========== Final Summary & Persistence ==========
                    if (generatedResults.length === 0) {
                        safeSend('done', { success: false, error: '生成失败，请重试' })
                        try { controller.close() } catch (e) { }
                        return
                    }

                    const allImageUrls = generatedResults.map(r => r.imageUrl).filter(Boolean)
                    const allVideoUrls = generatedResults.map(r => r.videoUrl).filter(Boolean)
                    const allModelUrls = generatedResults.map(r => r.modelUrl).filter(Boolean)

                    let summary = ''
                    const isMultiImageGeneration = targetProducts.length === 0 && requestedImageCount > 1

                    if (targetProducts.length > 1) {
                        // Product-based batch generation
                        summary = `完成！已为您批量生成了 ${generatedResults.length} 款设计：${generatedResults.map(r => r.product).join('、')}。`
                    } else if (isMultiImageGeneration && generatedResults.length > 1) {
                        // Multi-image generation (imageCount mode) - include request context for continuity
                        const requestSummary = effectiveMessage.length > 50 ? effectiveMessage.substring(0, 50) + '...' : effectiveMessage
                        summary = `完成！已根据您的请求「${requestSummary}」逐张生成了 ${generatedResults.length} 张图片（编号 1-${generatedResults.length}）。如果某张图片不符合预期，请告诉我是第几张，我可以重新生成。`
                    } else {
                        let baseSummary = (skillOutputType === 'video') ? `完成！我已使用 ${modelDisplayName} 为您生成了视频。`
                            : (skillOutputType === '3d') ? `完成！我已使用 ${modelDisplayName} 为您生成了3D模型。`
                                : (skillUsed && detectedSkill) ? `完成！我已使用【${detectedSkill.name}】为您生成了专业的${detectedSkill.category}。`
                                    : `完成！我已使用 ${modelDisplayName} 为您生成了设计。`

                        if (allImageUrls.length === 1 && !allVideoUrls.length && !allModelUrls.length) {
                            try {
                                const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
                                const summaryResponse = await fetch(`${baseUrl}/compatible-mode/v1/chat/completions`, {
                                    method: 'POST',
                                    headers: {
                                        'Authorization': `Bearer ${apiKey}`,
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({
                                        model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
                                        messages: [
                                            { role: 'system', content: '你是专业设计师，请简要分析生成的设计图。' },
                                            { role: 'user', content: [{ type: 'text', text: '请分析这张设计图，100字以内。' }, { type: 'image_url', image_url: { url: allImageUrls[0] } }] }
                                        ],
                                        max_tokens: 300
                                    })
                                })
                                if (summaryResponse.ok) {
                                    const res = await summaryResponse.json()
                                    if (res.choices?.[0]?.message?.content) summary = res.choices[0].message.content
                                }
                            } catch (e) { console.error('Summary error', e) }
                        }
                        if (!summary) summary = baseSummary
                    }

                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: summary,
                            type: skillOutputType === 'video' ? 'video' : 'image',
                            metadata: JSON.stringify({
                                images: allImageUrls,
                                video: allVideoUrls[0],
                                model3d: allModelUrls[0],
                                productList: generatedResults.map(r => r.product),
                                agent: 'lumen',
                                model: generationModel,
                                outputType: skillOutputType
                            })
                        }
                    })

                    safeSend('step', {
                        step: 'complete',
                        content: summary,
                        images: allImageUrls,
                        isCollapsible: false
                    })

                    safeSend('done', { success: true, projectId })

                    try {
                        controller.close()
                    } catch (e) {
                        console.warn('[StreamChat] Controller already closed')
                    }
                    return
                }
                // ========== 快速模式结束 ==========

                // ========== 阶段 3: 深度执行（思考模式专属） ==========
                const specialistName = analysis.agent === 'vireo' ? '品牌专家 Vireo' :
                    analysis.agent === 'poster' ? '海报专家 Poster' :
                        analysis.agent === 'ipman' ? '角色专家 IPMan' :
                            analysis.agent === 'cameron' ? '故事板专家 Cameron' : '设计专家 Lumen'

                controller.enqueue(sendEvent('step', {
                    step: 'thinking',
                    title: '设计中心受理转接',
                    content: `您的需求已分配给 ${specialistName}，${hasImages ? '正在分析参考图并制定策略...' : '正在根据您的描述制定设计策略...'}`,
                    isLoading: true
                }))
                await new Promise(r => setTimeout(r, 600))

                // 网络搜索步骤（如果启用了联网模式）
                let searchImages: string[] = []
                if (networkMode && !hasImages) {
                    try {
                        controller.enqueue(sendEvent('step', {
                            step: 'searching',
                            title: '联网搜索参考图片',
                            content: `正在网络上搜索"${effectiveMessage}"相关的设计参考...`,
                            isLoading: true
                        }))

                        // 调用搜索 API
                        const searchResponse = await fetch(`${request.nextUrl.origin}/api/search`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                query: `${effectiveMessage} design inspiration`,
                                type: 'image',
                                limit: 6
                            })
                        })

                        if (searchResponse.ok) {
                            const searchResult = await searchResponse.json()
                            searchImages = searchResult.images?.map((img: any) => img.url).slice(0, 6) || []

                            if (searchImages.length > 0) {
                                controller.enqueue(sendEvent('step', {
                                    step: 'gallery',
                                    title: `找到 ${searchImages.length} 张参考图片`,
                                    images: searchImages,
                                    isExpanded: true
                                }))

                                // 保存搜索结果消息
                                await prisma.message.create({
                                    data: {
                                        projectId,
                                        role: 'agent',
                                        content: `我从网络上找到了 ${searchImages.length} 张相关的设计参考图片`,
                                        type: 'gallery',
                                        metadata: JSON.stringify({ images: searchImages })
                                    }
                                })
                            } else {
                                controller.enqueue(sendEvent('step', {
                                    step: 'thinking',
                                    content: '未找到合适的参考图片，将根据您的描述直接生成设计'
                                }))
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Search error:', e)
                        controller.enqueue(sendEvent('step', {
                            step: 'thinking',
                            content: '网络搜索遇到问题，将根据您的描述直接生成设计'
                        }))
                    }
                }

                // Step 4: 制定专业设计策略
                let designStrategy = ''
                try {
                    const persona = AGENT_PERSONAS[analysis.agent as keyof typeof AGENT_PERSONAS] || AGENT_PERSONAS.lumen

                    controller.enqueue(sendEvent('step', {
                        step: 'thinking',
                        title: `${specialistName} 制定策略`,
                        content: `正在为您制定专业的${analysis.category}设计策略...`,
                        isLoading: true
                    }))

                    const strategyResponse = await fetch(`${baseUrl}/api/v1/services/aigc/text-generation/generation`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            model: process.env.ALIBABA_MODEL_TEXT || 'qwen-turbo',
                            input: {
                                messages: [
                                    { role: 'system', content: `${persona.systemPrompt}\n\n请针对用户需求制定一个详细的设计策略。说明你将如何构思、运用哪些元素、色彩和布局。用2-3句话总结。` },
                                    { role: 'user', content: `用户需求: ${effectiveMessage}${hasImages ? '（参考了上传图片）' : ''}` }
                                ]
                            },
                            parameters: { result_format: 'message', max_tokens: 400 }
                        })
                    })

                    if (strategyResponse.ok) {
                        const result = await strategyResponse.json()
                        const content = result.output?.choices?.[0]?.message?.content
                        if (content) {
                            designStrategy = content
                            controller.enqueue(sendEvent('step', {
                                step: 'understanding',
                                title: '设计策略',
                                content: designStrategy
                            }))

                            // 保存策略消息
                            await prisma.message.create({
                                data: {
                                    projectId,
                                    role: 'agent',
                                    content: designStrategy,
                                    type: 'reasoning',
                                    metadata: JSON.stringify({ agent: analysis.agent })
                                }
                            })
                        }
                    }
                } catch (e) {
                    console.error('[StreamChat] Strategy generation error:', e)
                }

                // Step 5: 准备生成参数（但先不发送"生成中"消息）
                const negativeConstraints = "NO watermark, NO distorted elements."

                // 🔥 如果有搜索到的图片或历史图片，使用它们作为参考
                const referenceImages = hasImages
                    ? images.slice(0, 3)
                    : (historyImages.length > 0 ? historyImages.slice(0, 3)
                        : (searchImages.length > 0 ? searchImages.slice(0, 3) : undefined))

                const hasReferenceImages = hasImages || historyImages.length > 0 || searchImages.length > 0
                const basePrompt = designStrategy || effectiveMessage

                // 🔥 如果检测到具体产品（如 T恤、包装等），使用实物模型（Mockup）模板
                // 结合 AI 识别结果和白名单兜底
                const physicalProducts = ['t-shirt', 't恤', '衣服', 'packaging', '包装', 'bottle', '瓶子', 'cup', '杯子', 'poster', '海报', 'bag', '袋子', 'book', '书', 'mobile', '手机', 'screen', '屏幕', 'mockup']
                const categoryLower = (analysis.category || '').toLowerCase()
                const isPhysicalProduct = analysis.isPhysicalMockup || physicalProducts.some(p => categoryLower.includes(p))

                let finalPrompt = ''
                if (hasReferenceImages) {
                    finalPrompt = isPhysicalProduct
                        ? `A professional high-quality product mockup of a ${analysis.category}, featuring a design based on: ${basePrompt}. The design should follow the style of the reference images. Realistic textures, studio lighting, highly detailed.`
                        : `Professional ${analysis.category}. Target: ${basePrompt}. Style: similar to reference images. ${negativeConstraints}`
                } else {
                    finalPrompt = isPhysicalProduct
                        ? `A professional high-quality product mockup of a ${analysis.category}, featuring a design based on: ${basePrompt}. Realistic textures, studio lighting, highly detailed.`
                        : `Professional ${analysis.category}. ${basePrompt}. ${negativeConstraints}`
                }

                const deepThinkingModel = finalModelId || 'gemini-2.5-flash-image'

                // ========== 再次检查生成模型的可用性（深度思考模式） ==========
                let deepModelCheckError = ''

                if (deepThinkingModel === 'gemini-2.5-flash-image' || deepThinkingModel === 'Gemini 3 Pro Image') {
                    if (!process.env.GOOGLE_GEMINI_API_KEY && !process.env.NEWCOIN_API_KEY) {
                        deepModelCheckError = '⚠️ Gemini 3 Pro Image 模型当前不可用\n\n请检查 GOOGLE_GEMINI_API_KEY 或 NEWCOIN_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                    }
                } else if (deepThinkingModel === 'alibaba-qwen-max' || deepThinkingModel === 'Qwen Image Max') {
                    if (!process.env.ALIBABA_CLOUD_ACCESS_KEY_ID && !process.env.DASHSCOPE_API_KEY) {
                        deepModelCheckError = '⚠️ Qwen Image Max 模型当前不可用\n\n请检查 ALIBABA_CLOUD_ACCESS_KEY_ID 或 DASHSCOPE_API_KEY 环境变量。\n\n建议使用：\n- Doubao Seedream（国内稳定）\n- Gemini 3 Pro Image（需要代理）'
                    }
                } else if (deepThinkingModel === 'volcengine-doubao' || deepThinkingModel === 'Doubao Seedream' || deepThinkingModel === 'volcengine-doubao-video' || deepThinkingModel === 'volcengine-doubao-3d') {
                    if (!process.env.ARK_API_KEY) {
                        deepModelCheckError = '⚠️ 火山引擎模型当前不可用\n\n请检查 ARK_API_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Gemini 3 Pro Image（需要代理）'
                    }
                } else if (deepThinkingModel?.startsWith('kling-')) {
                    if (!process.env.KLING_ACCESS_KEY || !process.env.KLING_SECRET_KEY) {
                        deepModelCheckError = '⚠️ 可灵模型当前不可用\n\n请检查 KLING_ACCESS_KEY 和 KLING_SECRET_KEY 环境变量。\n\n建议使用：\n- Qwen Image Max（国内稳定）\n- Doubao Seedream（国内稳定）'
                    }
                } else if (deepThinkingModel === 'replicate-flux-pro' || deepThinkingModel === 'replicate-flux-schnell') {
                    if (!process.env.REPLICATE_API_TOKEN) {
                        deepModelCheckError = '⚠️ Replicate 模型当前不可用\n\n请检查 REPLICATE_API_TOKEN 环境变量。\n\n建议使用国内模型：\n- Qwen Image Max\n- Doubao Seedream'
                    }
                } else if (deepThinkingModel === 'openai-dalle3' || deepThinkingModel === 'GPT Image 1.5') {
                    if (!process.env.OPENAI_API_KEY) {
                        deepModelCheckError = '⚠️ OpenAI DALL-E 3 模型当前不可用\n\n请检查 OPENAI_API_KEY 环境变量。\n\n建议使用国内模型：\n- Qwen Image Max\n- Doubao Seedream'
                    }
                }

                if (deepModelCheckError) {
                    // 发送错误消息
                    controller.enqueue(sendEvent('step', {
                        step: 'error',
                        content: deepModelCheckError
                    }))

                    // 保存错误消息到数据库
                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: deepModelCheckError,
                            type: 'text',
                            metadata: JSON.stringify({
                                agent: analysis.agent,
                                error: true,
                                errorType: 'model_not_available',
                                selectedModel: deepThinkingModel
                            })
                        }
                    })

                    controller.enqueue(sendEvent('done', { success: false, error: deepModelCheckError }))
                    controller.close()
                    return
                }
                // ========== 生成模型可用性检查结束 ==========

                // 模型可用，现在可以发送"生成中"消息
                const modelDisplayName = deepThinkingModel === 'gemini-2.5-flash-image' ? 'Gemini 3 Pro Image' :
                    deepThinkingModel === 'alibaba-qwen-max' ? 'Qwen Image Max' :
                        deepThinkingModel === 'volcengine-doubao-video' ? 'Doubao Seedance' :
                            deepThinkingModel === 'volcengine-doubao-3d' ? 'Doubao Seed3D' :
                                deepThinkingModel || 'Nano Banana Pro'

                // 估算生成时间（秒）
                const estimatedTime = deepThinkingModel === 'gemini-2.5-flash-image' ? 120 :
                    deepThinkingModel === 'alibaba-qwen-max' ? 90 :
                        deepThinkingModel === 'volcengine-doubao-video' ? 180 :
                            deepThinkingModel === 'volcengine-doubao-3d' ? 150 : 120

                const generatingContent = hasImages
                    ? `基于图片分析，我将为您生成相似风格的${analysis.category}：`
                    : `现在我为您设计${analysis.category}：`

                const startTime = Date.now()

                controller.enqueue(sendEvent('step', {
                    step: 'generating',
                    content: generatingContent,
                    modelName: modelDisplayName,
                    estimatedTime: estimatedTime,
                    startTime: startTime
                }))

                // Step 5: Generation
                const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        prompt: finalPrompt,
                        model: deepThinkingModel,
                        agentType: analysis.agent,
                        projectId,
                        referenceImages,
                        outputType: outputType  // 传递输出类型
                    })
                })

                let imageUrl = ''
                let videoUrl = ''
                let modelUrl = ''

                if (!genResponse.ok) {
                    // 处理生成失败的情况
                    const errorData = await genResponse.json()
                    let errorMessage = errorData.error || '生成失败'

                    // 检查是否是 429 错误（请求次数超限）
                    if (genResponse.status === 429 || errorMessage.includes('quota exceeded') || errorMessage.includes('Too Many Requests')) {
                        errorMessage = '⚠️ API 请求次数已达到限制\n\n请稍后再试，或联系管理员增加配额。'
                    } else if (errorData.suggestion) {
                        errorMessage = `${errorMessage}\n\n${errorData.suggestion}`
                    }

                    // 发送错误消息
                    controller.enqueue(sendEvent('step', {
                        step: 'error',
                        content: errorMessage
                    }))

                    // 保存错误消息到数据库
                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: errorMessage,
                            type: 'text',
                            metadata: JSON.stringify({
                                agent: analysis.agent,
                                error: true,
                                errorDetails: errorData
                            })
                        }
                    })

                    controller.enqueue(sendEvent('done', { success: false, error: errorMessage }))
                    controller.close()
                    return
                }

                const genResult = await genResponse.json()
                imageUrl = genResult.imageUrl || genResult.imageBase64 || ''
                videoUrl = genResult.videoUrl || ''
                modelUrl = genResult.modelUrl || ''

                // 保存生成的文件到 GeneratedFile 表
                if (imageUrl) {
                    await prisma.generatedFile.create({
                        data: {
                            projectId,
                            fileType: 'image',
                            fileUrl: imageUrl,
                            prompt: effectiveMessage,
                            model: deepThinkingModel,
                            agent: analysis.agent,
                            metadata: JSON.stringify({
                                category: analysis.category,
                                outputType,
                                autoSelected: autoModelSelection,
                                hasReferenceImages: hasImages || searchImages.length > 0
                            })
                        }
                    })
                }

                if (videoUrl) {
                    await prisma.generatedFile.create({
                        data: {
                            projectId,
                            fileType: 'video',
                            fileUrl: videoUrl,
                            thumbnail: imageUrl || undefined,
                            prompt: effectiveMessage,
                            model: deepThinkingModel,
                            agent: analysis.agent,
                            metadata: JSON.stringify({
                                category: analysis.category,
                                outputType,
                                autoSelected: autoModelSelection
                            })
                        }
                    })
                }

                if (modelUrl) {
                    await prisma.generatedFile.create({
                        data: {
                            projectId,
                            fileType: '3d',
                            fileUrl: modelUrl,
                            thumbnail: imageUrl || undefined,
                            prompt: effectiveMessage,
                            model: deepThinkingModel,
                            agent: analysis.agent,
                            metadata: JSON.stringify({
                                category: analysis.category,
                                outputType,
                                autoSelected: autoModelSelection
                            })
                        }
                    })
                }

                // 生成完成后，让 AI 总结图片内容
                let imageSummary = `分析完成！我已根据识别出的设计风格，为您生成了这套${analysis.category || '设计方案'}。`

                if (imageUrl && hasImages) {
                    try {
                        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
                        const summaryResponse = await fetch(`${baseUrl}/compatible-mode/v1/chat/completions`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${apiKey}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
                                messages: [
                                    {
                                        role: 'user',
                                        content: [
                                            {
                                                type: 'image_url',
                                                image_url: { url: imageUrl }
                                            },
                                            {
                                                type: 'text',
                                                text: `请用1-2句话总结这张${analysis.category}的设计特点和风格。格式：完成！我已经为您设计了一张...的${analysis.category}。这张${analysis.category}具有以下特点：...`
                                            }
                                        ]
                                    }
                                ],
                                max_tokens: 300
                            })
                        })

                        if (summaryResponse.ok) {
                            const summaryResult = await summaryResponse.json()
                            const summaryContent = summaryResult.choices?.[0]?.message?.content
                            if (summaryContent) {
                                imageSummary = summaryContent
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Image summary error:', e)
                    }
                }

                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'agent',
                        content: imageSummary,
                        type: outputType === 'video' ? 'video' : 'image',
                        metadata: JSON.stringify({
                            images: imageUrl ? [imageUrl] : [],
                            video: videoUrl,
                            model3d: modelUrl,
                            agent: analysis.agent,
                            model: finalModelId,
                            outputType: outputType,
                            autoSelected: autoModelSelection
                        })
                    }
                })

                controller.enqueue(sendEvent('step', {
                    step: 'complete',
                    content: imageSummary,
                    imageUrl: imageUrl || undefined,
                    videoUrl: videoUrl || undefined,
                    modelUrl: modelUrl || undefined,
                    title: `${analysis.category}`,
                    modelName: modelDisplayName,
                    projectId: projectId
                }))

                controller.enqueue(sendEvent('done', { success: true, projectId }))
                controller.close()

            } catch (error: any) {
                console.error('[StreamChat] Error:', error)
                controller.enqueue(sendEvent('error', { message: error.message || '处理失败' }))
                controller.close()
            }
        }
    })

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
        }
    })
}
