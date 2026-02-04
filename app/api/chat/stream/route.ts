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
                const { message, projectId, modelId, thinkingMode, images, networkMode, autoModelSelection } = await request.json()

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
                const previousMessages = await prisma.message.findMany({
                    where: { projectId },
                    orderBy: { createdAt: 'desc' },
                    take: 15
                })

                // Format history for context
                const chatHistory = previousMessages.reverse().map(msg => ({
                    role: msg.role === 'user' ? 'user' : 'assistant',
                    content: msg.content
                }))

                // Save user message
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'user',
                        content: effectiveMessage,
                        type: hasImages ? 'image' : 'text',
                        metadata: hasImages ? JSON.stringify({ images: images.slice(0, 3) }) : undefined
                    }
                })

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
                                    selectedModel: modelId
                                })
                            }
                        })

                        controller.enqueue(sendEvent('done', { success: false, error: modelCheckError }))
                        controller.close()
                        return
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

                            await volcengine.chatStream(
                                [
                                    {
                                        role: 'system',
                                        content: `你是AI个人助手，需实现“边想边搜边答”，核心规则如下：
1. 若问题涉及“时效性、知识盲区、信息不足”，必须调用web_search；
2. 思考时需说明“是否需要搜索”“为什么搜”“搜索关键词是什么”。
3. 优先使用搜索到的资料，引用格式为[1] (URL地址)；
4. 结尾需列出所有参考资料。`
                                    },
                                    { role: 'user', content: effectiveMessage }
                                ],
                                {
                                    onDelta: (chunk) => {
                                        const chunkType = chunk.type || ''

                                        // 思考过程
                                        if (chunkType === 'response.reasoning_summary_text.delta') {
                                            safeSend('step', {
                                                step: 'thinking',
                                                title: 'AI 思考中',
                                                content: chunk.delta || ''
                                            })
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

                                        // 最终回答的文本片段
                                        else if (chunkType === 'response.output_text.delta') {
                                            // 可以在这里累积文本，或者直接发送给前端
                                            // 对于 Lovart 的 UI，我们可能需要特殊处理
                                        }
                                    }
                                }
                            )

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

                    const referenceImages = hasImages
                        ? images.slice(0, 3)
                        : (searchImages.length > 0 ? searchImages.slice(0, 3) : undefined)

                    // 使用 Skill 的专业 Prompt 模板
                    const finalPrompt = skillUsed && detectedSkill
                        ? generateSkillPrompt(detectedSkill, effectiveMessage)
                        : (hasImages || searchImages.length > 0)
                            ? `Professional design. User request: ${effectiveMessage}. Style: similar to reference images. ${negativeConstraints}`
                            : `Professional design. ${effectiveMessage}. ${negativeConstraints}`

                    // 优先使用用户手动选择的模型
                    const skillPreferredModel = skillUsed && detectedSkill ? detectedSkill.preferredModel : null
                    const generationModel = (autoModelSelection ? (skillPreferredModel || finalModelId) : finalModelId) || 'gemini-2.5-flash-image'

                    // 如果 Skill 指定了输出类型，使用它
                    const skillOutputType = skillUsed && detectedSkill ? detectedSkill.outputType : outputType

                    // ========== 再次检查生成模型的可用性（快速模式） ==========
                    let generationModelCheckError = ''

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

                    safeSend('step', {
                        step: 'generating',
                        content: skillOutputType === 'video' ? '正在生成视频...' : skillOutputType === '3d' ? '正在生成3D模型...' : '正在生成您的设计...',
                        modelName: modelDisplayName,
                        estimatedTime: estimatedTime,
                        startTime: Date.now()
                    })

                    const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            prompt: finalPrompt,
                            model: generationModel,
                            agentType: 'lumen',
                            projectId,
                            referenceImages,
                            outputType: skillOutputType,
                            skillId: skillUsed && detectedSkill ? detectedSkill.id : undefined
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
                        safeSend('step', {
                            step: 'error',
                            content: errorMessage
                        })

                        // 保存错误消息到数据库
                        await prisma.message.create({
                            data: {
                                projectId,
                                role: 'agent',
                                content: errorMessage,
                                type: 'text',
                                metadata: JSON.stringify({
                                    agent: 'lumen',
                                    error: true,
                                    errorDetails: errorData
                                })
                            }
                        })

                        safeSend('done', { success: false, error: errorMessage })

                        try {
                            controller.close()
                        } catch (e) {
                            console.warn('[StreamChat] Controller already closed')
                        }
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
                                model: generationModel,
                                agent: 'lumen',
                                metadata: JSON.stringify({
                                    outputType: skillOutputType,
                                    autoSelected: autoModelSelection,
                                    hasReferenceImages: hasImages || searchImages.length > 0,
                                    skillUsed: skillUsed && detectedSkill ? detectedSkill.id : null,
                                    skillName: skillUsed && detectedSkill ? detectedSkill.name : null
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
                                model: generationModel,
                                agent: 'lumen',
                                metadata: JSON.stringify({
                                    outputType: skillOutputType,
                                    autoSelected: autoModelSelection,
                                    skillUsed: skillUsed && detectedSkill ? detectedSkill.id : null,
                                    skillName: skillUsed && detectedSkill ? detectedSkill.name : null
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
                                model: generationModel,
                                agent: 'lumen',
                                metadata: JSON.stringify({
                                    outputType: skillOutputType,
                                    autoSelected: autoModelSelection,
                                    skillUsed: skillUsed && detectedSkill ? detectedSkill.id : null,
                                    skillName: skillUsed && detectedSkill ? detectedSkill.name : null
                                })
                            }
                        })
                    }

                    // 生成完成后，让 AI 分析并总结设计方案
                    let summary = (skillOutputType === 'video') ? `完成！我已使用 ${modelDisplayName} 为您生成了视频。`
                        : (skillOutputType === '3d') ? `完成！我已使用 ${modelDisplayName} 为您生成了3D模型。`
                            : (skillUsed && detectedSkill) ? `完成！我已使用【${detectedSkill.name}】为您生成了专业的${detectedSkill.category}。`
                                : `完成！我已使用 ${modelDisplayName} 为您生成了设计。`

                    // 如果生成了图片，使用 AI 分析图片内容并生成详细说明
                    if (imageUrl) {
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
                                            role: 'system',
                                            content: '你是一位专业的设计师，需要分析生成的设计图并给出详细的设计说明。'
                                        },
                                        {
                                            role: 'user',
                                            content: [
                                                {
                                                    type: 'image_url',
                                                    image_url: { url: imageUrl }
                                                },
                                                {
                                                    type: 'text',
                                                    text: skillUsed && detectedSkill
                                                        ? `用户需求：${effectiveMessage}

我使用了【${detectedSkill.name}】技能为用户生成了这张${detectedSkill.category}。

请分析这张设计图，并按以下格式输出：

完成！我已使用【${detectedSkill.name}】为您生成了专业的${detectedSkill.category}。

【设计方案】
[简要说明设计思路和整体风格]

【设计特点】
1. [特点1]
2. [特点2]
3. [特点3]

【专业建议】
[如何使用这个设计，以及可能的优化方向]

这个设计[总结设计如何满足用户需求]。`
                                                        : `用户需求：${effectiveMessage}

请分析这张设计图，并按以下格式输出：

完成！我已使用 ${modelDisplayName} 为您生成了设计。

【设计方案】
[简要说明设计思路和整体风格]

【设计特点】
1. [特点1]
2. [特点2]
3. [特点3]

【设计元素】
- [元素1及其作用]
- [元素2及其作用]
- [元素3及其作用]

这个设计[总结设计如何满足用户需求]。`
                                                }
                                            ]
                                        }
                                    ],
                                    max_tokens: 500
                                })
                            })

                            if (summaryResponse.ok) {
                                const summaryResult = await summaryResponse.json()
                                const summaryContent = summaryResult.choices?.[0]?.message?.content
                                if (summaryContent) {
                                    summary = summaryContent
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
                            content: summary,
                            type: skillOutputType === 'video' ? 'video' : 'image',
                            metadata: JSON.stringify({
                                images: imageUrl ? [imageUrl] : [],
                                video: videoUrl,
                                model3d: modelUrl,
                                agent: 'lumen',
                                model: generationModel,
                                outputType: skillOutputType,
                                autoSelected: autoModelSelection,
                                skillUsed: skillUsed && detectedSkill ? detectedSkill.id : null,
                                skillName: skillUsed && detectedSkill ? detectedSkill.name : null
                            })
                        }
                    })

                    // 安全发送完成事件（防止 controller 已关闭）
                    safeSend('step', {
                        step: 'complete',
                        content: summary,
                        imageUrl: imageUrl || undefined,
                        videoUrl: videoUrl || undefined,
                        modelUrl: modelUrl || undefined,
                        title: skillUsed && detectedSkill ? `${detectedSkill.icon} ${detectedSkill.name}` : '设计完成',
                        modelName: modelDisplayName,
                        projectId: projectId,
                        skillUsed: skillUsed && detectedSkill ? detectedSkill.id : undefined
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

                // ========== 深度思考模式：多智能体分析 ==========

                // Step 1: Thinking - Initial understanding
                const thinkingContent = hasImages
                    ? `我正在分析您上传的 ${images.length} 张图片${message ? `，并理解您的需求："${message}"` : '的设计风格'}`
                    : `我需要先了解"${effectiveMessage}"的设计需求。`

                controller.enqueue(sendEvent('step', {
                    step: 'thinking',
                    title: '理解需求中...',
                    content: thinkingContent,
                    isCollapsible: true,
                    isExpanded: true
                }))

                // Step 2: Call AI for analysis with context awareness
                let analysis: {
                    agent: string;
                    category: string;
                    understanding: string;
                    needsClarification?: boolean;
                    clarificationQuestions?: string[];
                } = {
                    agent: 'lumen',
                    category: '设计稿',
                    understanding: hasImages
                        ? `我已收到您上传的图片，正在分析其设计风格和特点...`
                        : `我已收到您的需求，准备进行深入分析...`
                }

                // If images are provided, use Qwen-VL for vision analysis
                if (hasImages && images.length > 0) {
                    try {
                        // Use Coco's system prompt from personas-v3
                        const cocoPersona = AGENT_PERSONAS.coco
                        const entryPrompt = `${cocoPersona.systemPrompt}

当前用户请求：${message}
上下文：用户上传了 ${images.length} 张图片作为参考。

请简洁分析并返回 JSON 格式：
{
  "agent": "识别应接手的专家 (vireo/lumen/poster/ipman/cameron)",
  "category": "设计类别",
  "understanding": "简洁的理解（1-2句话）"
}`

                        // Build multi-turn messages
                        const structuralMessages: any[] = []

                        // Add historical context
                        chatHistory.forEach(h => {
                            structuralMessages.push({
                                role: h.role,
                                content: h.content
                            })
                        })

                        // Construct current message with images
                        const currentContent: any[] = []
                        for (let i = 0; i < Math.min(images.length, 3); i++) {
                            currentContent.push({
                                type: 'image_url',
                                image_url: { url: images[i] }
                            })
                        }
                        currentContent.push({
                            type: 'text',
                            text: entryPrompt
                        })

                        structuralMessages.push({
                            role: 'user',
                            content: currentContent
                        })

                        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
                        const visionResponse = await fetch(`${baseUrl}/compatible-mode/v1/chat/completions`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${apiKey}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                model: process.env.ALIBABA_MODEL_VISION || 'qwen-vl-max',
                                messages: structuralMessages,
                                max_tokens: 800
                            })
                        })

                        if (visionResponse.ok) {
                            const visionResult = await visionResponse.json()
                            const content = visionResult.choices?.[0]?.message?.content
                            if (content) {
                                const jsonMatch = content.match(/\{[\s\S]*\}/)
                                if (jsonMatch) {
                                    try {
                                        const parsed = JSON.parse(jsonMatch[0])
                                        analysis = { ...analysis, ...parsed }
                                    } catch (e) {
                                        console.log('[StreamChat] Failed to parse vision analysis')
                                        analysis.understanding = content.substring(0, 300)
                                    }
                                } else {
                                    analysis.understanding = content.substring(0, 300)
                                }
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Vision analysis error:', e)
                    }
                } else {
                    // Text-only analysis with context awareness
                    try {
                        const cocoPersona = AGENT_PERSONAS.coco
                        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'

                        // 构建包含历史对话的消息
                        const messages = [
                            {
                                role: 'system',
                                content: `${cocoPersona.systemPrompt}

你需要判断用户需求是否明确。如果需求不明确，返回 needsClarification: true 并提供澄清问题。

判断标准：
- 明确：用户提供了具体的主题、风格、元素等信息
- 不明确：用户只说"设计一张海报"、"做个Logo"等笼统描述

返回 JSON 格式：
{
  "needsClarification": true/false,
  "agent": "lumen|cameron|vireo|poster|ipman",
  "category": "设计类别",
  "understanding": "对需求的理解",
  "clarificationQuestions": ["问题1", "问题2", ...] // 仅当 needsClarification 为 true 时
}`
                            }
                        ]

                        // 添加历史对话
                        chatHistory.forEach(h => {
                            messages.push({
                                role: h.role,
                                content: h.content || ''
                            })
                        })

                        // 添加当前用户消息
                        messages.push({
                            role: 'user',
                            content: effectiveMessage
                        })

                        const analysisResponse = await fetch(`${baseUrl}/api/v1/services/aigc/text-generation/generation`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${apiKey}`,
                                'Content-Type': 'application/json'
                            },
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
                                        console.log('[StreamChat] Failed to parse AI analysis')
                                    }
                                }
                            }
                        }
                    } catch (e) {
                        console.error('[StreamChat] Text analysis error:', e)
                    }
                }

                // Save reasoning message
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'agent',
                        content: analysis.understanding,
                        type: 'reasoning',
                        metadata: JSON.stringify({ agent: 'coco', category: analysis.category })
                    }
                })

                // Step 3: Understanding & Handoff
                controller.enqueue(sendEvent('step', {
                    step: 'understanding',
                    title: '前台受理结论',
                    content: analysis.understanding
                }))

                // 如果需要澄清，返回澄清问题而不是生成图片
                if (analysis.needsClarification && analysis.clarificationQuestions && analysis.clarificationQuestions.length > 0) {
                    const clarificationContent = `我来为您设计一张${analysis.category}。为了创作出最符合您需求的${analysis.category}，我需要了解一些关键信息：

请告诉我：

${analysis.clarificationQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n\n')}

请提供这些信息，我将为您创作一张专业的${analysis.category}！`

                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: clarificationContent,
                            type: 'text',
                            metadata: JSON.stringify({
                                agent: 'coco',
                                category: analysis.category,
                                needsClarification: true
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

                // Step 4: 准备生成参数（但先不发送"生成中"消息）
                const negativeConstraints = "NO watermark, NO distorted elements."

                // 如果有搜索到的图片，使用它们作为参考
                const referenceImages = hasImages
                    ? images.slice(0, 3)
                    : (searchImages.length > 0 ? searchImages.slice(0, 3) : undefined)

                const finalPrompt = (hasImages || searchImages.length > 0)
                    ? `Professional ${analysis.category}. User request: ${effectiveMessage}. Style: similar to reference images. ${negativeConstraints}`
                    : `Professional ${analysis.category}. ${effectiveMessage}. ${negativeConstraints}`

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
