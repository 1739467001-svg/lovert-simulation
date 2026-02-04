import { NextRequest, NextResponse } from 'next/server'
import { KlingImageAPI, cleanBase64 } from '@/lib/api/kling'

/**
 * 可灵图片生成 API
 */
export async function POST(request: NextRequest) {
    try {
        const { prompt, model, referenceImages, aspectRatio, resolution, negativePrompt } = await request.json()

        if (!prompt && !referenceImages) {
            return NextResponse.json({ error: 'Prompt or reference images are required' }, { status: 400 })
        }

        const accessKey = process.env.KLING_ACCESS_KEY
        const secretKey = process.env.KLING_SECRET_KEY

        if (!accessKey || !secretKey) {
            return NextResponse.json({ error: 'Kling API keys not configured' }, { status: 500 })
        }

        // 初始化 Kling API
        const kling = new KlingImageAPI(accessKey, secretKey)

        // 判断使用哪种模型/API
        const isOmni = model === 'kling-image-o1'
        const isMultiImage2Image = model === 'kling-multi-image2image'

        if (isMultiImage2Image) {
            // 使用多图参考生图 API
            console.log('[Kling Multi-Image2Image] Generating image with multi-image reference')

            if (!referenceImages || referenceImages.length === 0) {
                return NextResponse.json({ error: 'At least 1 reference image is required for Multi-Image2Image' }, { status: 400 })
            }

            if (referenceImages.length > 4) {
                return NextResponse.json({ error: 'Maximum 4 subject images allowed for Multi-Image2Image' }, { status: 400 })
            }

            // 处理主体图片列表（1-4张）
            const subjectImageList = referenceImages.slice(0, 4).map((img: string) => ({
                subject_image: img.startsWith('data:') ? cleanBase64(img) : img
            }))

            // 可选：场景图和风格图（如果有更多图片）
            // 这里简化处理，只使用前4张作为主体图
            // 实际使用中可以让用户指定哪些是主体图、哪个是场景图、哪个是风格图

            const params: any = {
                model_name: process.env.KLING_MODEL_IMAGE?.replace('kling-', '') || 'kling-v2-1', // Multi-Image2Image 支持 v2 和 v2-1
                prompt: prompt || undefined,
                subject_image_list: subjectImageList,
                aspect_ratio: aspectRatio || '16:9',
                n: 1,
                watermark_info: {
                    enabled: false
                }
            }

            console.log('[Kling Multi-Image2Image] Params:', {
                prompt: prompt?.substring(0, 100) + '...',
                subjectImageCount: subjectImageList.length,
                aspectRatio: params.aspect_ratio
            })

            const imageUrls = await kling.generateMultiImage2Image(params)

            if (imageUrls.length === 0) {
                throw new Error('No images generated')
            }

            console.log('[Kling Multi-Image2Image] Image generated successfully:', imageUrls[0])

            return NextResponse.json({
                imageUrl: imageUrls[0],
                model: 'kling-multi-image2image',
                success: true
            })

        } else if (isOmni) {
            // 使用 Omni-Image 模型
            console.log('[Kling Omni] Generating image with Omni-Image model')

            // 处理参考图片列表
            let imageList: Array<{ image: string }> | undefined
            let enhancedPrompt = prompt

            if (referenceImages && referenceImages.length > 0) {
                imageList = []

                for (let i = 0; i < Math.min(referenceImages.length, 10); i++) {
                    const img = referenceImages[i]
                    const cleanedImage = img.startsWith('data:') ? cleanBase64(img) : img
                    imageList.push({ image: cleanedImage })

                    // 在提示词中引用图片
                    enhancedPrompt = enhancedPrompt.replace(
                        new RegExp(`\\[image${i + 1}\\]`, 'g'),
                        `<<<image_${i + 1}>>>`
                    )
                }

                // 如果提示词中没有引用图片，自动添加
                if (!enhancedPrompt.includes('<<<image_')) {
                    enhancedPrompt = `参考图片: <<<image_1>>>. ${enhancedPrompt}`
                }
            }

            const params: any = {
                model_name: 'kling-image-o1',
                prompt: enhancedPrompt,
                image_list: imageList,
                resolution: resolution || '2k',
                aspect_ratio: aspectRatio || 'auto', // Omni 支持 auto
                n: 1,
                watermark_info: {
                    enabled: false
                }
            }

            console.log('[Kling Omni] Params:', {
                prompt: enhancedPrompt.substring(0, 100) + '...',
                hasImages: !!imageList,
                imageCount: imageList?.length || 0,
                resolution: params.resolution,
                aspectRatio: params.aspect_ratio
            })

            const imageUrls = await kling.generateOmniImage(params)

            if (imageUrls.length === 0) {
                throw new Error('No images generated')
            }

            console.log('[Kling Omni] Image generated successfully:', imageUrls[0])

            return NextResponse.json({
                imageUrl: imageUrls[0],
                model: 'kling-image-o1',
                success: true
            })

        } else {
            // 使用标准模型
            const modelName = model?.startsWith('kling-')
                ? model.replace('kling-', '') as any
                : (process.env.KLING_MODEL_IMAGE?.replace('kling-', '') || 'v2-1')

            // 处理参考图片
            let imageBase64: string | undefined
            let imageReference: 'subject' | 'face' | undefined

            if (referenceImages && referenceImages.length > 0) {
                const firstImage = referenceImages[0]
                imageBase64 = firstImage.startsWith('data:') ? cleanBase64(firstImage) : firstImage

                if (modelName === 'v1-5') {
                    imageReference = 'subject'
                }
            }

            const params: any = {
                model_name: `kling-${modelName}`,
                prompt: prompt,
                negative_prompt: negativePrompt || undefined,
                image: imageBase64,
                image_reference: imageReference,
                resolution: resolution || '2k',
                aspect_ratio: aspectRatio || '16:9',
                n: 1,
                watermark_info: {
                    enabled: false
                }
            }

            console.log('[Kling] Generating image with params:', {
                model: params.model_name,
                prompt: prompt.substring(0, 50) + '...',
                hasImage: !!imageBase64,
                resolution: params.resolution,
                aspectRatio: params.aspect_ratio
            })

            const imageUrls = await kling.generateImage(params)

            if (imageUrls.length === 0) {
                throw new Error('No images generated')
            }

            console.log('[Kling] Image generated successfully:', imageUrls[0])

            return NextResponse.json({
                imageUrl: imageUrls[0],
                model: `kling-${modelName}`,
                success: true
            })
        }

    } catch (error: any) {
        console.error('[Kling API] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to generate image' },
            { status: 500 }
        )
    }
}

