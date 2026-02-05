import { NextResponse } from 'next/server'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const url = searchParams.get('url')

    if (!url) {
        return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
    }

    const maxRetries = 3
    const timeoutMs = 15000 // 15s timeout

    for (let i = 0; i < maxRetries; i++) {
        try {
            console.log(`[ImageProxy] Fetching image (Attempt ${i + 1}/${maxRetries}): ${url.substring(0, 100)}...`)

            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

            const response = await fetch(url, { signal: controller.signal })
            clearTimeout(timeoutId)

            if (!response.ok) {
                console.warn(`[ImageProxy] Attempt ${i + 1} failed with status: ${response.status}`)
                if (i === maxRetries - 1) {
                    return NextResponse.json({ error: 'Failed to fetch image' }, { status: response.status })
                }
                await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))) // Exponential backoff
                continue
            }

            const contentType = response.headers.get('content-type') || 'application/octet-stream'
            const arrayBuffer = await response.arrayBuffer()

            return new NextResponse(arrayBuffer, {
                headers: {
                    'Content-Type': contentType,
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'public, max-age=31536000, immutable'
                }
            })
        } catch (error: any) {
            console.error(`[ImageProxy] Attempt ${i + 1} error:`, error.message)
            if (i === maxRetries - 1) {
                return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
            }
            await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)))
        }
    }
}
