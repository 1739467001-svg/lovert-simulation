import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'

type QrBox = { x: number; y: number; width: number; height: number }

export const runtime = 'nodejs'

function decodeDataUrl(dataUrl: string): Buffer {
    const commaIndex = dataUrl.indexOf(',')
    if (commaIndex === -1) {
        return Buffer.from(dataUrl, 'base64')
    }
    const base64 = dataUrl.slice(commaIndex + 1)
    return Buffer.from(base64, 'base64')
}

async function fetchToBuffer(url: string): Promise<Buffer> {
    const res = await fetch(url)
    if (!res.ok) {
        throw new Error(`Failed to fetch image: ${res.status}`)
    }
    const arrayBuffer = await res.arrayBuffer()
    return Buffer.from(arrayBuffer)
}

export async function POST(request: NextRequest) {
    try {
        const { imageUrl, targetWidth, targetHeight } = await request.json()

        if (!imageUrl) {
            return NextResponse.json({ success: false, error: 'imageUrl is required' }, { status: 400 })
        }

        const width = Math.max(1, Math.min(4096, Number(targetWidth || 0)))
        const height = Math.max(1, Math.min(4096, Number(targetHeight || 0)))

        const buffer = imageUrl.startsWith('data:')
            ? decodeDataUrl(imageUrl)
            : await fetchToBuffer(imageUrl)

        const { data, info } = await sharp(buffer)
            .resize({
                width: width > 1 ? width : undefined,
                height: height > 1 ? height : undefined,
                fit: width > 1 && height > 1 ? 'fill' : 'inside'
            })
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true })

        const jsQR = (await import('jsqr')).default as any
        const code = jsQR(new Uint8ClampedArray(data), info.width, info.height)

        if (!code || !code.location) {
            return NextResponse.json({ success: true, boxes: [] as QrBox[] })
        }

        const loc = code.location
        const xs = [loc.topLeftCorner.x, loc.topRightCorner.x, loc.bottomRightCorner.x, loc.bottomLeftCorner.x]
        const ys = [loc.topLeftCorner.y, loc.topRightCorner.y, loc.bottomRightCorner.y, loc.bottomLeftCorner.y]
        const minX = Math.max(0, Math.min(...xs))
        const minY = Math.max(0, Math.min(...ys))
        const maxX = Math.min(info.width, Math.max(...xs))
        const maxY = Math.min(info.height, Math.max(...ys))

        const box: QrBox = {
            x: minX,
            y: minY,
            width: Math.max(1, maxX - minX),
            height: Math.max(1, maxY - minY)
        }

        return NextResponse.json({ success: true, boxes: [box] })
    } catch (error: any) {
        console.error('[QR Detect] Error:', error?.message || error)
        return NextResponse.json({ success: false, error: 'QR detect failed' }, { status: 500 })
    }
}
