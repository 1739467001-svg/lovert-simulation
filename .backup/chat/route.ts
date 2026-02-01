import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { v4 as uuidv4 } from 'uuid'
import { getAgentGenerationModel } from '@/lib/agent/config'
import { AgentType } from '@/lib/agent/personas-v3'
import { multiAgentCollaboration } from '@/lib/agent/collaboration'

/**
 * Enhanced Unified Chat API with Multi-Agent Collaboration
 * 支持多 Agent 协作，特别针对海报等复杂设计任务的精确复现
 */
export async function POST(request: NextRequest) {
    try {
        const { message, projectId, agentMode, modelId, thinkingMode, context, images } = await request.json()

        if (!message || !projectId) {
            return NextResponse.json({ error: 'Message and ProjectID are required' }, { status: 400 })
        }

        const apiKey = process.env.ALIBABA_CLOUD_ACCESS_KEY_ID
        if (!apiKey) {
            return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
        }

        if (!prisma.message) {
            console.error('[API /api/chat] Message model is MISSING in prisma client.')
            return NextResponse.json({ error: 'Database client out of sync. Please restart the dev server.' }, { status: 500 })
        }

        console.log(`[API /chat] Processing request with ${images?.length || 0} images`)

        // 1. Save User Message (包含图片信息)
        const userMsg = await prisma.message.create({
            data: {
                projectId,
                role: 'user',
                content: message,
                type: images && images.length > 0 ? 'image' : 'text',
                metadata: images && images.length > 0 ? JSON.stringify({ images }) : undefined
            }
        })

        // 2. Intent Analysis (Coco) - 传递完整的用户需求和图片
        console.log('[API /chat] Step 1: Coco analyzing intent with full context...')
        const analysisResponse = await fetch(`${request.nextUrl.origin}/api/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                prompt: message,
                images: images || [] // 传递所有图片给 Coco 分析
            })
        })
        
        if (!analysisResponse.ok) {
            throw new Error('Intent analysis failed')
        }
        
        const analysis = await analysisResponse.json()
        console.log(`[API /chat] Coco routed to: ${analysis.agent}`)

        // 3. 使用专家 Agent 的配置模型
        const agentType = analysis.agent?.toLowerCase() as AgentType || AgentType.LUMEN
        const agentGenerationModel = getAgentGenerationModel(agentType)
        
        console.log(`[API /chat] Step 2: Using ${agentType} agent with model ${agentGenerationModel}`)

        // 4. 检查是否需要多 Agent 协作
        // 海报设计或有参考图片且要求精确复现时，启用多 Agent 协作
        const needsCollaboration = 
            agentType === AgentType.POSTER || // 海报总是需要协作
            (images && images.length > 0 && (
                message.includes('参考') || 
                message.includes('相似') || 
                message.includes('一样') ||
                message.includes('一模一样') ||
                message.includes('复现') ||
                message.includes('照着') ||
                message.includes('仿照')
            ))
        
        let fullPrompt = ''
        let designBrief = ''
        let collaborationData: any = null
        
        if (needsCollaboration && images && images.length > 0) {
            console.log(`[API /chat] Step 2.5: 🚀 Multi-Agent Collaboration Mode Activated`)
            console.log(`[API /chat] Reason: ${agentType === AgentType.POSTER ? 'Poster design' : 'Precise replication requested'}`)
            
            // 使用多 Agent 协作系统
            try {
                const collaboration = await multiAgentCollaboration.posterCollaboration({
                    type: 'poster',
                    userRequest: message,
                    referenceImages: images,
                    targetAgent: agentType
                })
                
                fullPrompt = collaboration.finalPrompt
                designBrief = collaboration.designBrief
                collaborationData = collaboration
                
                console.log(`[API /chat] ✅ Multi-Agent collaboration complete`)
                console.log(`[API /chat] Involved ${collaboration.contributions.length} agents:`)
                collaboration.contributions.forEach(c => {
                    console.log(`   - ${c.agent}: ${c.role}`)
                })
                
                // Save Multi-Agent Collaboration Step
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'agent',
                        content: `🤝 多 Agent 协作分析完成\n\n涉及 ${collaboration.contributions.length} 个专家 Agent：\n${collaboration.contributions.map(c => `• ${c.agent}: ${c.role}`).join('\n')}\n\n这确保了从布局、色彩、字体、品牌等多个维度进行精确分析和复现。`,
                        type: 'reasoning',
                        metadata: JSON.stringify({ 
                            mode: 'multi-agent-collaboration',
                            agents: collaboration.contributions.map(c => c.agent),
                            category: analysis.category,
                            hasReferenceImages: true,
                            collaborationReason: agentType === AgentType.POSTER ? 'poster_design' : 'precise_replication'
                        })
                    }
                })
            } catch (error: any) {
                console.error('[API /chat] Multi-Agent collaboration failed:', error)
                // 降级到单 Agent 模式
                console.log('[API /chat] Falling back to single agent mode')
                
                await prisma.message.create({
                    data: {
                        projectId,
                        role: 'agent',
                        content: analysis.reasoning || 'Analyzing design intent...',
                        type: 'reasoning',
                        metadata: JSON.stringify({ 
                            agent: 'coco', 
                            category: analysis.category,
                            routedTo: analysis.agent,
                            imageAnalysis: analysis.imageAnalysis
                        })
                    }
                })
                
                designBrief = analysis.designBrief || message
                const imageContext = analysis.imageAnalysis ? `\n\nReference Image Analysis:\n${analysis.imageAnalysis}` : ''
                fullPrompt = `${designBrief}${imageContext}`
            }
        } else {
            // 单 Agent 模式
            console.log(`[API /chat] Step 2.5: Single Agent Mode`)
            
            // Save Coco's Reasoning Step
            await prisma.message.create({
                data: {
                    projectId,
                    role: 'agent',
                    content: analysis.reasoning || 'Analyzing design intent...',
                    type: 'reasoning',
                    metadata: JSON.stringify({ 
                        agent: 'coco', 
                        category: analysis.category,
                        routedTo: analysis.agent,
                        imageAnalysis: analysis.imageAnalysis
                    })
                }
            })
            
            designBrief = analysis.designBrief || message
            const imageContext = analysis.imageAnalysis ? `\n\nReference Image Analysis:\n${analysis.imageAnalysis}` : ''
            fullPrompt = `${designBrief}${imageContext}`
        }

        console.log(`[API /chat] Step 3: Generating with full context...`)
        console.log(`[API /chat] Full prompt length: ${fullPrompt.length} chars`)
        console.log(`[API /chat] Collaboration mode: ${needsCollaboration ? '🤝 Multi-Agent' : '👤 Single-Agent'}`)

        // 5. Generation Step - 传递完整上下文和图片
        const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: fullPrompt,
                model: modelId || agentGenerationModel, // 使用 agent 配置的模型
                agentType: agentType,
                projectId,
                images: images || [], // 传递图片给生成 API
                context: {
                    originalRequest: message,
                    imageAnalysis: analysis.imageAnalysis,
                    designBrief: designBrief,
                    collaborationMode: needsCollaboration ? 'multi-agent' : 'single-agent',
                    collaborationData: collaborationData
                }
            })
        })

        if (!genResponse.ok) {
            const errorData = await genResponse.json()
            throw new Error(`Generation failed: ${errorData.error || 'Unknown error'}`)
        }

        const genResult = await genResponse.json()
        const imageUrl = genResult.imageUrl || genResult.imageBase64

        console.log(`[API /chat] Step 4: Generation complete`)

        // 6. Final Agent Reply
        let finalContent = ''
        if (needsCollaboration && collaborationData) {
            finalContent = `✨ 我已经调动了 ${collaborationData.contributions.length} 个专家 Agent 为您协作完成这个${analysis.category || '设计'}：

${collaborationData.contributions.map((c: any) => `• **${c.agent}** (${c.role})`).join('\n')}

${images && images.length > 0 ? '🎯 我们深度分析了您提供的参考图片，从**布局结构、色彩方案、字体排版、品牌元素、视觉风格**等多个维度进行了精确复现，确保生成的设计与参考图片高度一致。' : ''}

您可以在画布上查看结果。如果需要调整，请告诉我具体需要修改的地方。`
        } else {
            finalContent = `我已经使用 ${analysis.agent || 'Lumen'} Agent 为您创建了${analysis.category || '设计'}。${images && images.length > 0 ? '我仔细分析了您提供的参考图片，并将其风格和元素融入到了设计中。' : ''}您可以在画布上查看结果。`
        }
        
        const finalMsg = await prisma.message.create({
            data: {
                projectId,
                role: 'agent',
                content: finalContent,
                type: 'image',
                metadata: JSON.stringify({
                    images: [imageUrl],
                    agent: analysis.agent,
                    model: modelId || agentGenerationModel,
                    category: analysis.category,
                    hadReferenceImages: !!(images && images.length > 0),
                    collaborationMode: needsCollaboration ? 'multi-agent' : 'single-agent',
                    involvedAgents: collaborationData ? collaborationData.contributions.map((c: any) => c.agent) : [analysis.agent]
                })
            }
        })

        return NextResponse.json({
            success: true,
            message: finalMsg,
            imageUrl,
            agent: analysis.agent,
            category: analysis.category,
            collaborationMode: needsCollaboration ? 'multi-agent' : 'single-agent',
            involvedAgents: collaborationData ? collaborationData.contributions.map((c: any) => c.agent) : [analysis.agent]
        })

    } catch (error: any) {
        console.error('[API /chat] Orchestration Error:', error)
        return NextResponse.json(
            { error: error.message || 'Orchestration failed' },
            { status: 500 }
        )
    }
}
