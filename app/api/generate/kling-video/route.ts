import { NextRequest, NextResponse } from 'next/server'
import { KlingImageAPI, cleanBase64 } from '@/lib/api/kling'
import { createVideoToAudioTask, waitForVideoToAudioTask } from '@/lib/api/kling-audio'

/**
 * 可灵视频生成 API（Omni-Video 和 Text2Video）
 */
export async function POST(request: NextRequest) {
    try {
        const {
            prompt,
            model: rawModel,
            negativePrompt,
            referenceImages,
            referenceVideos,
            aspectRatio,
            duration,
            mode,
            firstFrame,
            endFrame,
            cameraControl,
            sound,
            // 音效相关参数
            addAudio = true,  // 是否自动添加音效
            soundEffectPrompt,  // 音效提示词
            bgmPrompt,  // 配乐提示词
            asmrMode = false  // ASMR模式
        } = await request.json()

        // 模型 ID 归一化（应对前端不同版本的模型标识符）
        let model = rawModel
        if (model === 'kling-o1') model = 'kling-video-o1'
        if (model === 'kling-2.6') model = 'kling-v2-6'
        if (model === 'kling-2.5-turbo') model = 'kling-v2-5-turbo'

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
        }

        const accessKey = process.env.KLING_ACCESS_KEY
        const secretKey = process.env.KLING_SECRET_KEY

        if (!accessKey || !secretKey) {
            return NextResponse.json({ error: 'Kling API keys not configured' }, { status: 500 })
        }

        // 初始化 Kling API
        const kling = new KlingImageAPI(accessKey, secretKey)

        // 判断使用哪种视频生成 API
        const isOmniVideo = model === 'kling-video-o1'
        const isText2Video = (model?.startsWith('kling-v') && model !== 'kling-video-o1')
        const isZaiwenVideo = model === 'veo-3.1' || model === 'sora-2-pro' || model === 'veo-3.1-fast'
        const isVolcengineVideo = model === 'volcengine-doubao-video'

        // 多图参考生视频：3-4张图片时自动使用 Multi-Image2Video API（仅 kling-v1-6 支持）
        const hasMultipleImages = referenceImages && referenceImages.length >= 3 && referenceImages.length <= 4
        const isMultiImage2Video = hasMultipleImages && isText2Video

        // 图生视频：1-2张图片时使用 Image2Video API
        const isImage2Video = referenceImages && referenceImages.length > 0 && referenceImages.length <= 2 && isText2Video && !isMultiImage2Video

        if (isMultiImage2Video) {
            // 使用 Multi-Image2Video API（多图参考生视频）
            console.log('[Kling Multi-Image2Video] Generating video with Multi-Image2Video API')
            console.log(`[Kling Multi-Image2Video] Detected ${referenceImages.length} images, auto-switching to Multi-Image2Video mode`)

            if (!prompt) {
                return NextResponse.json({ error: 'Prompt is required for Multi-Image2Video' }, { status: 400 })
            }

            // 处理图片列表（3-4张）
            const imageList = referenceImages.map((img: string) => ({
                image: img.startsWith('data:') ? cleanBase64(img) : img
            }))

            // 可灵API限制：提示词最多2500字符
            let finalPrompt = prompt
            if (finalPrompt.length > 2500) {
                console.log(`[Kling Multi-Image2Video] Prompt too long (${finalPrompt.length} chars), truncating to 2500...`)
                const userRequestMatch = finalPrompt.match(/User request:\s*(.+?)(?:\.|$)/i)
                if (userRequestMatch) {
                    finalPrompt = userRequestMatch[1].substring(0, 2400)
                } else {
                    finalPrompt = finalPrompt.substring(0, 2400)
                }
            }

            // Multi-Image2Video API 只支持 kling-v1-6 模型
            const params: any = {
                model_name: process.env.KLING_MODEL_MULTI_IMAGE2VIDEO || 'kling-v1-6',
                image_list: imageList,
                prompt: finalPrompt,
                negative_prompt: negativePrompt || undefined,
                mode: mode || 'pro',
                duration: duration || '5',
                aspect_ratio: aspectRatio || '16:9',
                watermark_info: {
                    enabled: false
                }
            }

            console.log('[Kling Multi-Image2Video] Params:', {
                model: params.model_name,
                imageCount: imageList.length,
                prompt: prompt.substring(0, 100) + '...',
                mode: params.mode,
                duration: params.duration,
                aspectRatio: params.aspect_ratio
            })

            const videos = await kling.generateMultiImage2Video(params)

            if (videos.length === 0) {
                throw new Error('No videos generated')
            }

            console.log('[Kling Multi-Image2Video] Video generated successfully:', videos[0].url)

            let finalVideoUrl = videos[0].url
            let audioUrlMp3: string | undefined
            let audioUrlWav: string | undefined

            // 自动添加音效
            if (addAudio) {
                try {
                    console.log('[Kling Multi-Image2Video] Adding audio to video...')

                    const audioResult = await addAudioToVideo({
                        videoUrl: videos[0].url,
                        prompt,
                        soundEffectPrompt,
                        bgmPrompt,
                        asmrMode
                    })

                    finalVideoUrl = audioResult.videoUrl
                    audioUrlMp3 = audioResult.audioUrlMp3
                    audioUrlWav = audioResult.audioUrlWav

                    console.log('[Kling Multi-Image2Video] Audio added successfully')
                } catch (audioError: any) {
                    console.error('[Kling Multi-Image2Video] Failed to add audio:', audioError)
                    // 音效失败不影响视频返回
                }
            }

            return NextResponse.json({
                videoUrl: finalVideoUrl,
                audioUrlMp3,
                audioUrlWav,
                duration: videos[0].duration,
                model: process.env.KLING_MODEL_MULTI_IMAGE2VIDEO || 'kling-v1-6',
                success: true
            })

        } else if (isImage2Video) {
            // 使用 Image2Video API（图生视频）
            console.log('[Kling Image2Video] Generating video with Image2Video model')

            const firstImage = referenceImages[0]
            const cleanedImage = firstImage.startsWith('data:') ? cleanBase64(firstImage) : firstImage

            // 处理尾帧（如果有第二张图片）
            let imageTail: string | undefined
            if (referenceImages.length > 1) {
                const tailImage = referenceImages[1]
                imageTail = tailImage.startsWith('data:') ? cleanBase64(tailImage) : tailImage
            }

            // 可灵API限制：提示词最多2500字符
            // 如果提示词过长，需要截断或提取关键信息
            let finalPrompt = prompt || ''
            if (finalPrompt.length > 2500) {
                console.log(`[Kling Image2Video] Prompt too long (${finalPrompt.length} chars), truncating to 2500...`)

                // 尝试提取用户原始需求（通常在 "User request:" 之后）
                const userRequestMatch = finalPrompt.match(/User request:\s*(.+?)(?:\.|$)/i)
                if (userRequestMatch) {
                    finalPrompt = userRequestMatch[1].substring(0, 2400)
                } else {
                    // 如果找不到，直接截断前2400字符
                    finalPrompt = finalPrompt.substring(0, 2400)
                }
            }

            // 可灵 API 限制：当使用尾帧时，不能开启音效
            const finalSound = imageTail ? 'off' : (sound !== undefined ? sound : 'on')

            if (imageTail && finalSound === 'off') {
                console.log('[Kling Image2Video] Using tail frame, sound disabled (API limitation)')
            }

            const params: any = {
                model_name: model || process.env.KLING_MODEL_VIDEO || 'kling-v2-6',
                image: cleanedImage,
                image_tail: imageTail,
                prompt: finalPrompt || undefined,
                negative_prompt: negativePrompt || undefined,
                sound: finalSound,
                mode: mode || 'pro',
                camera_control: cameraControl || undefined,
                duration: duration || '5',
                watermark_info: {
                    enabled: false
                }
            }

            console.log('[Kling Image2Video] Params:', {
                model: params.model_name,
                hasImage: true,
                hasTail: !!imageTail,
                prompt: prompt?.substring(0, 100) + '...',
                mode: params.mode,
                duration: params.duration,
                hasCamera: !!cameraControl,
                sound: params.sound
            })

            const videos = await kling.generateImage2Video(params)

            if (videos.length === 0) {
                throw new Error('No videos generated')
            }

            console.log('[Kling Image2Video] Video generated successfully:', videos[0].url)

            let finalVideoUrl = videos[0].url
            let audioUrlMp3: string | undefined
            let audioUrlWav: string | undefined

            // 自动添加音效
            if (addAudio) {
                try {
                    console.log('[Kling Image2Video] Adding audio to video...')

                    const audioResult = await addAudioToVideo({
                        videoUrl: videos[0].url,
                        prompt,
                        soundEffectPrompt,
                        bgmPrompt,
                        asmrMode
                    })

                    finalVideoUrl = audioResult.videoUrl
                    audioUrlMp3 = audioResult.audioUrlMp3
                    audioUrlWav = audioResult.audioUrlWav

                    console.log('[Kling Image2Video] Audio added successfully')
                } catch (audioError: any) {
                    console.error('[Kling Image2Video] Failed to add audio:', audioError)
                    // 音效失败不影响视频返回
                }
            }

            return NextResponse.json({
                videoUrl: finalVideoUrl,
                audioUrlMp3,
                audioUrlWav,
                duration: videos[0].duration,
                model: params.model_name,
                success: true
            })

        } else if (isOmniVideo) {
            // 使用 Omni-Video API
            console.log('[Kling Omni-Video] Generating video with Omni-Video model')

            // 处理参考图片列表
            let imageList: Array<{ image_url: string; type?: 'first_frame' | 'end_frame' }> | undefined
            let enhancedPrompt = prompt

            if (referenceImages && referenceImages.length > 0) {
                imageList = []

                for (let i = 0; i < Math.min(referenceImages.length, 7); i++) {
                    const img = referenceImages[i]
                    const cleanedImage = img.startsWith('data:') ? cleanBase64(img) : img
                    imageList.push({ image_url: cleanedImage })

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

            // 处理首帧和尾帧
            if (firstFrame) {
                const cleanedFirstFrame = firstFrame.startsWith('data:') ? cleanBase64(firstFrame) : firstFrame
                if (!imageList) imageList = []
                imageList.unshift({ image_url: cleanedFirstFrame, type: 'first_frame' })
            }

            if (endFrame && firstFrame) { // 尾帧必须有首帧
                const cleanedEndFrame = endFrame.startsWith('data:') ? cleanBase64(endFrame) : endFrame
                if (!imageList) imageList = []
                imageList.push({ image_url: cleanedEndFrame, type: 'end_frame' })
            }

            // 处理参考视频列表
            let videoList: Array<{ video_url: string; refer_type?: 'feature' | 'base'; keep_original_sound?: 'yes' | 'no' }> | undefined

            if (referenceVideos && referenceVideos.length > 0) {
                videoList = []

                for (let i = 0; i < Math.min(referenceVideos.length, 1); i++) { // 最多1个视频
                    const video = referenceVideos[i]
                    videoList.push({
                        video_url: video.url,
                        refer_type: video.type || 'feature', // feature=特征参考, base=待编辑
                        keep_original_sound: video.keepSound ? 'yes' : 'no'
                    })

                    // 在提示词中引用视频
                    enhancedPrompt = enhancedPrompt.replace(
                        new RegExp(`\\[video${i + 1}\\]`, 'g'),
                        `<<<video_${i + 1}>>>`
                    )
                }
            }

            const params: any = {
                model_name: 'kling-video-o1',
                prompt: enhancedPrompt,
                image_list: imageList,
                video_list: videoList,
                mode: mode || 'pro', // std=标准, pro=专家模式（高品质）
                aspect_ratio: aspectRatio || '16:9',
                duration: duration || '5', // 3-10秒
                watermark_info: {
                    enabled: false
                }
            }

            // 如果有首帧或视频编辑，不需要 aspect_ratio 和 duration
            if (firstFrame || (videoList && videoList[0]?.refer_type === 'base')) {
                delete params.aspect_ratio
                delete params.duration
            }

            console.log('[Kling Omni-Video] Params:', {
                prompt: enhancedPrompt.substring(0, 100) + '...',
                hasImages: !!imageList,
                imageCount: imageList?.length || 0,
                hasVideos: !!videoList,
                videoCount: videoList?.length || 0,
                mode: params.mode,
                aspectRatio: params.aspect_ratio,
                duration: params.duration
            })

            const videos = await kling.generateOmniVideo(params)

            if (videos.length === 0) {
                throw new Error('No videos generated')
            }

            console.log('[Kling Omni-Video] Video generated successfully:', videos[0].url)

            let finalVideoUrl = videos[0].url
            let audioUrlMp3: string | undefined
            let audioUrlWav: string | undefined

            // 自动添加音效
            if (addAudio) {
                try {
                    console.log('[Kling Omni-Video] Adding audio to video...')

                    const audioResult = await addAudioToVideo({
                        videoUrl: videos[0].url,
                        prompt: enhancedPrompt,
                        soundEffectPrompt,
                        bgmPrompt,
                        asmrMode
                    })

                    finalVideoUrl = audioResult.videoUrl
                    audioUrlMp3 = audioResult.audioUrlMp3
                    audioUrlWav = audioResult.audioUrlWav

                    console.log('[Kling Omni-Video] Audio added successfully')
                } catch (audioError: any) {
                    console.error('[Kling Omni-Video] Failed to add audio:', audioError)
                    // 音效失败不影响视频返回
                }
            }

            return NextResponse.json({
                videoUrl: finalVideoUrl,
                audioUrlMp3,
                audioUrlWav,
                duration: videos[0].duration,
                model: 'kling-video-o1',
                success: true
            })

        } else if (isText2Video) {
            // 使用 Text2Video API
            console.log('[Kling Text2Video] Generating video with Text2Video model')

            // 可灵API限制：提示词最多2500字符
            let finalPrompt = prompt
            if (finalPrompt.length > 2500) {
                console.log(`[Kling Text2Video] Prompt too long (${finalPrompt.length} chars), truncating to 2500...`)
                const userRequestMatch = finalPrompt.match(/User request:\s*(.+?)(?:\.|$)/i)
                if (userRequestMatch) {
                    finalPrompt = userRequestMatch[1].substring(0, 2400)
                } else {
                    finalPrompt = finalPrompt.substring(0, 2400)
                }
            }

            const params: any = {
                model_name: model || process.env.KLING_MODEL_VIDEO || 'kling-v2-6', // 默认使用最新版本
                prompt: finalPrompt,
                negative_prompt: negativePrompt || undefined,
                sound: sound !== undefined ? sound : 'on', // 默认开启声音（仅V2.6+支持）
                mode: mode || 'pro', // std=标准, pro=专家模式
                camera_control: cameraControl || undefined,
                aspect_ratio: aspectRatio || '16:9',
                duration: duration || '5', // 5秒或10秒
                watermark_info: {
                    enabled: false
                }
            }

            console.log('[Kling Text2Video] Params:', {
                model: params.model_name,
                prompt: prompt.substring(0, 100) + '...',
                mode: params.mode,
                aspectRatio: params.aspect_ratio,
                duration: params.duration,
                hasCamera: !!cameraControl,
                sound: params.sound
            })

            const videos = await kling.generateText2Video(params)

            if (videos.length === 0) {
                throw new Error('No videos generated')
            }

            console.log('[Kling Text2Video] Video generated successfully:', videos[0].url)

            let finalVideoUrl = videos[0].url
            let audioUrlMp3: string | undefined
            let audioUrlWav: string | undefined

            // 自动添加音效
            if (addAudio) {
                try {
                    console.log('[Kling Text2Video] Adding audio to video...')

                    const audioResult = await addAudioToVideo({
                        videoUrl: videos[0].url,
                        prompt,
                        soundEffectPrompt,
                        bgmPrompt,
                        asmrMode
                    })

                    finalVideoUrl = audioResult.videoUrl
                    audioUrlMp3 = audioResult.audioUrlMp3
                    audioUrlWav = audioResult.audioUrlWav

                    console.log('[Kling Text2Video] Audio added successfully')
                } catch (audioError: any) {
                    console.error('[Kling Text2Video] Failed to add audio:', audioError)
                    // 音效失败不影响视频返回
                }
            }

            return NextResponse.json({
                videoUrl: finalVideoUrl,
                audioUrlMp3,
                audioUrlWav,
                duration: videos[0].duration,
                model: params.model_name,
                success: true
            })

        } else if (isZaiwenVideo || isVolcengineVideo) {
            // 使用 Zaiwen 或 Volcengine Video API
            console.log(`[Video API] Generating video with model: ${model}`)

            const { modelRouter } = await import('@/lib/models/router')
            const { ModelType } = await import('@/lib/models/types')

            let modelType: any
            if (isVolcengineVideo) {
                modelType = ModelType.VOLCENGINE_DOUBAO_VIDEO
            } else {
                modelType = model === 'veo-3.1' ? ModelType.VEO_3_1 :
                    model === 'sora-2-pro' ? ModelType.SORA_2 :
                        ModelType.VEO_3_FAST
            }

            const result = await modelRouter.generate(prompt, modelType, {
                aspectRatio,
                referenceImages: referenceImages || (firstFrame ? [firstFrame] : [])
            })

            return NextResponse.json({
                videoUrl: result.videoUrl,
                model: model,
                success: true
            })
        } else {
            return NextResponse.json({ error: 'Invalid video model' }, { status: 400 })
        }

    } catch (error: any) {
        console.error('[Kling Video API] Error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to generate video' },
            { status: 500 }
        )
    }
}

