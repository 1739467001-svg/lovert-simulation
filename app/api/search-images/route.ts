import { NextRequest, NextResponse } from 'next/server'

/**
 * Image Search API - Returns reference images for design inspiration
 * Uses reliable placeholder images
 */
export async function POST(request: NextRequest) {
    try {
        const { query, count = 9 } = await request.json()

        if (!query) {
            return NextResponse.json({ error: 'Query is required' }, { status: 400 })
        }

        // Use Lorem Picsum - a reliable placeholder image service
        // picsum.photos provides high-quality placeholder images
        const images = []

        for (let i = 0; i < count; i++) {
            // Use seed-based URLs for consistent but varied images
            const seed = `${query.replace(/\s+/g, '-')}-${i}`

            images.push({
                url: `https://picsum.photos/seed/${seed}/400/400`,
                thumbnail: `https://picsum.photos/seed/${seed}/100/100`,
                description: `${query} reference ${i + 1}`
            })
        }

        return NextResponse.json({
            success: true,
            images
        })

    } catch (error: any) {
        console.error('[API /search-images] Error:', error)

        // Fallback to stable placeholders
        return NextResponse.json({
            success: true,
            images: Array(9).fill(0).map((_, i) => ({
                url: `https://picsum.photos/seed/design-${i}/400/400`,
                thumbnail: `https://picsum.photos/seed/design-${i}/100/100`
            }))
        })
    }
}
