
import { AGENT_PERSONAS, AgentType } from './personas-v3'

// Simulated Delay Helpers
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

interface AnalysisResult {
    agent: AgentType
    reasoning: string
    category: string
    isComplex: boolean
}

interface GenerationResult {
    imageUrl: string
    promptUsed: string
}

export class AgentService {
    // 1. Analyze Intent (Coco's Job) - REAL AI ANALYSIS
    static async analyzeIntent(prompt: string): Promise<AnalysisResult> {
        console.log(`[AgentService] Calling REAL AI analysis for: ${prompt}`)

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ prompt })
            })

            if (!response.ok) {
                throw new Error('Analysis API failed')
            }

            const result = await response.json()

            // Map agent name to AgentType enum
            const agentMap: Record<string, AgentType> = {
                'lumen': AgentType.LUMEN,
                'cameron': AgentType.CAMERON,
                'vireo': AgentType.VIREO,
                'poster': AgentType.POSTER,
                'ipman': AgentType.IPMAN
            }

            const selectedAgent = agentMap[result.agent.toLowerCase()] || AgentType.LUMEN

            return {
                agent: selectedAgent,
                reasoning: result.reasoning,
                category: result.category,
                isComplex: result.isComplex || false
            }
        } catch (error: any) {
            console.error('[AgentService] Analysis error:', error)
            // Fallback to Lumen if AI fails
            return {
                agent: AgentType.LUMEN,
                reasoning: 'AI analysis unavailable, using default agent',
                category: 'General Design',
                isComplex: false
            }
        }
    }

    // 2. Perform Research - REAL IMAGE SEARCH
    static async performResearch(query: string): Promise<string[]> {
        console.log(`[AgentService] Calling REAL image search for: ${query}`)

        try {
            const response = await fetch('/api/search-images', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ query })
            })

            if (!response.ok) {
                throw new Error('Image search failed')
            }

            const result = await response.json()
            return result.images?.map((img: any) => img.thumbnail || img.url) || []
        } catch (error: any) {
            console.error('[AgentService] Search error:', error)
            // Fallback to Unsplash random
            return Array(6).fill(0).map((_, i) =>
                `https://source.unsplash.com/random/100x100?${encodeURIComponent(query)}&sig=${i}`
            )
        }
    }

    // 3. Generate Content (The Specialist's Job) - REAL API CALL
    static async generateContent(
        prompt: string,
        agentType: AgentType,
        modelType?: string
    ): Promise<GenerationResult> {
        console.log(`[AgentService] Calling REAL generation API for: ${prompt}`)

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    prompt: prompt,
                    model: modelType || 'gemini-3-pro-image-preview',
                    agentType: agentType,
                    width: agentType === AgentType.POSTER ? 768 : 1024,
                    height: agentType === AgentType.POSTER ? 1024 : 1024,
                    quality: 'hd'
                })
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Generation failed')
            }

            const result = await response.json()

            console.log(`[AgentService] Generation successful:`, result)

            return {
                imageUrl: result.imageUrl || result.imageBase64,
                promptUsed: result.revisedPrompt || prompt
            }
        } catch (error: any) {
            console.error('[AgentService] Generation error:', error)
            throw error
        }
    }
}
