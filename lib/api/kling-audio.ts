/**
 * Kling Video-to-Audio API
 * 为视频生成音效和配乐
 */

import * as crypto from 'crypto'

const KLING_API_BASE = process.env.KLING_API_URL || 'https://api-beijing.klingai.com'

/**
 * 生成 JWT Token
 */
function generateJWT(accessKey: string, secretKey: string): string {
    const header = {
        alg: 'HS256',
        typ: 'JWT'
    }

    const now = Math.floor(Date.now() / 1000)
    const payload = {
        iss: accessKey,
        exp: now + 1800, // 30分钟过期
        nbf: now - 5 // 5秒前开始生效
    }

    const encodeBase64 = (obj: any) => {
        return Buffer.from(JSON.stringify(obj))
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '')
    }

    const headerEncoded = encodeBase64(header)
    const payloadEncoded = encodeBase64(payload)
    const signatureInput = `${headerEncoded}.${payloadEncoded}`

    const signature = crypto
        .createHmac('sha256', secretKey)
        .update(signatureInput)
        .digest('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '')

    return `${headerEncoded}.${payloadEncoded}.${signature}`
}

/**
 * 创建视频生音效任务
 */
export async function createVideoToAudioTask(params: {
    videoId?: string
    videoUrl?: string
    soundEffectPrompt?: string
    bgmPrompt?: string
    asmrMode?: boolean
    externalTaskId?: string
    callbackUrl?: string
}): Promise<{
    taskId: string
    taskStatus: string
    createdAt: number
    updatedAt: number
}> {
    const accessKey = process.env.KLING_ACCESS_KEY
    const secretKey = process.env.KLING_SECRET_KEY

    if (!accessKey || !secretKey) {
        throw new Error('Kling API credentials not configured')
    }

    // 验证参数
    if (!params.videoId && !params.videoUrl) {
        throw new Error('Either videoId or videoUrl must be provided')
    }

    if (params.videoId && params.videoUrl) {
        throw new Error('Cannot provide both videoId and videoUrl')
    }

    const token = generateJWT(accessKey, secretKey)

    const requestBody: any = {}
    
    if (params.videoId) {
        requestBody.video_id = params.videoId
    }
    
    if (params.videoUrl) {
        requestBody.video_url = params.videoUrl
    }
    
    if (params.soundEffectPrompt) {
        requestBody.sound_effect_prompt = params.soundEffectPrompt.substring(0, 200)
    }
    
    if (params.bgmPrompt) {
        requestBody.bgm_prompt = params.bgmPrompt.substring(0, 200)
    }
    
    if (params.asmrMode !== undefined) {
        requestBody.asmr_mode = params.asmrMode
    }
    
    if (params.externalTaskId) {
        requestBody.external_task_id = params.externalTaskId
    }
    
    if (params.callbackUrl) {
        requestBody.callback_url = params.callbackUrl
    }

    console.log('[Kling Audio] Creating video-to-audio task:', {
        hasVideoId: !!params.videoId,
        hasVideoUrl: !!params.videoUrl,
        hasSoundEffect: !!params.soundEffectPrompt,
        hasBgm: !!params.bgmPrompt,
        asmrMode: params.asmrMode
    })

    const response = await fetch(`${KLING_API_BASE}/v1/audio/video-to-audio`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
    })

    const result = await response.json()

    if (!response.ok || result.code !== 0) {
        console.error('[Kling Audio] Task creation failed:', result)
        throw new Error(result.message || 'Failed to create video-to-audio task')
    }

    console.log('[Kling Audio] Task created:', result.data.task_id)

    return {
        taskId: result.data.task_id,
        taskStatus: result.data.task_status,
        createdAt: result.data.created_at,
        updatedAt: result.data.updated_at
    }
}

/**
 * 查询视频生音效任务状态
 */
export async function queryVideoToAudioTask(taskId: string): Promise<{
    taskId: string
    taskStatus: 'submitted' | 'processing' | 'succeed' | 'failed'
    taskStatusMsg?: string
    taskResult?: {
        videos: Array<{
            id: string
            url: string
            duration: string
        }>
        audios: Array<{
            id: string
            urlMp3: string
            urlWav: string
            durationMp3: string
            durationWav: string
        }>
    }
    createdAt: number
    updatedAt: number
}> {
    const accessKey = process.env.KLING_ACCESS_KEY
    const secretKey = process.env.KLING_SECRET_KEY

    if (!accessKey || !secretKey) {
        throw new Error('Kling API credentials not configured')
    }

    const token = generateJWT(accessKey, secretKey)

    const response = await fetch(`${KLING_API_BASE}/v1/audio/video-to-audio/${taskId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    })

    const result = await response.json()

    if (!response.ok || result.code !== 0) {
        console.error('[Kling Audio] Query failed:', result)
        throw new Error(result.message || 'Failed to query video-to-audio task')
    }

    const data = result.data

    return {
        taskId: data.task_id,
        taskStatus: data.task_status,
        taskStatusMsg: data.task_status_msg,
        taskResult: data.task_result ? {
            videos: data.task_result.videos?.map((v: any) => ({
                id: v.id,
                url: v.url,
                duration: v.duration
            })) || [],
            audios: data.task_result.audios?.map((a: any) => ({
                id: a.id,
                urlMp3: a.url_mp3,
                urlWav: a.url_wav,
                durationMp3: a.duration_mp3,
                durationWav: a.duration_wav
            })) || []
        } : undefined,
        createdAt: data.created_at,
        updatedAt: data.updated_at
    }
}

/**
 * 轮询等待视频生音效任务完成
 */
export async function waitForVideoToAudioTask(
    taskId: string,
    maxAttempts: number = 60,
    intervalMs: number = 5000
): Promise<{
    videoUrl: string
    audioUrlMp3: string
    audioUrlWav: string
    duration: string
}> {
    console.log('[Kling Audio] Waiting for task:', taskId)

    for (let i = 0; i < maxAttempts; i++) {
        const result = await queryVideoToAudioTask(taskId)

        console.log(`[Kling Audio] Attempt ${i + 1}/${maxAttempts}, status: ${result.taskStatus}`)

        if (result.taskStatus === 'succeed') {
            if (!result.taskResult?.videos?.[0] || !result.taskResult?.audios?.[0]) {
                throw new Error('Task succeeded but no video/audio in result')
            }

            const video = result.taskResult.videos[0]
            const audio = result.taskResult.audios[0]

            console.log('[Kling Audio] Task completed successfully')

            return {
                videoUrl: video.url,
                audioUrlMp3: audio.urlMp3,
                audioUrlWav: audio.urlWav,
                duration: video.duration
            }
        }

        if (result.taskStatus === 'failed') {
            throw new Error(`Task failed: ${result.taskStatusMsg || 'Unknown error'}`)
        }

        // 等待后重试
        await new Promise(resolve => setTimeout(resolve, intervalMs))
    }

    throw new Error('Task timeout: exceeded maximum attempts')
}

