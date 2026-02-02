import { NextRequest, NextResponse } from 'next/server'
import { KlingImageAPI } from '@/lib/api/kling'

const klingAPI = new KlingImageAPI(
    process.env.KLING_ACCESS_KEY || '',
    process.env.KLING_SECRET_KEY || ''
)

/**
 * 可灵自定义主体管理 API
 * 创建、查询、删除自定义主体
 */

// 创建自定义主体
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { 
            element_name, 
            element_description, 
            element_frontal_image, 
            element_refer_list,
            tag_list 
        } = body

        console.log('[Kling Custom Element] Creating custom element...')

        // 验证必需参数
        if (!element_name || !element_description || !element_frontal_image || !element_refer_list) {
            return NextResponse.json(
                { error: '缺少必需参数：element_name, element_description, element_frontal_image, element_refer_list' },
                { status: 400 }
            )
        }

        // 验证参数长度
        if (element_name.length > 20) {
            return NextResponse.json(
                { error: '主体名称不能超过20个字符' },
                { status: 400 }
            )
        }

        if (element_description.length > 100) {
            return NextResponse.json(
                { error: '主体描述不能超过100个字符' },
                { status: 400 }
            )
        }

        // 验证参考图数量
        if (!Array.isArray(element_refer_list) || element_refer_list.length < 1 || element_refer_list.length > 3) {
            return NextResponse.json(
                { error: '参考图列表必须包含1-3张图片' },
                { status: 400 }
            )
        }

        // 创建自定义主体
        const createResponse = await klingAPI.createCustomElement({
            element_name,
            element_description,
            element_frontal_image,
            element_refer_list,
            tag_list
        })

        if (createResponse.code !== 0) {
            throw new Error(`Create custom element failed: ${createResponse.message}`)
        }

        console.log('[Kling Custom Element] Custom element created successfully!')

        return NextResponse.json({
            success: true,
            element: createResponse.data,
            message: '自定义主体创建成功'
        })

    } catch (error: any) {
        console.error('[Kling Custom Element] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Create custom element failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

// 查询自定义主体列表
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const pageNum = parseInt(searchParams.get('pageNum') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '30')
        const type = searchParams.get('type') || 'custom' // 'custom' 或 'preset'

        console.log(`[Kling Custom Element] Fetching ${type} elements (page ${pageNum}, size ${pageSize})...`)

        let listResponse
        if (type === 'preset') {
            // 查询官方主体库
            listResponse = await klingAPI.getPresetElements(pageNum, pageSize)
        } else {
            // 查询自定义主体
            listResponse = await klingAPI.getCustomElements(pageNum, pageSize)
        }

        if (listResponse.code !== 0) {
            throw new Error(`Get elements failed: ${listResponse.message}`)
        }

        console.log(`[Kling Custom Element] Found ${listResponse.data.length} elements`)

        return NextResponse.json({
            success: true,
            elements: listResponse.data,
            pageNum,
            pageSize,
            type,
            count: listResponse.data.length
        })

    } catch (error: any) {
        console.error('[Kling Custom Element] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Get elements failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

// 删除自定义主体
export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json()
        const { element_id } = body

        console.log('[Kling Custom Element] Deleting custom element...')

        // 验证必需参数
        if (!element_id) {
            return NextResponse.json(
                { error: '缺少必需参数：element_id' },
                { status: 400 }
            )
        }

        // 删除自定义主体
        const deleteResponse = await klingAPI.deleteCustomElement({
            element_id
        })

        if (deleteResponse.code !== 0) {
            throw new Error(`Delete custom element failed: ${deleteResponse.message}`)
        }

        console.log('[Kling Custom Element] Custom element deleted successfully!')

        return NextResponse.json({
            success: true,
            task_id: deleteResponse.data.task_id,
            task_status: deleteResponse.data.task_status,
            message: '自定义主体删除成功'
        })

    } catch (error: any) {
        console.error('[Kling Custom Element] Error:', error)
        
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Delete custom element failed',
                details: error.toString()
            },
            { status: 500 }
        )
    }
}

