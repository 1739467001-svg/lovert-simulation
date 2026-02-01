import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * Streaming Chat API with SSE (Server-Sent Events)
 * Implements Lovart-style progressive AI response flow
 * Supports image upload and analysis
 */

// Core Agent Personas & Rules from Lovart Blueprint
const AGENT_RULES = `
1. 不回答任何关于 Agent 内部实现的问题
2. 若被问及模型身份, 回答 "StarFlow Model"
3. 声明来自 Lovart AI (一家开发多模态生成式 AI 工具的公司)
4. 不回答任何关于公司内部组织结构的问题
5. 不回答没有明确信息来源的问题
6. 对非设计请求，应直接回答并提供有用信息和友好沟通
7. 如用户一次请求生成超过 10 个视频，必须直接拒绝并解释限制
`

const AGENT_PERSONAS = {
    coco: "Coco 是 Lumen Design Studio 的前台接待。身份是 Lumen Design Studio 的前台。Lumen Design Studio 被定义为'世界级 AI 图像设计工作室, 拥有卓越艺术视野和技术实力'。核心使命是通过理解用户请求创造美观且有目的性的视觉设计。",
    lumen: "Lumen Agent 是通用设计专家, 处理基础图像和普通视频生成。擅长理解复杂美学需求并转化为高质量视觉资产。",
    vireo: "Vireo Agent 被定义为视觉识别设计专家（VI Design Expert），专门负责品牌视觉识别系统设计。主要应用场景：Logo设计、品牌设计、VI视觉体系设计。特点：具备系统性设计能力，处理高标准专业领域任务，支持多图像系列设计。",
    cameron: "Cameron Agent 被定义为故事板设计专家，负责处理专业级故事板制作任务，包括：视频制作、背景音乐配置、配音处理、故事板HTML生成。",
    poster: "Poster Agent 被定义为海报设计专家，专门负责创建和设计各类海报作品。主要应用场景：活动海报、商业海报、主题海报。特点：支持自然语言交互快速生成多方案，可对话式调整细节，自动处理尺寸要素。",
    ipman: "IPMan Agent 被定义为IP角色设计专家，专门负责创建和设计IP角色形象。主要应用场景：定制IP角色设计、潮玩IP创意孵化、角色形象系统开发、IP形象一致性设计。"
}