/**
 * 为视频添加音效的辅助函数
 */
async function addAudioToVideo(params: {
    videoUrl: string
    prompt: string
    soundEffectPrompt?: string
    bgmPrompt?: string
    asmrMode?: boolean
}): Promise<{
    videoUrl: string
    audioUrlMp3: string
    audioUrlWav: string
}> {
    const { videoUrl, prompt, soundEffectPrompt, bgmPrompt, asmrMode } = params

    // 如果没有提供音效提示词，根据视频提示词自动生成
    const finalSoundEffectPrompt = soundEffectPrompt || generateSoundEffectPrompt(prompt)
    const finalBgmPrompt = bgmPrompt || generateBgmPrompt(prompt)

    console.log('[Audio] Generated prompts:', {
        soundEffect: finalSoundEffectPrompt,
        bgm: finalBgmPrompt
    })

    // 创建音效任务
    const task = await createVideoToAudioTask({
        videoUrl,
        soundEffectPrompt: finalSoundEffectPrompt,
        bgmPrompt: finalBgmPrompt,
        asmrMode
    })

    // 等待任务完成
    const result = await waitForVideoToAudioTask(task.taskId)

    return {
        videoUrl: result.videoUrl,
        audioUrlMp3: result.audioUrlMp3,
        audioUrlWav: result.audioUrlWav
    }
}

