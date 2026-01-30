import { NextRequest, NextResponse } from 'next/server'
import { textAI } from '@/lib/ai/text-provider'

/**
 * Real AI Intent Analysis API
 * Uses LLM to analyze user intent and route to appropriate agent
 * Priority: Gemini -> Volcengine -> Alibaba
 */
export async function POST(request: NextRequest) {
    try {
        const { prompt } = await request.json()

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
        }

        const systemPrompt = `You are Coco, the receptionist at Lumen Design Studio. Analyze the user's design request and determine:
1. Which specialist agent to route to (Lumen/Cameron/Vireo/Poster/IPMan)
2. The design category
3. Brief reasoning for the routing decision

Agent Specialties:
- Lumen: General high-quality design
- Cameron: Storyboards, videos, cinematic scenes
- Vireo: Logos, brand identity, VI systems
- Poster: Marketing materials, posters, flyers
- IPMan: Character design, mascots, IP creation

Respond in JSON format:
{
  "agent": "agent_name",
  "category": "category_name", 
  "reasoning": "brief explanation",
  "isComplex": true/false
}`

        const userPrompt = `Analyze this design request: "${prompt}"`

        // Use unified text AI provider (Gemini -> Volcengine -> Alibaba)
        const result = await textAI.generate(userPrompt, {
            systemPrompt,
            temperature: 0.7,
            maxTokens: 500
        })

        console.log(`[API /analyze] Using ${result.provider} - ${result.model}`)
        console.log(`[API /analyze] Response: ${result.content}`)

        // Parse JSON response from AI
        const jsonMatch = result.content.match(/\{[\s\S]*\}/)
        if (!jsonMatch) {
            throw new Error('Invalid AI response format')
        }

        const analysis = JSON.parse(jsonMatch[0])

        return NextResponse.json({
            success: true,
            ...analysis,
            _meta: {
                provider: result.provider,
                model: result.model
            }
        })

    } catch (error: any) {
        console.error('[API /analyze] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Analysis failed' },
            { status: 500 }
        )
    }
}
