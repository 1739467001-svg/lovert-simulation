import { NextRequest, NextResponse } from 'next/server'
import { ModelRouter } from '@/lib/models/router'

export const maxDuration = 60 // 1 minute timeout for OCR

export async function POST(req: NextRequest) {
    try {
        const { imageUrl } = await req.json()

        if (!imageUrl) {
            return NextResponse.json(
                { error: 'Image URL is required' },
                { status: 400 }
            )
        }

        const router = new ModelRouter()
        // Use DashScope (Qwen-VL-OCR) if available, otherwise fallback to Newcoin (Gemini)
        let model = router.getProvider('dashscope')
        if (!model) {
            console.warn('DashScope provider not configured, falling back to Newcoin')
            model = router.getProvider('newcoin')
        }

        if (!model) {
            return NextResponse.json(
                { success: false, error: 'OCR provider (DashScope/Newcoin) not configured' },
                { status: 500 }
            )
        }

        // Ensure the provider has detectText capability
        if (typeof model.detectText !== 'function') {
            return NextResponse.json(
                { success: false, error: 'Provider does not support detectText' },
                { status: 500 }
            )
        }

        try {
            // @ts-ignore - We know it exists on OpenAICompatibleProvider or similar
            const blocks = await model.detectText(imageUrl)
            return NextResponse.json({ success: true, blocks })
        } catch (error: any) {
            console.error('OCR Error:', error)
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            )
        }

    } catch (error: any) {
        console.error('OCR Route Error:', error)
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        )
    }
}