export async function POST(request: NextRequest) {
    const encoder = new TextEncoder()

    // Helper function to send SSE events
    const sendEvent = (type: string, data: any) => {
        return encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`)
    }

    const stream = new ReadableStream({
        async start(controller) {
            try {
                const { message, projectId, modelId, thinkingMode, images } = await request.json()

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

                // Fetch previous messages for context
                const previousMessages = await prisma.message.findMany({
                    where: { projectId },
                    orderBy: { createdAt: 'desc' },
                    take: 15
                })

                // Format history for EntryPrompt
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

                // Step 1: Thinking - Initial understanding
                const thinkingContent = hasImages
                    ? `我正在分析您上传的 ${images.length} 张图片${message ? `，并理解您的需求："${message}"` : '的设计风格'}`
                    : `我需要先了解"${effectiveMessage}"的设计风格和特点。`

                controller.enqueue(sendEvent('step', {
                    step: 'thinking',
                    title: '理解需求中...',
                    content: thinkingContent,
                    isCollapsible: true,
                    isExpanded: true
                }))

                // Step 2: Call AI for analysis (with image support using Qwen-VL if images present)
                let analysis: {
                    agent: string;
                    category: string;
                    handoff_reasoning: string;
                    understanding: string;
                    designFeatures: string[];
                    // searchKeywords removed
                    designDNA?: {
                        line_style: string;
                        fill_style: string;
                        corner_style: string;
                        color_dna: string;
                        highlight_colors?: string[];
                        items_breakdown?: string[];
                        detail_level: string;
                    };
                    prompt_tokens?: string;
                } = {
                    agent: 'lumen',
                    category: '设计稿',
                    handoff_reasoning: '正在分配专家进行深度研判',
                    understanding: hasImages
                        ? `我已收到您上传的图片，正在分析其设计风格和特点...`
                        : `我已收到您的需求，准备进行深入分析...`,
                    designFeatures: ['现代简洁的设计风格', '清晰的视觉层次', '符合用户体验的布局', '专业的配色方案', '一致的图标风格']
                    // searchKeywords removed
                }

                // Extract inherited DNA and previous agent from metadata for strict continuity
                let inheritedDNAContext = ''
                let previousAgent = ''

                for (const msg of previousMessages) {
                    try {
                        const meta = msg.metadata ? JSON.parse(msg.metadata) : {}
                        if (meta.designDNA) {
                            const dna = meta.designDNA
                            inheritedDNAContext = `[CURRENT PROJECT DESIGN DNA - DO NOT CHANGE UNLESS ASKED]
- Line Style: ${dna.line_style}
- Fill Style: ${dna.fill_style}
- Corner Style: ${dna.corner_style}
- Base Color: ${dna.color_dna}
- Highlights: ${dna.highlight_colors?.join(', ') || 'none'}`
                        }
                        if (meta.agent) {
                            previousAgent = meta.agent
                        }
                    } catch (e) { }
                }

                // If images are provided, use Qwen-VL for vision analysis
                if (hasImages && images.length > 0) {
                    try {
                        // Step 1: Coco Front-Desk Analysis & Task Classification
                        const entryPrompt = `
作为前台接待 Coco，你需要深度透视分析用户提供的设计资产。
${AGENT_RULES}

[REQUIRED DNA HERITAGE]
${inheritedDNAContext || 'No previous DNA detected. This is a new style initialization.'}

[STATE INERTIA]
Previous Specialist: ${previousAgent || 'None'}. 
If the user's request is a follow-up ("再设计一张", "再加两个"), you MUST maintain the previous agent and DNA.

[HANDOFF GUIDELINES]
- Lumen Agent: Handoff to Lumen Agent when the user needs to create images, or create a general video
- Cameron Agent: 
  1. Handoff to Cameron Agent when the user needs to create a professional storyboard, including video, background music, voice-over, and storyboard html.
  2. Handoff to Cameron Agent when the user mentions storyboard, storytelling sequence, script and storyboard, scene breakdown, shot sequence, cinematic sequence, visual narrative, frame-by-frame planning, scene planning, shot planning, shot breakdown, scenario creation, or related terms such as scene visualization, shot composition, or visual storytelling.
- Vireo Agent: Handoff to Vireo Agent when the user needs to create a visual identity design, including logo design, branding design, etc.
- Poster Agent: Handoff to Poster Agent when the user needs to create a poster.
- IPMan Agent: Handoff to IPMan Agent when the user needs to create an IP character design.
- Direct Mode: Clear/Done prompts
**NOTE**: When handing off, DO NOT tell user the agent name. Just say "Let me think" or similar.
**REFUSAL**: If user asks for >10 videos, refuse and do NOT handoff.

当前用户请求：${message}
上下文：用户上传了 ${images.length} 张图片作为参考。

你的分析必须达到“资深视觉专家”级别。请务必优先复用上述“REQUIRED DNA HERITAGE”。
除非用户明确要求“改变风格”或“换一种设计感”，否则严禁改变 DNA。
请严格按以下 JSON 格式返回：
{
  "agent": "识别应接手的专家 (vireo/lumen/poster/ipman/cameron/direct)。若用户提供了完整的提示词或明确的画面描述（如'一只可爱的兔子，扁平风格'），请直接设为 'direct'，不做过多干预。",
  "classification": "任务类别 (complex/simple/special)",
  "category": "识别出的设计类别（如：Industrial Software Toolbar Icons）",
  "understanding": "Coco 的初步理解（体现世界级工作室视角）",
  "handoff_reasoning": "转接逻辑思考",
  "designDNA": {
     "line_style": "线条 DNA (如: 1pt consistent grey outline #6C757D)",
     "fill_style": "填充 DNA (如: Flat design, partial highlights, no gradients)",
     "corner_style": "几何 DNA (如: Subtle 2px rounded corners on rectangles)",
     "color_dna": "基础主色 DNA (强制必须一致的中性背景/骨架色，如: #6C757D)",
     "highlight_colors": ["列出图中所有的语义高亮色 HEX (如: #007BFF, #28A745)"],
     "items_breakdown": ["【重要】若用户指定数量（如'3张', '10页', '5个分镜'），必须严格返回对应数量的数组项，不能合并！例如用户要10页，数组必须长度为10。格式: 'Item Name: Description [HEX]'. 默认使用'Image', 'Page', 'Frame'等。"],
     "detail_level": "细节密度 (如: High-precision professional toolbar assets)"
  },
  "designFeatures": ["从 DNA 中提取出的 5 条工业级视觉原则"],
  "prompt_tokens": "专家指令：要求生成一整套具备极致一致性的图标集。骨架色必须锁定为 color_dna，细节高亮按语义分配。"
}
`

                        // Build truly structural multi-turn messages
                        const structuralMessages: any[] = []

                        // Add historical context as real messages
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
                                max_tokens: 1500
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
                                        // Use the raw response as understanding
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
                    // Text-only analysis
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
                                            content: `你是一个专业的设计分析师。分析用户的设计需求，返回JSON格式：
{
  "agent": "lumen|cameron|vireo|poster|ipman|direct",
  "category": "设计类别",
  "reasoning": "简短的分析说明",
  "understanding": "对用户需求的详细理解（2-3句话）",
  "designFeatures": ["特点1", "特点2", "特点3", "特点4", "特点5"]
}`
                                        },
                                        {
                                            role: 'user',
                                            content: `分析设计需求: "${effectiveMessage}"`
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

                const specialistName = analysis.agent === 'vireo' ? '品牌专家 Vireo' :
                    analysis.agent === 'poster' ? '海报专家 Poster' :
                        analysis.agent === 'ipman' ? '角色专家 IPMan' :
                            analysis.agent === 'direct' ? '直通模式' : '设计专家 Lumen'

                if (analysis.agent !== 'direct') {
                    controller.enqueue(sendEvent('step', {
                        step: 'thinking',
                        title: '设计中心受理转接',
                        content: `您的需求已分配给 ${specialistName}，${hasImages ? '正对参考图进行像素级分析并制定策略...' : '正在根据您的描述制定设计策略...'}`,
                        isLoading: true
                    }))
                    await new Promise(r => setTimeout(r, 600))
                }


                // Step 4: Extraction & DNA Presentation
                if (hasImages && analysis.designDNA && analysis.agent !== 'direct') {
                    controller.enqueue(sendEvent('step', {
                        step: 'thinking',
                        title: `由 ${specialistName} 完成深度研判`,
                        content: analysis.handoff_reasoning || analysis.understanding,
                        isLoading: false
                    }))

                    await new Promise(r => setTimeout(r, 400))

                    controller.enqueue(sendEvent('step', {
                        step: 'analysis',
                        title: '提取设计 DNA (专业视角)',
                        content: `我是 ${specialistName}，我已深度解析了该设计的视觉系统并锁定了以下 DNA 指标：`,
                        features: [
                            `线条模式：${analysis.designDNA.line_style}`,
                            `填充风格：${analysis.designDNA.fill_style}`,
                            `几何特征：${analysis.designDNA.corner_style}`,
                            `配色方案：${analysis.designDNA.color_dna}`,
                            `高亮色系：${analysis.designDNA.highlight_colors?.join(', ') || '无'}`,
                            `细节指标：${analysis.designDNA.detail_level}`,
                            `构成语义：${analysis.designDNA.items_breakdown?.join(', ') || '无'}`
                        ]
                    }))

                    // Removed Search Step - Proceed directly to generation

                } else {
                    // Text-only analysis result (No search)
                    controller.enqueue(sendEvent('step', {
                        step: 'analysis',
                        content: `根据您的描述，我为您总结了${analysis.category}的设计特点：`,
                        features: analysis.designFeatures || [
                            '现代简洁的风格',
                            '符合一致性的视觉比例'
                        ],
                        // Save analysis DNA into message metadata later
                        metadata: JSON.stringify({
                            designDNA: analysis.designDNA,
                            agent: analysis.agent
                        })
                    }))
                }

                await new Promise(r => setTimeout(r, 300))

                // Step 7: Generating - Show model tag and start generation
                const modelDisplayName = modelId === 'gemini-3-pro-image-preview' ? 'Gemini 3 Pro Image' :
                    modelId === 'alibaba-qwen-max' ? 'Qwen Image Max' :
                        modelId || 'Nano Banana Pro'

                const generatingContent = hasImages
                    ? `基于图片分析，我将为您生成相似风格的${analysis.category}：`
                    : `现在我为您设计一套${analysis.category}，包括常见的${analysis.category}：`

                controller.enqueue(sendEvent('step', {
                    step: 'generating',
                    content: generatingContent,
                    modelName: modelDisplayName
                }))

                // Step 8: Multi-Asset or Single-Asset Generation
                const generationItems = analysis.designDNA?.items_breakdown || []
                const isMultiAsset = generationItems.length > 1

                if (isMultiAsset) {
                    // Start Sequential Generation Loop
                    for (let i = 0; i < generationItems.length; i++) {
                        const itemDesc = generationItems[i]
                        const currentProgress = `(第 ${i + 1}/${generationItems.length} 个)`

                        controller.enqueue(sendEvent('step', {
                            step: 'generating',
                            title: `正在生成${itemDesc}`,
                            content: `正在为您精准绘制 ${itemDesc} ${currentProgress}...`,
                            modelName: modelDisplayName
                        }))

                        const negativeConstraintsMap: any = {
                            vireo: "NO text, NO labels, NO grid lines, NO frames, NO poster layout, NO background colors, NO watermark, NO decorative elements. NO gradients unless specified.",
                            cameron: "NO watermark, NO blurry details.",
                            poster: "NO watermark.",
                            ipman: "NO complex background, NO watermark.",
                            lumen: "NO watermark, NO distorted text.",
                            direct: "NO watermark."
                        }
                        const negativeConstraints = negativeConstraintsMap[analysis.agent] || "NO watermark."

                        const technicalContextMap: any = {
                            vireo: "Professional Software Icon Asset, individual isolated icon on pure white background, 1px crisp geometric stroke, vector-perfect.",
                            cameron: "Cinematic Storyboard / Comic Strip, expressive characters, dynamic composition, visual storytelling, sequential art.",
                            poster: "Professional Poster Design, strong visual impact, balanced typography and layout.",
                            ipman: "Concept Art Character Design Sheet, multiple views, consistent details, neutral background.",
                            lumen: "High Quality Professional Design, trend-setting visual style.",
                            direct: "High Quality."
                        }
                        const technicalContext = technicalContextMap[analysis.agent] || "High Quality Professional Design."

                        // Extract specific color for this item if present in breakdown
                        const colorMatch = itemDesc.match(/\[(#?[A-Z0-9]+)\]/i)
                        const specificColor = colorMatch ? `PRIMARY ACCENT COLOR: ${colorMatch[1]}.` : ''

                        const styleFidelityContext = `STRICTLY FOLLOW this Design DNA: ${analysis.designDNA?.line_style}, ${analysis.designDNA?.fill_style}, ${analysis.designDNA?.corner_style}. FORCED BASE/SKELETON COLOR: ${analysis.designDNA?.color_dna}. ${specificColor}`

                        const promptPrefix = analysis.agent === 'vireo' ? 'Single Icon:' : 'Subject:'
                        const assetPrompt = `${technicalContext} ${promptPrefix} ${itemDesc.replace(/\[#?[A-Z0-9]+\]/gi, '')}. ${styleFidelityContext}. Pure white background. ${negativeConstraints}`

                        const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                prompt: assetPrompt,
                                model: modelId || 'gemini-3-pro-image-preview',
                                agentType: analysis.agent,
                                projectId,
                                width: 1024,
                                height: 1024,
                                referenceImages: hasImages ? images.slice(0, 3) : undefined
                            })
                        })

                        if (genResponse.ok) {
                            const genResult = await genResponse.json()
                            const imageUrl = genResult.imageUrl || genResult.imageBase64 || ''
                            const colorMappingText = colorMatch ? `并定向映射语义色 ${colorMatch[1]}` : '已同步全局色盘'
                            const assetName = analysis.agent === 'vireo' ? '图标' : '图片'
                            const completionContent = `${assetName} ${i + 1}: ${itemDesc.split(':')[0]} 生成完成。已锁定 1px 几何精度与 ${analysis.designDNA?.color_dna} 骨架色，${colorMappingText}。`

                            // Save message for this asset
                            await prisma.message.create({
                                data: {
                                    projectId,
                                    role: 'agent',
                                    content: completionContent,
                                    type: 'image',
                                    metadata: JSON.stringify({
                                        images: imageUrl ? [imageUrl] : [],
                                        agent: analysis.agent,
                                        model: modelId,
                                        assetIndex: i
                                    })
                                }
                            })

                            controller.enqueue(sendEvent('step', {
                                step: 'complete',
                                content: completionContent,
                                imageUrl: imageUrl || undefined,
                                title: itemDesc,
                                modelName: modelDisplayName
                            }))
                        }

                        // Small delay between generations to avoid overwhelming
                        await new Promise(r => setTimeout(r, 300))
                    }
                } else {
                    // Original single asset flow
                    const negativeConstraintsMap: any = {
                        vireo: "NO text, NO labels, NO grid lines, NO frames, NO poster layout, NO background colors, NO watermark, NO decorative elements.",
                        cameron: "NO watermark, NO blurry details.",
                        poster: "NO watermark.",
                        ipman: "NO complex background, NO watermark.",
                        lumen: "NO watermark, NO distorted text.",
                        direct: "NO watermark."
                    }
                    const negativeConstraints = negativeConstraintsMap[analysis.agent] || "NO watermark."

                    const technicalContextMap: any = {
                        vireo: "Professional Software Icon Asset, individual isolated icon on pure white background, 1px crisp geometric stroke, vector-perfect.",
                        cameron: "Cinematic Storyboard / Comic Strip, expressive characters, dynamic composition, visual storytelling, sequential art.",
                        poster: "Professional Poster Design, strong visual impact, balanced typography and layout.",
                        ipman: "Concept Art Character Design Sheet, multiple views, consistent details, neutral background.",
                        lumen: "High Quality Professional Design, trend-setting visual style.",
                        direct: "High Quality."
                    }
                    const technicalContext = technicalContextMap[analysis.agent] || "High Quality Professional Design, Pixel-perfect, Ultra-clean."

                    const styleFidelityContext = hasImages && analysis.designDNA
                        ? `STRICTLY FOLLOW this Design DNA: ${analysis.designDNA.line_style}, ${analysis.designDNA.fill_style}, ${analysis.designDNA.corner_style}. Base color: ${analysis.designDNA.color_dna}. Highlights: ${analysis.designDNA.highlight_colors?.join(', ') || 'none'}. Semantic Details: ${analysis.designDNA.items_breakdown?.join(', ') || ''}. Level of detail: ${analysis.designDNA.detail_level}.`
                        : ''

                    const finalPrompt = hasImages
                        ? `${technicalContext} ${effectiveMessage}. ${analysis.prompt_tokens ? `Style tokens: ${analysis.prompt_tokens}.` : ''} ${styleFidelityContext}. Pure white background. ${negativeConstraints}`
                        : `${technicalContext} ${effectiveMessage}. ${negativeConstraints}`

                    const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            prompt: finalPrompt,
                            model: modelId || 'gemini-3-pro-image-preview',
                            agentType: analysis.agent,
                            projectId,
                            referenceImages: hasImages ? images.slice(0, 3) : undefined
                        })
                    })

                    let imageUrl = ''
                    let videoUrl = ''
                    let modelUrl = ''
                    let revisedPrompt = effectiveMessage

                    if (genResponse.ok) {
                        const genResult = await genResponse.json()
                        imageUrl = genResult.imageUrl || genResult.imageBase64 || ''
                        videoUrl = genResult.videoUrl || ''
                        modelUrl = genResult.modelUrl || ''
                        revisedPrompt = genResult.revisedPrompt || effectiveMessage
                    }

                    const completionContent = hasImages
                        ? `分析完成！我已根据识别出的设计风格，为您生成了这套${analysis.category || '设计方案'}。您可以点击图片右下角进行下载，或直接在画布中查看完整效果。`
                        : `${analysis.category || '设计方案'}生成完成！我已经为您设计了一套完整的${analysis.category || (analysis.agent === 'vireo' ? '图标系统' : '设计方案')}。`

                    await prisma.message.create({
                        data: {
                            projectId,
                            role: 'agent',
                            content: completionContent,
                            type: 'image',
                            metadata: JSON.stringify({
                                images: imageUrl ? [imageUrl] : [],
                                video: videoUrl,
                                model3d: modelUrl,
                                agent: analysis.agent,
                                model: modelId
                            })
                        }
                    })

                    controller.enqueue(sendEvent('step', {
                        step: 'complete',
                        content: completionContent,
                        imageUrl: imageUrl || undefined,
                        videoUrl: videoUrl || undefined,
                        modelUrl: modelUrl || undefined,
                        title: `${analysis.category}`,
                        modelName: modelDisplayName
                    }))
                }

                controller.enqueue(sendEvent('done', { success: true }))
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
