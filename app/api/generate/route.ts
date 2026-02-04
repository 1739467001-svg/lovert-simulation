import { NextRequest, NextResponse } from 'next/server'
import { modelRouter } from '@/lib/models/router'
import { ModelType } from '@/lib/models/types'
import { visionAI } from '@/lib/ai/vision-provider'
import { AGENT_PERSONAS } from '@/lib/agent/personas-v3'
import { getAgentModelConfig } from '@/lib/agent/config'
import { AgentType } from '@/lib/agent/personas-v3'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { prompt, model, width, height, quality, agentType, images, referenceImages, context } = body

        console.log('========================================')
        console.log('[图片生成 API] 收到生成请求')
        console.log('[图片生成 API] 模型:', model)
        console.log('[图片生成 API] Agent:', agentType || 'lumen')
        console.log('[图片生成 API] 提示词长度:', prompt?.length || 0)
        console.log('[图片生成 API] 提示词:', prompt)

        if (!prompt) {
            console.log('[图片生成 API] ❌ 错误：缺少提示词')
            return NextResponse.json(
                { error: 'Prompt is required' },
                { status: 400 }
            )
        }

        // 兼容两种参数名：images 和 referenceImages
        const finalImages = images || referenceImages

        if (finalImages && finalImages.length > 0) {
            console.log('[图片生成 API] 📷 参考图片数量:', finalImages.length)
        } else {
            console.log('[图片生成 API] 📷 无参考图片（纯文本生成）')
        }

        // Map UI model names to ModelType
        // 使用用户选择的模型，不做自动降级
        let modelType: ModelType = ModelType.ALIBABA_QWEN_MAX // 默认值
        let useKling = false

        if (model === 'Gemini 3 Pro Image' || model === 'gemini-3-pro-image-preview') {
            modelType = ModelType.NEWCOIN_GEMINI
        } else if (model === 'Replicate Flux Pro' || model === 'replicate-flux-pro') {
            modelType = ModelType.REPLICATE_FLUX_PRO
        } else if (model === 'GPT Image 1.5' || model === 'openai-dalle3') {
            modelType = ModelType.OPENAI_DALLE3
        } else if (model === 'Flux Schnell' || model === 'replicate-flux-schnell') {
            modelType = ModelType.REPLICATE_FLUX_SCHNELL
        } else if (model === 'Tongyi Wanxiang' || model === 'alibaba-tongyi') {
            modelType = ModelType.ALIBABA_TONGYI
        } else if (model === 'Qwen Image Max' || model === 'alibaba-qwen-max') {
            modelType = ModelType.ALIBABA_QWEN_MAX
        } else if (model === 'qwen-image-edit-max' || model === 'qwen-image-edit-plus') {
            modelType = ModelType.ALIBABA_QWEN_EDIT
        } else if (model === 'Doubao Seedream' || model === 'volcengine-doubao') {
            modelType = ModelType.VOLCENGINE_DOUBAO
        } else if (model === 'Doubao Seedance' || model === 'volcengine-doubao-video') {
            modelType = ModelType.VOLCENGINE_DOUBAO_VIDEO
            // Doubao Seedance 是视频模型，需要特殊处理
            useKling = false // 不使用 Kling API
        } else if (model === 'Doubao Seed3D' || model === 'volcengine-doubao-3d') {
            modelType = ModelType.VOLCENGINE_DOUBAO_3D
        } else if (model === 'zaiwen-nano-banana' || model === 'Nano Banana Pro 4K') {
            modelType = ModelType.ZAIWEN_NANO_BANANA
        } else if (model === 'zaiwen-seedream' || model === 'Seedream 4.0 Pro') {
            modelType = ModelType.ZAIWEN_SEEDREAM
        } else if (model === 'zaiwen-flux' || model === 'FLUX.2 Pro') {
            modelType = ModelType.ZAIWEN_FLUX
        } else if (model === 'veo-3.1' || model === 'Veo 3.1') {
            modelType = ModelType.VEO_3_1
        } else if (model === 'sora-2-pro' || model === 'Sora 2') {
            modelType = ModelType.SORA_2
        } else if (model === 'veo-3.1-fast' || model === 'Veo 3.1 Fast') {
            modelType = ModelType.VEO_3_FAST
        } else if (model?.startsWith('kling-') || model === 'kling-image-o1' || model === 'kling-multi-image2image' || model === 'kling-video-o1' || model === 'kling-ai-multi-shot' || model === 'kling-image-recognize') {
            // 可灵模型（包括 Omni-Image、Multi-Image2Image、Omni-Video、Text2Video、AI Multi-Shot、Image Recognize）
            useKling = true
        }

        // Zaiwen AI models also support native image understanding (passing as referenceImages)
        const useZaiwen = modelType === ModelType.ZAIWEN_NANO_BANANA || modelType === ModelType.ZAIWEN_SEEDREAM || modelType === ModelType.ZAIWEN_FLUX ||
            modelType === ModelType.VEO_3_1 || modelType === ModelType.SORA_2 || modelType === ModelType.VEO_3_FAST
        const isZaiwenVideo = modelType === ModelType.VEO_3_1 || modelType === ModelType.SORA_2 || modelType === ModelType.VEO_3_FAST

        // 如果有图片，使用 Vision AI 进行深度理解
        // 注意：可灵模型和 Zaiwen 模型不需要 Vision AI 分析，因为它本身支持图片理解
        let imageUnderstanding = ''
        if (finalImages && finalImages.length > 0 && !useKling && !useZaiwen) {
            console.log(`[API /generate] Analyzing ${finalImages.length} reference images with Vision AI...`)

            const agentPersona = agentType ? AGENT_PERSONAS[agentType as AgentType] : AGENT_PERSONAS[AgentType.LUMEN]

            const visionPrompt = `You are ${agentPersona.name}, ${agentPersona.role}.

Analyze these reference images in detail for design generation:
1. Visual Style: What is the overall aesthetic, mood, and artistic style?
2. Color Palette: What colors are dominant? What is the color scheme?
3. Composition: How is the space used? (Do not describe the specific objects)
4. Stylistic Elements: Describe the lines, textures, and artistic techniques used.
5. Typography: If text is present, describe the *style* of the font (bold, serif, etc.) without focusing on the specific letters.
6. Design Patterns: Abstract design patterns or motifs.
7. Technical Details: Resolution, quality, lighting, perspective, etc.

Provide a detailed analysis strictly focusing on the **visual style, colors, and composition**. 
CRITICAL: Do **NOT** describe the specific subject matter content (e.g., do not say "features a cat" or "shows a letter M"). Describe the *shapes* and *visual approach* instead.
Do NOT provide suggestions on what to generate.`

            try {
                const visionResult = await visionAI.analyze({
                    images: finalImages.slice(0, 3), // 最多分析3张图片
                    prompt: visionPrompt,
                    maxTokens: 2000
                })

                imageUnderstanding = visionResult.content
                console.log(`[API /generate] Vision analysis complete (${visionResult.provider})`)
                console.log(`[API /generate] Analysis length: ${imageUnderstanding.length} chars`)
            } catch (error: any) {
                console.warn(`[API /generate] Vision analysis failed: ${error.message}`)
                // 继续执行，但没有图片理解
            }
        } else if (finalImages && finalImages.length > 0 && useKling) {
            console.log(`[API /generate] Skipping Vision AI analysis for Kling model (Kling has native image understanding)`)
        }

        // 构建增强的提示词
        let enhancedPrompt = prompt

        // 如果有图片理解结果，将其融入提示词
        if (imageUnderstanding) {
            enhancedPrompt = `
USER REQUEST (Subject to Generate):
${prompt}

STYLE REFERENCE (Visual Style Only):
${imageUnderstanding}

INSTRUCTIONS:
1. PRIMARY GOAL: Generate the SUBJECT defined in "USER REQUEST".
2. VISUAL STYLE: Apply the aesthetic style described in "STYLE REFERENCE" to your subject.
3. CONTENT SEPARATION: The "STYLE REFERENCE" describes the *look*, not the *content*. 
   - If User Request is "T-shirt" and Style Reference describes "geometric logo", generate a T-shirt *featuring* that geometric logo style.
   - Do NOT just generate the reference image content again.`
        }

        // Strategy: Only add generic agent styles if the prompt doesn't already 
        // seem like a high-fidelity Design DNA prompt (which usually contains "DNA")
        const isTechnicalPrompt = prompt.toLowerCase().includes('strictly follow') || prompt.toLowerCase().includes('dna')

        if (agentType && !isTechnicalPrompt && !imageUnderstanding) {
            const agentStyles: Record<string, string> = {
                'vireo': 'professional logo design, clean, minimalist, vector art style',
                'poster': 'poster design, bold typography, eye-catching layout',
                'ipman': 'character design, consistent style, appealing personality',
                'cameron': 'cinematic composition, dramatic lighting, film quality',
                'lumen': 'high quality, detailed, professional design'
            }
            const style = agentStyles[agentType] || agentStyles['lumen']
            enhancedPrompt = `${enhancedPrompt}, ${style}`
        }

        // 添加全局限制：禁止在图片上显示 AI 生成相关文字
        const antiWatermarkPrompt = `${enhancedPrompt}. IMPORTANT: Do not include any text like "AI generated", "AI", "Generated by AI", watermarks, or any meta information in the image. The image should be clean and professional without any AI-related labels or text overlays.`

        console.log(`[API /generate] Final prompt length: ${antiWatermarkPrompt.length} chars`)
        console.log(`[API /generate] User selected model: ${model || 'default'}`)

        // 如果使用可灵模型，调用可灵 API
        if (useKling) {
            console.log(`[API /generate] Using Kling model: ${model}`)

            try {
                // 判断是视频模型、AI Multi-Shot、Image Recognize 还是图片模型
                // 可灵图片模型：kling-v1, kling-v1-5, kling-v2, kling-v2-new, kling-v2-1, kling-image-o1, kling-multi-image2image
                // 可灵视频模型：kling-v1-6, kling-v2-master, kling-v2-1-master, kling-v2-5-turbo, kling-v2-6, kling-video-o1
                const videoModels = ['kling-video-o1', 'kling-v1-6', 'kling-v2-master', 'kling-v2-1-master', 'kling-v2-5-turbo', 'kling-v2-6']
                const isVideoModel = videoModels.includes(model)
                const isAIMultiShot = model === 'kling-ai-multi-shot'
                const isImageRecognize = model === 'kling-image-recognize'

                let endpoint = '/api/generate/kling'
                if (isVideoModel) {
                    endpoint = '/api/generate/kling-video'
                } else if (isAIMultiShot) {
                    endpoint = '/api/generate/kling-ai-multi-shot'
                } else if (isImageRecognize) {
                    endpoint = '/api/generate/kling-image-recognize'
                }

                // 可灵模型：只传递用户原始提示词，不传递 Vision AI 分析结果
                // 因为可灵本身支持图片输入，会自己理解图片内容
                const klingPrompt = isVideoModel ? prompt : antiWatermarkPrompt

                const klingResponse = await fetch(`${request.nextUrl.origin}${endpoint}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        prompt: klingPrompt,
                        model: model,
                        referenceImages: finalImages,
                        aspectRatio: '16:9',
                        resolution: '2k',
                        duration: '5',
                        mode: 'pro'
                    })
                })

                if (!klingResponse.ok) {
                    const errorData = await klingResponse.json()
                    throw new Error(errorData.error || 'Kling generation failed')
                }

                const klingResult = await klingResponse.json()

                return NextResponse.json({
                    success: true,
                    imageUrl: klingResult.imageUrl || klingResult.videoUrl,
                    videoUrl: klingResult.videoUrl,
                    duration: klingResult.duration,
                    model: model,
                    _meta: {
                        hadReferenceImages: !!(finalImages && finalImages.length > 0),
                        usedVisionAI: !!imageUnderstanding,
                        agent: agentType || 'lumen',
                        selectedModel: model,
                        provider: 'kling',
                        isVideo: isVideoModel
                    }
                })
            } catch (error: any) {
                console.error(`[API /generate] Kling generation failed:`, error.message)

                return NextResponse.json({
                    success: false,
                    error: '可灵模型当前不可用',
                    details: error.message,
                    suggestion: '请检查：\n1. KLING_ACCESS_KEY 和 KLING_SECRET_KEY 是否配置\n2. API 密钥是否有效\n3. 网络连接是否正常\n\n建议尝试其他模型',
                    selectedModel: model,
                    availableModels: [
                        'Qwen Image Max（推荐，国内稳定）',
                        'Doubao Seedream（国内稳定）',
                        'Gemini 3 Pro Image（需要代理）'
                    ]
                }, { status: 500 })
            }
        }

        console.log(`[图片生成 API] ✅ 使用模型: ${modelType}`)
        console.log('========================================')

        let result
        try {
            // 对于视频模型，传递参考图片
            const options: any = {
                width: width || 1024,
                height: height || 1024,
                quality: quality || 'hd'
            }

            // 如果是视频模型或编辑模型且有参考图片，传递图片
            if ((modelType === ModelType.VOLCENGINE_DOUBAO_VIDEO || modelType === ModelType.VOLCENGINE_DOUBAO_3D || modelType === ModelType.ALIBABA_QWEN_EDIT) && finalImages && finalImages.length > 0) {
                options.referenceImages = finalImages
                console.log(`[图片生成 API] 🔗 传递 ${finalImages.length} 张参考图片给 ${modelType}`)
            }

            console.log('[图片生成 API] 🚀 开始调用 ModelRouter.generate()')
            const startTime = Date.now()
            result = await modelRouter.generate(antiWatermarkPrompt, modelType, options)
            const processingTime = Date.now() - startTime

            console.log(`[图片生成 API] ✅✅✅ 生成完成！耗时: ${processingTime}ms (${(processingTime / 1000).toFixed(1)}s)`)
            console.log('[图片生成 API] 🖼️  结果URL:', result.imageUrl || result.videoUrl || result.modelUrl)
            console.log('========================================')
        } catch (error: any) {
            console.log('========================================')
            console.error(`[图片生成 API] ❌❌❌ 生成失败`)
            console.error(`[图片生成 API] 使用模型: ${modelType}`)
            console.error(`[图片生成 API] 错误信息:`, error.message)
            console.error(`[图片生成 API] 错误堆栈:`, error.stack)
            console.log('========================================')

            // 提供详细的错误信息给用户
            let userMessage = ''
            let suggestion = ''

            if (modelType === ModelType.NEWCOIN_GEMINI) {
                userMessage = 'Gemini 3 Pro Image 模型当前不可用'
                if (error.message.includes('fetch failed') || error.message.includes('network')) {
                    suggestion = '可能原因：\n1. 网络连接问题（Google API 在中国大陆需要代理）\n2. API 密钥权限不足\n3. 模型在您的地区不可用\n\n建议：\n- 尝试使用 Qwen Image Max（国内稳定）\n- 或配置网络代理后重试'
                } else if (error.message.includes('API key')) {
                    suggestion = '请检查 GOOGLE_GEMINI_API_KEY 环境变量是否正确配置'
                } else if (error.message.includes('quota')) {
                    suggestion = 'API 配额已用完，请检查您的 Google Cloud 账户'
                } else {
                    suggestion = '请尝试使用其他模型，如 Qwen Image Max 或 Doubao Seedream'
                }
            } else if (modelType === ModelType.ALIBABA_QWEN_MAX || modelType === ModelType.ALIBABA_TONGYI) {
                userMessage = '阿里云模型当前不可用'
                suggestion = '请检查：\n1. ALIBABA_CLOUD_ACCESS_KEY_ID 是否配置\n2. DASHSCOPE_API_KEY 是否配置\n3. API 密钥是否有效\n\n建议尝试其他模型'
            } else if (modelType === ModelType.VOLCENGINE_DOUBAO) {
                userMessage = '火山引擎模型当前不可用'
                suggestion = '请检查：\n1. ARK_API_KEY 是否配置\n2. API 密钥是否有效\n\n建议尝试其他模型'
            } else if (modelType === ModelType.REPLICATE_FLUX_PRO || modelType === ModelType.REPLICATE_FLUX_SCHNELL) {
                userMessage = 'Replicate 模型当前不可用'
                suggestion = '请检查：\n1. REPLICATE_API_TOKEN 是否配置\n2. 网络连接是否正常\n\n建议尝试国内模型（Qwen 或 Doubao）'
            } else if (modelType === ModelType.OPENAI_DALLE3) {
                userMessage = 'OpenAI DALL-E 3 模型当前不可用'
                suggestion = '请检查：\n1. OPENAI_API_KEY 是否配置\n2. 网络连接是否正常\n\n建议尝试国内模型（Qwen 或 Doubao）'
            } else {
                userMessage = '所选模型当前不可用'
                suggestion = '请尝试其他模型'
            }

            return NextResponse.json({
                success: false,
                error: userMessage,
                details: error.message,
                suggestion: suggestion,
                selectedModel: model || modelType,
                availableModels: [
                    'Qwen Image Max（推荐，国内稳定）',
                    'Doubao Seedream（国内稳定）',
                    'Gemini 3 Pro Image（需要代理）'
                ]
            }, { status: 500 })
        }

        return NextResponse.json({
            success: true,
            ...result,
            _meta: {
                hadReferenceImages: !!(finalImages && finalImages.length > 0),
                usedVisionAI: !!imageUnderstanding,
                agent: agentType || 'lumen',
                selectedModel: model || modelType
            }
        })

    } catch (error: any) {
        console.error('[API /generate] Error:', error)

        return NextResponse.json(
            {
                error: error.message || 'Image generation failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

export async function GET() {
    const availableModels = modelRouter.getAvailableModels()

    return NextResponse.json({
        availableModels,
        configured: {
            newcoin: !!process.env.NEWCOIN_API_KEY,
            replicate: !!process.env.REPLICATE_API_TOKEN,
            openai: !!process.env.OPENAI_API_KEY,
            google: !!process.env.GOOGLE_CLOUD_PROJECT_ID,
            alibaba: !!process.env.ALIBABA_CLOUD_ACCESS_KEY_ID,
            volcengine: !!process.env.ARK_API_KEY
        }
    })
}
