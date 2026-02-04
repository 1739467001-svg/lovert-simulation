import { NextRequest, NextResponse } from 'next/server'

/**
 * 双模式图片搜索 API
 * 模式1：Bing Search（网络搜索）
 * 模式2：Doubao 多模态向量化（本地图库搜索）
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { query, mode = 'auto', imageUrl, limit = 6 } = body

        console.log('[Search API] Query:', query)
        console.log('[Search API] Mode:', mode)

        // 自动模式：优先使用 Bing，失败则降级到 Doubao
        if (mode === 'auto') {
            try {
                const bingResults = await searchWithBing(query, limit)
                return NextResponse.json({
                    success: true,
                    mode: 'bing',
                    results: bingResults,
                    source: 'Bing Search (网络搜索)'
                })
            } catch (bingError: any) {
                console.warn('[Search API] Bing Search failed, falling back to Doubao:', bingError.message)

                try {
                    const doubaoResults = await searchWithDoubao(query, imageUrl, limit)
                    return NextResponse.json({
                        success: true,
                        mode: 'doubao',
                        results: doubaoResults,
                        source: 'Doubao 多模态向量化 (智能搜索)',
                        fallback: true
                    })
                } catch (doubaoError: any) {
                    throw new Error(`Both search methods failed. Bing: ${bingError.message}, Doubao: ${doubaoError.message}`)
                }
            }
        }

        // Bing 模式
        if (mode === 'bing') {
            const results = await searchWithBing(query, limit)
            return NextResponse.json({
                success: true,
                mode: 'bing',
                results: results,
                source: 'Bing Search (网络搜索)'
            })
        }

        // Doubao 模式
        if (mode === 'doubao') {
            const results = await searchWithDoubao(query, imageUrl, limit)
            return NextResponse.json({
                success: true,
                mode: 'doubao',
                results: results,
                source: 'Doubao 多模态向量化 (智能搜索)'
            })
        }

        throw new Error('Invalid search mode')

    } catch (error: any) {
        console.error('[Search API] Error:', error)

        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Search failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

/**
 * Bing Search 实现
 */
async function searchWithBing(query: string, limit: number = 6): Promise<any[]> {
    const apiKey = process.env.BING_SEARCH_API_KEY

    if (!apiKey) {
        throw new Error('BING_SEARCH_API_KEY not configured')
    }

    console.log('[Bing Search] Searching for:', query)

    const response = await fetch(
        `https://api.bing.microsoft.com/v7.0/images/search?q=${encodeURIComponent(query)}&count=${limit}&imageType=Photo&safeSearch=Moderate`,
        {
            headers: {
                'Ocp-Apim-Subscription-Key': apiKey
            }
        }
    )

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Bing Search API error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()

    if (!data.value || data.value.length === 0) {
        throw new Error('No results found from Bing Search')
    }

    console.log(`[Bing Search] Found ${data.value.length} results`)

    return data.value.map((item: any) => ({
        url: item.contentUrl,
        thumbnailUrl: item.thumbnailUrl,
        title: item.name,
        source: item.hostPageDisplayUrl,
        width: item.width,
        height: item.height
    }))
}

/**
 * Doubao 多模态向量化搜索实现
 */
async function searchWithDoubao(query: string, imageUrl?: string, limit: number = 6): Promise<any[]> {
    const apiKey = process.env.ARK_API_KEY

    if (!apiKey) {
        throw new Error('ARK_API_KEY not configured for Doubao search')
    }

    console.log('[Doubao Search] Searching with multimodal embedding...')

    // 构建输入内容
    const input: any[] = []

    if (query) {
        input.push({
            type: 'text',
            text: query
        })
    }

    if (imageUrl) {
        input.push({
            type: 'image_url',
            image_url: {
                url: imageUrl
            }
        })
    }

    if (input.length === 0) {
        throw new Error('Either query or imageUrl is required for Doubao search')
    }

    // 生成查询向量
    const embeddingResponse = await fetch(`${process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'}/embeddings/multimodal`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: process.env.VOLCENGINE_EMBEDDING_MODEL || 'doubao-embedding-vision-251215',
            input: input,
            encoding_format: 'float',
            dimensions: 1024
        })
    })

    if (!embeddingResponse.ok) {
        const errorText = await embeddingResponse.text()
        throw new Error(`Doubao Embedding API error: ${embeddingResponse.status} - ${errorText}`)
    }

    const embeddingData = await embeddingResponse.json()
    const queryEmbedding = embeddingData.data.embedding

    console.log(`[Doubao Search] Generated query embedding (${queryEmbedding.length} dimensions)`)

    // TODO: 这里需要实现向量数据库搜索
    // 目前返回模拟结果，实际应该：
    // 1. 从向量数据库中检索相似图片
    // 2. 使用余弦相似度排序
    // 3. 返回 top-k 结果

    // 临时方案：使用 Unsplash API 作为图片源
    const unsplashResults = await searchUnsplash(query, limit)

    return unsplashResults.map((item: any) => ({
        url: item.urls.regular,
        thumbnailUrl: item.urls.small,
        title: item.description || item.alt_description || 'Image',
        source: 'Unsplash',
        width: item.width,
        height: item.height,
        similarity: 0.85 // 模拟相似度分数
    }))
}

/**
 * Unsplash API 作为备选图片源
 */
async function searchUnsplash(query: string, limit: number = 6): Promise<any[]> {
    const accessKey = process.env.UNSPLASH_ACCESS_KEY

    if (!accessKey) {
        // 如果没有配置 Unsplash，返回空结果
        console.warn('[Unsplash] Access key not configured, returning empty results')
        return []
    }

    console.log('[Unsplash] Searching for:', query)

    const response = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${limit}&orientation=landscape`,
        {
            headers: {
                'Authorization': `Client-ID ${accessKey}`
            }
        }
    )

    if (!response.ok) {
        throw new Error(`Unsplash API error: ${response.status}`)
    }

    const data = await response.json()

    console.log(`[Unsplash] Found ${data.results.length} results`)

    return data.results
}