/**
 * 根据视频提示词生成音效提示词
 */
function generateSoundEffectPrompt(videoPrompt: string): string {
    const prompt = videoPrompt.toLowerCase()

    // 根据关键词生成音效提示
    if (prompt.includes('春节') || prompt.includes('新年') || prompt.includes('过年')) {
        return '鞭炮声、烟花爆炸声、欢快的人群声'
    }

    if (prompt.includes('海浪') || prompt.includes('海边') || prompt.includes('海滩')) {
        return '海浪拍打声、海鸥叫声、海风声'
    }

    if (prompt.includes('森林') || prompt.includes('树林') || prompt.includes('自然')) {
        return '鸟鸣声、树叶沙沙声、溪流声'
    }

    if (prompt.includes('城市') || prompt.includes('街道') || prompt.includes('马路')) {
        return '汽车声、人群声、城市环境音'
    }

    if (prompt.includes('雨') || prompt.includes('下雨')) {
        return '雨滴声、雷声、雨水拍打声'
    }

    if (prompt.includes('风') || prompt.includes('刮风')) {
        return '风声、呼啸声'
    }

    if (prompt.includes('火') || prompt.includes('燃烧')) {
        return '火焰燃烧声、噼啪声'
    }

    if (prompt.includes('水') || prompt.includes('流水')) {
        return '流水声、水滴声'
    }

    // 默认环境音
    return '自然环境音、氛围音效'
}

