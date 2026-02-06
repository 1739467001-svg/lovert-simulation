import { NextRequest, NextResponse } from 'next/server'
import { visionAI } from '@/lib/ai/vision-provider'

export const runtime = 'nodejs'

type Box = { x: number; y: number; width: number; height: number }
type Point = { x: number; y: number }
type Polygon = Point[]

function extractJson(text: string): any {
    const firstBrace = text.indexOf('[')
    const lastBrace = text.lastIndexOf(']')
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        const slice = text.slice(firstBrace, lastBrace + 1)
        try {
            return JSON.parse(slice)
        } catch {
            // fallthrough
        }
    }
    const firstObj = text.indexOf('{')
    const lastObj = text.lastIndexOf('}')
    if (firstObj !== -1 && lastObj !== -1 && lastObj > firstObj) {
        const slice = text.slice(firstObj, lastObj + 1)
        try {
            return JSON.parse(slice)
        } catch {
            // fallthrough
        }
    }
    throw new Error('Invalid JSON response')
}

function clamp01(n: number) {
    return Math.max(0, Math.min(1, n))
}

export async function POST(request: NextRequest) {
    try {
        const { imageUrl, instruction, targetWidth, targetHeight } = await request.json()

        if (!imageUrl || !instruction) {
            return NextResponse.json({ success: false, error: 'imageUrl and instruction are required' }, { status: 400 })
        }

        const w = Math.max(1, Math.min(4096, Number(targetWidth || 0)))
        const h = Math.max(1, Math.min(4096, Number(targetHeight || 0)))

        const prompt = `
You are a precise vision locator. Identify the visual region(s) that match the user's instruction.
Return ONLY a JSON array. Each item can include:
{
  "polygon": [{"x":0.1,"y":0.2}, {"x":0.2,"y":0.2}, ...],
  "box": {"x":0.1,"y":0.2,"width":0.2,"height":0.2}
}
Coordinates are normalized (0-1). Use polygons when possible, otherwise provide a box.
No extra text. If nothing matches, return [].
Instruction: ${instruction}
Image size: ${w}x${h}
`

        const result = await visionAI.analyze({
            images: [imageUrl],
            prompt,
            maxTokens: 500
        })

        const parsed = extractJson(result.content)
        if (!Array.isArray(parsed)) {
            return NextResponse.json({ success: true, boxes: [] as Box[], polygons: [] as Polygon[] })
        }

        const boxes: Box[] = []
        const polygons: Polygon[] = []

        parsed.forEach((item: any) => {
            if (item?.polygon && Array.isArray(item.polygon)) {
                const poly = item.polygon
                    .map((p: any) => ({
                        x: clamp01(Number(p.x)),
                        y: clamp01(Number(p.y))
                    }))
                    .filter((p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y))
                if (poly.length >= 3) {
                    polygons.push(
                        poly.map((p: Point) => ({
                            x: Math.round(p.x * w),
                            y: Math.round(p.y * h)
                        }))
                    )
                }
            }

            const box = item?.box || item
            if (box && box.width !== undefined && box.height !== undefined) {
                const b = {
                    x: clamp01(Number(box.x)),
                    y: clamp01(Number(box.y)),
                    width: clamp01(Number(box.width)),
                    height: clamp01(Number(box.height))
                }
                if (b.width > 0 && b.height > 0) {
                    boxes.push({
                        x: Math.round(b.x * w),
                        y: Math.round(b.y * h),
                        width: Math.round(b.width * w),
                        height: Math.round(b.height * h)
                    })
                }
            }
        })

        return NextResponse.json({ success: true, boxes, polygons })
    } catch (error: any) {
        console.error('[AutoMask] Error:', error?.message || error)
        return NextResponse.json({ success: false, error: 'Auto mask failed' }, { status: 500 })
    }
}
