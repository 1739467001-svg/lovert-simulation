import { NextRequest, NextResponse } from 'next/server'
import { textAI } from '@/lib/ai/text-provider'
import { visionAI } from '@/lib/ai/vision-provider'
import { AGENT_PERSONAS } from '@/lib/agent/personas-v3'
import { AgentType } from '@/lib/agent/personas-v3'

/**
 * Enhanced AI Intent Analysis API
 * 支持文本和图片的综合分析
 * Priority: Gemini -> Volcengine -> Alibaba
 */
export async function POST(request: NextRequest) {
    try {
        const { prompt, images } = await request.json()

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
        }

        console.log(`[API /analyze] Analyzing request with ${images?.length || 0} images`)

        // 构建 Coco 的系统提示词
        const cocoPersona = AGENT_PERSONAS[AgentType.COCO]
        const systemPrompt = `${cocoPersona.systemPrompt}

Agent Specialties:
- Lumen: General high-quality design
- Cameron: Storyboards, videos, cinematic scenes
- Vireo: Logos, brand identity, VI systems
- Poster: Marketing materials, posters, flyers
- IPMan: Character design, mascots, IP creation

Your Task:
1. Analyze the user's complete request (text + images if provided)
2. If images are provided, extract detailed visual information:
   - Style, mood, and aesthetic
   - Colors, composition, and layout
   - Key elements and design patterns
   - Any text or branding visible
3. Determine which specialist agent should handle this
4. Prepare a comprehensive brief for the specialist

Respond in JSON format:
{
  "agent": "agent_name",
  "category": "category_name", 
  "reasoning": "brief explanation",
  "isComplex": true/false,
  "imageAnalysis": "detailed analysis of reference images (if provided)",
  "designBrief": "comprehensive brief for the specialist agent including all requirements"
}`

        let analysisResult

        // 如果有图片，使用 Vision AI 进行分析
        if (images && images.length > 0) {
            console.log('[API /analyze] Using Vision AI for image analysis')
            
            const userPrompt = `Analyze this design request and any reference images provided:

User Request: "${prompt}"

Please analyze the images carefully and provide routing decision.`

            analysisResult = await visionAI.analyze({
                images,
                prompt: userPrompt,
                systemPrompt,
                maxTokens: 1500
            })

            console.log(`[API /analyze] Vision AI used: ${analysisResult.provider} - ${analysisResult.model}`)
        } else {
            // 纯文本分析
            console.log('[API /analyze] Using Text AI for text-only analysis')
            
            const userPrompt = `Analyze this design request: "${prompt}"`

            analysisResult = await textAI.generate(userPrompt, {
                systemPrompt,
                temperature: 0.7,
                maxTokens: 1000
            })

            console.log(`[API /analyze] Text AI used: ${analysisResult.provider} - ${analysisResult.model}`)
        }

        console.log(`[API /analyze] Response: ${analysisResult.content}`)

        // Parse JSON response from AI
        const jsonMatch = analysisResult.content.match(/\{[\s\S]*\}/)
        if (!jsonMatch) {
            throw new Error('Invalid AI response format')
        }

        const analysis = JSON.parse(jsonMatch[0])

        return NextResponse.json({
            success: true,
            ...analysis,
            _meta: {
                provider: analysisResult.provider,
                model: analysisResult.model,
                hasImages: !!(images && images.length > 0)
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
