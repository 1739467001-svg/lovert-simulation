import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { v4 as uuidv4 } from 'uuid'

/**
 * Unified Chat API with Orchestration
 */
export async function POST(request: NextRequest) {
    try {
        const { message, projectId, agentMode, modelId, thinkingMode, context } = await request.json()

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

        // 1. Save User Message
        const userMsg = await prisma.message.create({
            data: {
                projectId,
                role: 'user',
                content: message,
                type: 'text'
            }
        })

        // 2. Intent Analysis (Coco)
        const analysisResponse = await fetch(`${request.nextUrl.origin}/api/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: message })
        })
        const analysis = await analysisResponse.json()

        // Save Reasoning Step
        await prisma.message.create({
            data: {
                projectId,
                role: 'agent',
                content: analysis.reasoning || 'Analyzing design intent...',
                type: 'reasoning',
                metadata: JSON.stringify({ agent: 'coco', category: analysis.category })
            }
        })

        // 3. Collaborative Prompt Refinement (Specialist Agent)
        // Here we simulate the agent "thinking" or "talking" to refine the prompt
        // In a real multi-agent system, this would be another LLM call
        const specialistPrompt = message // This could be refined by another LLM call

        // 4. Generation Step
        const genResponse = await fetch(`${request.nextUrl.origin}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: specialistPrompt,
                model: modelId,
                agentType: analysis.agent,
                projectId
            })
        })

        if (!genResponse.ok) {
            throw new Error('Generation failed')
        }

        const genResult = await genResponse.json()
        const imageUrl = genResult.imageUrl || genResult.imageBase64

        // 5. Final Agent Reply
        const finalContent = `I've created a ${analysis.category.toLowerCase()} for you using ${analysis.agent || 'our design'} agent. You can see it on the canvas.`
        const finalMsg = await prisma.message.create({
            data: {
                projectId,
                role: 'agent',
                content: finalContent,
                type: 'image',
                metadata: JSON.stringify({
                    images: [imageUrl],
                    agent: analysis.agent,
                    model: modelId
                })
            }
        })

        return NextResponse.json({
            success: true,
            message: finalMsg,
            imageUrl
        })

    } catch (error: any) {
        console.error('[API /chat] Orchestration Error:', error)
        return NextResponse.json(
            { error: error.message || 'Orchestration failed' },
            { status: 500 }
        )
    }
}
