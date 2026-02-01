import { NextRequest, NextResponse } from 'next/server'

/**
 * 网络搜索 API
 * 使用 Bing Search API 或 Google Custom Search API
 */

interface SearchResult {
    title: string
    snippet: string
    url: string
    image?: string
}

interface ImageSearchResult {
    url: string
    thumbnail: string
    title: string
    source: string
}

export async function POST(request: NextRequest) {
    try {
        const { query, type = 'web', limit = 10 } = await request.json()

        if (!query) {
            return NextResponse.json({ error: 'Query is required' }, { status: 400 })
        }

        // 使用 Bing Search API
        const bingApiKey = process.env.BING_SEARCH_API_KEY
        
        if (!bingApiKey) {
            return NextResponse.json(
                { error: 'Search API key not configured' },
                { status: 500 }
            )
        }

        if (type === 'image') {
            // 图片搜索
            const response = await fetch(
                `https://api.bing.microsoft.com/v7.0/images/search?q=${encodeURIComponent(query)}&count=${limit}&imageType=Photo&safeSearch=Moderate`,
                {
                    headers: {
                        'Ocp-Apim-Subscription-Key': bingApiKey
                    }
                }
            )

            if (!response.ok) {
                throw new Error('Image search failed')
            }

            const data = await response.json()
            const images: ImageSearchResult[] = data.value?.map((item: any) => ({
                url: item.contentUrl,
                thumbnail: item.thumbnailUrl,
                title: item.name,
                source: item.hostPageDisplayUrl
            })) || []

            return NextResponse.json({ images })

        } else {
            // 网页搜索
            const response = await fetch(
                `https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(query)}&count=${limit}&responseFilter=Webpages`,
                {
                    headers: {
                        'Ocp-Apim-Subscription-Key': bingApiKey
                    }
                }
            )

            if (!response.ok) {
                throw new Error('Web search failed')
            }

            const data = await response.json()
            const results: SearchResult[] = data.webPages?.value?.map((item: any) => ({
                title: item.name,
                snippet: item.snippet,
                url: item.url
            })) || []

            return NextResponse.json({ results })
        }

    } catch (error: any) {
        console.error('[API /api/search] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Search failed' },
            { status: 500 }
        )
    }
}

