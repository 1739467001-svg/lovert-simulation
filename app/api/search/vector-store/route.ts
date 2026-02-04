import { NextRequest, NextResponse } from 'next/server'

/**
 * 向量数据库管理 API
 * 用于存储和管理图片向量
 */

// 简单的内存向量存储（生产环境应使用专业向量数据库如 Milvus、Pinecone 等）
interface VectorItem {
    id: string
    imageUrl: string
    embedding: number[]
    metadata: {
        title?: string
        description?: string
        tags?: string[]
        createdAt: number
    }
}

// 内存存储（重启后会丢失，生产环境应使用持久化存储）
let vectorStore: VectorItem[] = []

/**
 * 添加图片到向量库
 * POST /api/search/vector-store
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { imageUrl, title, description, tags } = body

        if (!imageUrl) {
            return NextResponse.json(
                { error: 'imageUrl is required' },
                { status: 400 }
            )
        }

        console.log('[Vector Store] Adding image to vector store:', imageUrl)

        // 生成图片向量
        const embedding = await generateImageEmbedding(imageUrl)

        // 创建向量项
        const vectorItem: VectorItem = {
            id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            imageUrl,
            embedding,
            metadata: {
                title,
                description,
                tags,
                createdAt: Date.now()
            }
        }

        // 添加到存储
        vectorStore.push(vectorItem)

        console.log(`[Vector Store] Added image, total items: ${vectorStore.length}`)

        return NextResponse.json({
            success: true,
            id: vectorItem.id,
            message: 'Image added to vector store',
            totalItems: vectorStore.length
        })

    } catch (error: any) {
        console.error('[Vector Store] Error:', error)

        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to add image to vector store',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

/**
 * 搜索相似图片
 * GET /api/search/vector-store?query=xxx&imageUrl=xxx&limit=6
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const query = searchParams.get('query')
        const imageUrl = searchParams.get('imageUrl')
        const limit = parseInt(searchParams.get('limit') || '6')

        if (!query && !imageUrl) {
            return NextResponse.json(
                { error: 'Either query or imageUrl is required' },
                { status: 400 }
            )
        }

        console.log('[Vector Store] Searching similar images...')
        console.log('[Vector Store] Query:', query)
        console.log('[Vector Store] Image URL:', imageUrl)
        console.log('[Vector Store] Total items in store:', vectorStore.length)

        if (vectorStore.length === 0) {
            return NextResponse.json({
                success: true,
                results: [],
                message: 'Vector store is empty. Please add images first.'
            })
        }

        // 生成查询向量
        const queryEmbedding = await generateQueryEmbedding(query, imageUrl)

        // 计算相似度并排序
        const results = vectorStore.map(item => ({
            ...item,
            similarity: cosineSimilarity(queryEmbedding, item.embedding)
        }))
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, limit)

        console.log(`[Vector Store] Found ${results.length} similar images`)

        return NextResponse.json({
            success: true,
            results: results.map(item => ({
                id: item.id,
                imageUrl: item.imageUrl,
                title: item.metadata.title,
                description: item.metadata.description,
                tags: item.metadata.tags,
                similarity: item.similarity,
                createdAt: item.metadata.createdAt
            })),
            totalItems: vectorStore.length
        })

    } catch (error: any) {
        console.error('[Vector Store] Search error:', error)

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
 * 删除向量库中的图片
 * DELETE /api/search/vector-store?id=xxx
 */
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json(
                { error: 'id is required' },
                { status: 400 }
            )
        }

        const initialLength = vectorStore.length
        vectorStore = vectorStore.filter(item => item.id !== id)

        if (vectorStore.length === initialLength) {
            return NextResponse.json(
                { error: 'Image not found' },
                { status: 404 }
            )
        }

        console.log(`[Vector Store] Deleted image ${id}, remaining: ${vectorStore.length}`)

        return NextResponse.json({
            success: true,
            message: 'Image deleted from vector store',
            totalItems: vectorStore.length
        })

    } catch (error: any) {
        console.error('[Vector Store] Delete error:', error)

        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Delete failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

/**
 * 生成图片向量
 */
async function generateImageEmbedding(imageUrl: string): Promise<number[]> {
    const apiKey = process.env.ARK_API_KEY

    if (!apiKey) {
        throw new Error('ARK_API_KEY not configured')
    }

    const response = await fetch(`${process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'}/embeddings/multimodal`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: process.env.VOLCENGINE_EMBEDDING_MODEL || 'doubao-embedding-vision-251215',
            input: [
                {
                    type: 'image_url',
                    image_url: {
                        url: imageUrl
                    }
                }
            ],
            encoding_format: 'float',
            dimensions: 1024
        })
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Doubao Embedding API error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    return data.data.embedding
}

/**
 * 生成查询向量（支持文本、图片或混合）
 */
async function generateQueryEmbedding(query?: string | null, imageUrl?: string | null): Promise<number[]> {
    const apiKey = process.env.ARK_API_KEY

    if (!apiKey) {
        throw new Error('ARK_API_KEY not configured')
    }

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

    const response = await fetch(`${process.env.VOLCENGINE_API_URL || 'https://ark.cn-beijing.volces.com/api/v3'}/embeddings/multimodal`, {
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

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Doubao Embedding API error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    return data.data.embedding
}

/**
 * 计算余弦相似度
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
        throw new Error('Vectors must have the same length')
    }

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i]
        normA += vecA[i] * vecA[i]
        normB += vecB[i] * vecB[i]
    }

    normA = Math.sqrt(normA)
    normB = Math.sqrt(normB)

    if (normA === 0 || normB === 0) {
        return 0
    }

    return dotProduct / (normA * normB)
}

