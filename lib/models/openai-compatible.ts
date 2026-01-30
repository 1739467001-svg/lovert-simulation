import { ModelProvider, GenerationOptions, GenerationResult } from './types'

export interface OpenAICompatibleConfig {
    baseUrl: string
    apiKey: string
    modelId: string
    providerName?: string
}

export class OpenAICompatibleProvider implements ModelProvider {
    name: string
    private baseUrl: string
    private apiKey: string
    private modelId: string

    constructor(config: OpenAICompatibleConfig) {
        this.baseUrl = config.baseUrl.replace(/\/$/, '')
        this.apiKey = config.apiKey
        this.modelId = config.modelId
        this.name = config.providerName || 'OpenAI Compatible'
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.apiKey) {
            throw new Error('OpenAI Compatible API key not configured')
        }

        try {
            const { width = 1024, height = 1024, quality = 'hd' } = options

            // Determine size string
            let size = `${width}x${height}`

            // Make request to OpenAI-compatible endpoint
            const response = await fetch(`${this.baseUrl}/v1/images/generations`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    prompt: prompt,
                    n: 1,
                    size: size,
                    quality: quality === 'ultra' ? 'hd' : quality,
                    response_format: 'url'
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(`API error: ${response.status} - ${JSON.stringify(errorData)}`)
            }

            const result = await response.json()

            if (!result.data || !result.data[0]) {
                throw new Error('No image generated')
            }

            return {
                imageUrl: result.data[0].url,
                imageBase64: result.data[0].b64_json,
                revisedPrompt: result.data[0].revised_prompt,
                model: this.modelId,
                provider: this.name,
                generationTime: Date.now() - startTime
            }
        } catch (error: any) {
            console.error(`[${this.name}] Error:`, error)
            throw new Error(`${this.name} generation failed: ${error.message}`)
        }
    }

    // Chat completion method for models that support it (like Gemini)
    async chat(messages: Array<{ role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }>, options: { stream?: boolean } = {}): Promise<any> {
        if (!this.apiKey) {
            throw new Error('OpenAI Compatible API key not configured')
        }

        try {
            const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    messages: messages,
                    stream: options.stream || false
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(`API error: ${response.status} - ${JSON.stringify(errorData)}`)
            }

            if (options.stream) {
                return response.body
            }

            return await response.json()
        } catch (error: any) {
            console.error(`[${this.name}] Chat Error:`, error)
            throw new Error(`${this.name} chat failed: ${error.message}`)
        }
    }

    private async resolveImage(imageUrl: string): Promise<string> {
        // Handle both relative and absolute local URLs
        const isLocalUpload = imageUrl.startsWith('/uploads/') || imageUrl.includes('localhost:3000/uploads/');

        if (isLocalUpload) {
            try {
                const fs = await import('fs');
                const path = await import('path');

                // Extract the relative path part
                const relativePath = imageUrl.includes('/uploads/')
                    ? imageUrl.substring(imageUrl.indexOf('/uploads/'))
                    : imageUrl;

                const filePath = path.join(process.cwd(), 'public', relativePath);

                if (fs.existsSync(filePath)) {
                    const fileBuffer = fs.readFileSync(filePath);
                    const ext = path.extname(filePath).toLowerCase();
                    const mimeType = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');

                    try {
                        const { ossStorage } = await import('@/lib/storage/oss');
                        // Use a consistent name or a new one
                        const ossPath = relativePath.startsWith('/') ? relativePath.substring(1) : relativePath;
                        const publicUrl = await ossStorage.upload(ossPath, fileBuffer, mimeType);
                        console.log(`[${this.name}] Resolved local image to OSS: ${publicUrl}`);
                        return publicUrl;
                    } catch (ossError) {
                        console.error(`[${this.name}] OSS resolving failed, falling back to Base64:`, ossError);
                        // Fallback to Base64 if OSS fails
                        const base64Data = fileBuffer.toString('base64');
                        return `data:${mimeType};base64,${base64Data}`;
                    }
                }
            } catch (err) {
                console.error(`[${this.name}] Failed to resolve local image:`, err);
            }
        }
        return imageUrl;
    }

    async removeBackground(imageUrl: string): Promise<string> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const resolvedUrl = await this.resolveImage(imageUrl);
            const response = await fetch(`${this.baseUrl}/v1/images/remove-background`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    image: encodeURI(resolvedUrl),
                    parameters: {
                        quality: "high",
                        mode: "content-aware",
                        reconstruction: true
                    }
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                // If the specialized endpoint is missing (404), fall back to prompt-based editing (In-painting)
                if (response.status === 404) {
                    console.warn(`[${this.name}] Background removal endpoint not found (404), falling back to prompt-based editing...`)
                    return await this.editImage([imageUrl], "remove background")
                }
                throw new Error(`Gemini BG Removal Error: ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            return result.data?.[0]?.url || result.url
        } catch (error: any) {
            console.error(`[${this.name}] BG Removal Error:`, error)
            throw error
        }
    }

    async explodeImage(imageUrl: string): Promise<any> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const resolvedUrl = await this.resolveImage(imageUrl);
            console.log(`[${this.name}] OmniPSD Explosion for: ${imageUrl}`)
            const response = await fetch(`${this.baseUrl}/v1/images/explode`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    image: encodeURI(resolvedUrl),
                    parameters: {
                        omni_psd: true,
                        segmentation: ["subject", "background", "text"],
                        reconstruction: true
                    }
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                // Fallback for explode: if missing, try to generate a transparent subject via edit
                if (response.status === 404) {
                    console.warn(`[${this.name}] Explode endpoint not found (404), falling back to pseudo-explosion...`)
                    const subjectUrl = await this.editImage([imageUrl], "extract main subject with transparent background")
                    return {
                        layers: [
                            { name: "subject", url: subjectUrl, type: "subject" },
                            { name: "background", url: imageUrl, type: "background" } // fallback to original as background
                        ]
                    }
                }
                throw new Error(`OmniPSD Explosion Error: ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            return {
                success: true,
                layers: result.data || result.layers || []
            }
        } catch (error: any) {
            console.error(`[${this.name}] OmniPSD Explosion Error:`, error)
            throw error
        }
    }

    async editImage(imageUrls: string[], prompt: string): Promise<string> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const baseImage = imageUrls[0];
            const resolvedUrl = await this.resolveImage(baseImage);

            console.log(`[${this.name}] Image Edit attempt: ${prompt}`);

            // Try v1/images/generations as primary for prompt + image tasks in some providers
            const response = await fetch(`${this.baseUrl}/v1/images/generations`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    prompt: `${prompt}. Source image: ${encodeURI(resolvedUrl)}`,
                    n: 1,
                    size: "1024x1024",
                    response_format: 'url'
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                throw new Error(`Gemini Image Edit Error: ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            return result.data?.[0]?.url || result.url
        } catch (error: any) {
            console.error(`[${this.name}] Image Edit Error:`, error)
            throw error
        }
    }
    async inpaint(imageUrl: string, mask: string, prompt: string): Promise<string> {
        console.log(`[${this.name}] Inpainting with prompt: ${prompt}`)
        if (!this.apiKey) throw new Error('API key not configured')
        // Basic fallback: Use editImage instructions
        return this.editImage([imageUrl], `Inpaint this area: ${prompt}. Use the provided mask internally if supported or infer from context.`)
    }

    async outpaint(imageUrl: string, direction: string, ratio: number, prompt: string): Promise<string> {
        console.log(`[${this.name}] Outpainting ${direction}`)
        return this.editImage([imageUrl], `Outpaint ${direction} with ratio ${ratio}. ${prompt}`)
    }

    async upscaleImage(imageUrl: string, scale: number): Promise<string> {
        console.log(`[${this.name}] Upscaling ${scale}x`)
        return this.editImage([imageUrl], `Upscale this image by ${scale}x, ensuring high details and clarity.`)
    }

    async detectText(imageUrl: string): Promise<Array<{ text: string, box: number[] }>> {
        if (!this.apiKey) throw new Error('API key not configured')

        try {
            const resolvedUrl = await this.resolveImage(imageUrl);

            const prompt = `Detect all visible text in this image and return their positions.

IMPORTANT: Return ONLY valid JSON in this exact format:
{"blocks": [{"text": "detected text", "box": [y_min, x_min, y_max, x_max]}]}

Rules:
- Each "box" MUST have exactly 4 numbers: [y_min, x_min, y_max, x_max]
- Coordinates are normalized 0-1000 (top-left is 0,0; bottom-right is 1000,1000)
- Do NOT add trailing commas
- Return raw JSON only, no markdown formatting

Example output:
{"blocks": [{"text": "Hello", "box": [100, 150, 200, 400]}, {"text": "World", "box": [250, 150, 350, 400]}]}`

            const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.modelId,
                    messages: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: prompt },
                                {
                                    type: "image_url",
                                    image_url: { url: resolvedUrl },
                                    ...(this.modelId.includes('qwen') ? {
                                        min_pixels: 32 * 32 * 3,
                                        max_pixels: 32 * 32 * 8192
                                    } : {})
                                } as any
                            ]
                        }
                    ],
                    max_tokens: 1024,
                    temperature: 0.1
                })
            })

            if (!response.ok) {
                const error = await response.json().catch(() => ({}))
                throw new Error(`OCR Error (${response.status} ${response.statusText}): ${JSON.stringify(error)}`)
            }

            const result = await response.json()
            const content = result.choices?.[0]?.message?.content

            if (!content) return []

            // Parse JSON from content (handle potential markdown blocks)
            let jsonStr = content.replace(/```json\n?|\n?```/g, '').trim()
            // Sometimes models return text before/after JSON
            const firstBrace = jsonStr.indexOf('{')
            const lastBrace = jsonStr.lastIndexOf('}')
            if (firstBrace !== -1 && lastBrace !== -1) {
                jsonStr = jsonStr.substring(firstBrace, lastBrace + 1)
            }

            // Fix trailing commas (common LLM issue)
            jsonStr = jsonStr.replace(/,(\s*[\]}])/g, '$1')

            try {
                const parsed = JSON.parse(jsonStr)
                const blocks = parsed.blocks || []

                // Validate and transform blocks - handle 5-element Qwen format
                return blocks.map((block: any) => {
                    if (!block.text || typeof block.text !== 'string') return null
                    if (!block.box || !Array.isArray(block.box)) return null

                    let box = block.box

                    // Qwen-VL-OCR returns 5-element boxes: often [y_min, x_min, y_max, x_max, angle]
                    // We just take the first 4 and ignore the angle
                    if (box.length === 5) {
                        console.log(`[${this.name}] Converting 5-element box for "${block.text}":`, box)
                        box = box.slice(0, 4) // Take first 4 elements
                    } else if (box.length < 4) {
                        console.warn(`[${this.name}] Skipping block "${block.text}" - box too short: ${box.length}`)
                        return null
                    } else if (box.length > 5) {
                        // Might be polygon points, take min/max
                        console.warn(`[${this.name}] Block "${block.text}" has ${box.length} elements, truncating to 4`)
                        box = box.slice(0, 4)
                    }

                    // Validate all are numbers
                    if (!box.every((n: any) => typeof n === 'number')) {
                        console.warn(`[${this.name}] Skipping block "${block.text}" - box contains non-numbers`)
                        return null
                    }

                    return { text: block.text, box }
                }).filter(Boolean)
            } catch (e) {
                console.error(`[${this.name}] Failed to parse OCR JSON. Raw content:`, content)
                console.error(`[${this.name}] Cleaned JSON:`, jsonStr)
                return [] // Fail gracefully instead of throwing
            }

        } catch (error: any) {
            console.error(`[${this.name}] OCR Failed:`, error)
            return [] // Fail gracefully
        }
    }
}

// Default Newcoin/Gemini configuration
export const createNewcoinProvider = () => {
    return new OpenAICompatibleProvider({
        baseUrl: process.env.NEWCOIN_API_URL || 'https://api.newcoin.tech',
        apiKey: process.env.NEWCOIN_API_KEY || '',
        modelId: process.env.NEWCOIN_MODEL_ID || 'gemini-1.5-flash',
        providerName: 'Newcoin (Gemini)'
    })
}