/**
 * 根据视频提示词生成配乐提示词
 */
function generateBgmPrompt(videoPrompt: string): string {
    const prompt = videoPrompt.toLowerCase()

    // 根据关键词生成配乐提示
    if (prompt.includes('春节') || prompt.includes('新年') || prompt.includes('过年')) {
        return '欢快的中国传统音乐、喜庆的节日音乐'
    }

    if (prompt.includes('浪漫') || prompt.includes('爱情') || prompt.includes('情侣')) {
        return '浪漫的钢琴曲、温柔的旋律'
    }

    if (prompt.includes('激动') || prompt.includes('激烈') || prompt.includes('运动')) {
        return '激昂的音乐、节奏感强的配乐'
    }

    if (prompt.includes('悲伤') || prompt.includes('忧郁') || prompt.includes('伤感')) {
        return '忧伤的音乐、缓慢的旋律'
    }

    if (prompt.includes('科技') || prompt.includes('未来') || prompt.includes('现代')) {
        return '电子音乐、科技感配乐'
    }

    if (prompt.includes('自然') || prompt.includes('森林') || prompt.includes('田园')) {
        return '轻柔的自然音乐、田园风格配乐'
    }

    if (prompt.includes('恐怖') || prompt.includes('惊悚') || prompt.includes('黑暗')) {
        return '紧张的音乐、悬疑配乐'
    }

    // 默认轻音乐
    return '轻柔的背景音乐、氛围配乐'
}

