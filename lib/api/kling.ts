/**
 * 可灵（Kling）图片生成 API 集成
 * 文档：https://platform.klingai.com/docs
 */

interface KlingImageGenerationRequest {
    model_name?: 'kling-v1' | 'kling-v1-5' | 'kling-v2' | 'kling-v2-new' | 'kling-v2-1'
    prompt: string
    negative_prompt?: string
    image?: string // Base64 或 URL
    image_reference?: 'subject' | 'face'
    image_fidelity?: number // 0-1
    human_fidelity?: number // 0-1
    resolution?: '1k' | '2k'
    n?: number // 1-9
    aspect_ratio?: '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9'
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingOmniImageRequest {
    model_name?: 'kling-image-o1'
    prompt: string // 支持 <<<image_1>>> 格式引用图片
    image_list?: Array<{
        image: string // Base64 或 URL
    }>
    element_list?: Array<{
        element_id: number
    }>
    resolution?: '1k' | '2k'
    n?: number // 1-9
    aspect_ratio?: '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9' | 'auto'
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingMultiImage2ImageRequest {
    model_name?: 'kling-v2' | 'kling-v2-1'
    prompt?: string // 正向提示词
    subject_image_list: Array<{
        subject_image: string // Base64 或 URL，1-4张
    }>
    scene_image?: string // 场景参考图
    style_image?: string // 风格参考图
    n?: number // 1-9
    aspect_ratio?: '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9'
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingOmniVideoRequest {
    model_name?: 'kling-video-o1'
    prompt: string // 支持 <<<element_N>>>, <<<image_N>>>, <<<video_N>>> 格式
    image_list?: Array<{
        image_url: string // Base64 或 URL
        type?: 'first_frame' | 'end_frame' // 首帧或尾帧
    }>
    element_list?: Array<{
        element_id: number
    }>
    video_list?: Array<{
        video_url: string // 视频 URL
        refer_type?: 'feature' | 'base' // feature=特征参考, base=待编辑视频
        keep_original_sound?: 'yes' | 'no' // 是否保留原声
    }>
    mode?: 'std' | 'pro' // std=标准模式, pro=专家模式（高品质）
    aspect_ratio?: '16:9' | '9:16' | '1:1' // 画面比例
    duration?: '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' // 视频时长（秒）
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingText2VideoRequest {
    model_name?: 'kling-v1' | 'kling-v1-6' | 'kling-v2-master' | 'kling-v2-1-master' | 'kling-v2-5-turbo' | 'kling-v2-6'
    prompt: string // 正向提示词
    negative_prompt?: string // 负向提示词
    sound?: 'on' | 'off' // 是否生成声音（仅V2.6+支持）
    cfg_scale?: number // 自由度 0-1（V2.x不支持）
    mode?: 'std' | 'pro' // std=标准, pro=专家模式
    camera_control?: {
        type?: 'simple' | 'down_back' | 'forward_up' | 'right_turn_forward' | 'left_turn_forward'
        config?: {
            horizontal?: number // 水平运镜 [-10, 10]
            vertical?: number // 垂直运镜 [-10, 10]
            pan?: number // 水平摇镜 [-10, 10]
            tilt?: number // 垂直摇镜 [-10, 10]
            roll?: number // 旋转运镜 [-10, 10]
            zoom?: number // 变焦 [-10, 10]
        }
    }
    aspect_ratio?: '16:9' | '9:16' | '1:1'
    duration?: '5' | '10' // 5秒或10秒
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingImage2VideoRequest {
    model_name?: 'kling-v1' | 'kling-v1-5' | 'kling-v1-6' | 'kling-v2-master' | 'kling-v2-1' | 'kling-v2-1-master' | 'kling-v2-5-turbo' | 'kling-v2-6'
    image: string // 参考图像（Base64 或 URL），必填
    image_tail?: string // 尾帧图像（Base64 或 URL）
    prompt?: string // 正向提示词
    negative_prompt?: string // 负向提示词
    voice_list?: Array<{
        voice_id: string
    }> // 音色列表（最多2个）
    sound?: 'on' | 'off' // 是否生成声音（仅V2.6+支持）
    cfg_scale?: number // 自由度 0-1（V2.x不支持）
    mode?: 'std' | 'pro' // std=标准, pro=专家模式
    static_mask?: string // 静态笔刷涂抹区域
    dynamic_masks?: Array<{
        mask: string // 动态笔刷涂抹区域
        trajectories: Array<{
            x: number // 轨迹点横坐标
            y: number // 轨迹点纵坐标
        }>
    }> // 动态笔刷配置列表（最多6组）
    camera_control?: {
        type?: 'simple' | 'down_back' | 'forward_up' | 'right_turn_forward' | 'left_turn_forward'
        config?: {
            horizontal?: number // 水平运镜 [-10, 10]
            vertical?: number // 垂直运镜 [-10, 10]
            pan?: number // 水平摇镜 [-10, 10]
            tilt?: number // 垂直摇镜 [-10, 10]
            roll?: number // 旋转运镜 [-10, 10]
            zoom?: number // 变焦 [-10, 10]
        }
    }
    duration?: '5' | '10' // 5秒或10秒
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingMultiImage2VideoRequest {
    model_name?: 'kling-v1-6'
    image_list: Array<{
        image: string // Base64 或 URL，1-4张
    }>
    prompt: string // 正向提示词，必填
    negative_prompt?: string // 负向提示词
    mode?: 'std' | 'pro' // std=标准, pro=专家模式
    duration?: '5' | '10' // 5秒或10秒
    aspect_ratio?: '16:9' | '9:16' | '1:1'
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingVideoExtendRequest {
    video_id: string // 视频ID，必填
    prompt?: string // 正向提示词
    negative_prompt?: string // 负向提示词
    cfg_scale?: number // 提示词参考强度 [0, 1]
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingVideoEffectsRequest {
    effect_scene: string // 特效场景名称，必填（198种特效）
    input: {
        image?: string // 单人特效：单张图片
        images?: string[] // 双人特效：2张图片
        duration?: '5' | '10' // 视频时长
    }
    watermark_info?: {
        enabled: boolean
    }
    callback_url?: string
    external_task_id?: string
}

interface KlingAIMultiShotRequest {
    element_frontal_image: string // 主体正面参考图，必填
    callback_url?: string
    external_task_id?: string
}

interface KlingAIMultiShotResponse {
    code: number
    message: string
    request_id: string
    data: {
        task_id: string
        task_status: 'submitted' | 'processing' | 'succeed' | 'failed'
        task_status_msg?: string
        final_unit_deduction?: string
        created_at: number
        updated_at: number
        task_result?: {
            images: Array<{
                index: number
                url: string
            }>
        }
        task_info?: {
            external_task_id?: string
        }
    }
}

interface KlingImageRecognizeRequest {
    image: string // 待识别的图片（Base64 或 URL），必填
}

interface KlingImageRecognizeResponse {
    code: number
    message: string
    request_id: string
    data: {
        final_unit_deduction?: string
        task_result: {
            images: Array<{
                type: 'object_seg' | 'head_seg' | 'face_seg' | 'cloth_seg' // 识别类型
                is_contain: boolean // 是否识别到该类型主体
                url: string // 识别结果图片 URL
            }>
        }
    }
}

interface KlingCustomElementRequest {
    element_name: string // 主体名称，不超过20字符
    element_description: string // 主体描述，不超过100字符
    element_frontal_image: string // 主体正面参考图（Base64 或 URL）
    element_refer_list: Array<{
        image_url: string // 其他角度参考图，1-3张
    }>
    tag_list?: Array<{
        tag_id: string // 标签ID：o_101~o_108
    }>
}

interface KlingCustomElementTag {
    id: string
    name: string
    description: string
}

interface KlingCustomElementData {
    element_id: number
    element_name: string
    element_description: string
    element_frontal_image: string
    element_refer_list: Array<{
        image_url: string
    }>
    tag_list: KlingCustomElementTag[]
    owned_by: string // 'kling' 为官方主体库，其他为创作者ID
    final_unit_deduction?: string
}

interface KlingCustomElementResponse {
    code: number
    message: string
    request_id: string
    data: KlingCustomElementData
}

interface KlingCustomElementListResponse {
    code: number
    message: string
    request_id: string
    data: KlingCustomElementData[]
}

interface KlingDeleteElementRequest {
    element_id: string // 要删除的主体ID
}

interface KlingDeleteElementResponse {
    code: number
    message: string
    request_id: string
    data: {
        task_id: string
        task_status: 'submitted' | 'processing' | 'succeed' | 'failed'
    }
}

interface KlingVideoTaskQueryResponse {
    code: number
    message: string
    request_id: string
    data: {
        task_id: string
        task_status: 'submitted' | 'processing' | 'succeed' | 'failed'
        task_status_msg?: string
        final_unit_deduction?: string
        watermark_info?: {
            enabled: boolean
        }
        created_at: number
        updated_at: number
        task_result?: {
            videos: Array<{
                id: string
                url: string
                watermark_url?: string
                duration: string
            }>
        }
        task_info?: {
            external_task_id?: string
        }
    }
}

interface KlingImageGenerationResponse {
    code: number
    message: string
    request_id: string
    data: {
        task_id: string
        task_status: 'submitted' | 'processing' | 'succeed' | 'failed'
        task_info?: {
            external_task_id?: string
        }
        created_at: number
        updated_at: number
    }
}

interface KlingTaskQueryResponse {
    code: number
    message: string
    request_id: string
    data: {
        task_id: string
        task_status: 'submitted' | 'processing' | 'succeed' | 'failed'
        task_status_msg?: string
        final_unit_deduction?: string
        watermark_info?: {
            enabled: boolean
        }
        created_at: number
        updated_at: number
        task_result?: {
            images: Array<{
                index: number
                url: string
                watermark_url?: string
            }>
        }
        task_info?: {
            external_task_id?: string
        }
    }
}

export class KlingImageAPI {
    private accessKey: string
    private secretKey: string
    private baseUrl: string

    constructor(accessKey: string, secretKey: string, baseUrl: string = 'https://api-beijing.klingai.com') {
        this.accessKey = accessKey
        this.secretKey = secretKey
        this.baseUrl = baseUrl
    }

    /**
     * 生成 JWT Token
     * 遵循 JWT（Json Web Token, RFC 7519）标准
     */
    private generateJWTToken(): string {
        // JWT Header
        const header = {
            alg: 'HS256',
            typ: 'JWT'
        }

        // JWT Payload
        const now = Math.floor(Date.now() / 1000)
        const payload = {
            iss: this.accessKey,           // 签发者：Access Key
            exp: now + 1800,                // 过期时间：当前时间 + 30分钟
            nbf: now - 5                    // 生效时间：当前时间 - 5秒
        }

        // Base64 URL 编码
        const base64UrlEncode = (obj: any): string => {
            const json = JSON.stringify(obj)
            const base64 = Buffer.from(json).toString('base64')
            return base64
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=/g, '')
        }

        // 生成签名
        const encodedHeader = base64UrlEncode(header)
        const encodedPayload = base64UrlEncode(payload)
        const signatureInput = `${encodedHeader}.${encodedPayload}`

        // 使用 HMAC SHA256 生成签名
        const crypto = require('crypto')
        const signature = crypto
            .createHmac('sha256', this.secretKey)
            .update(signatureInput)
            .digest('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '')

        // 组装 JWT Token
        return `${encodedHeader}.${encodedPayload}.${signature}`
    }

    /**
     * 生成请求头
     * 可灵 API 使用 JWT Token 认证
     */
    private getHeaders(): Record<string, string> {
        const jwtToken = this.generateJWTToken()
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${jwtToken}`
        }
    }

    /**
     * 创建图片生成任务（标准模型）
     */
    async createImageGeneration(params: KlingImageGenerationRequest): Promise<KlingImageGenerationResponse> {
        console.log('[Kling API] Creating image generation task...')
        console.log('[Kling API] Access Key:', this.accessKey.substring(0, 8) + '...')
        
        const response = await fetch(`${this.baseUrl}/v1/images/generations`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            console.error('[Kling API] Error response:', errorText)
            throw new Error(`Kling API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        const result = await response.json()
        console.log('[Kling API] Task created:', result.data?.task_id)
        return result
    }

    /**
     * 创建 Omni-Image 生成任务
     */
    async createOmniImageGeneration(params: KlingOmniImageRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/images/omni-image`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Omni API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建多图参考生图任务
     */
    async createMultiImage2Image(params: KlingMultiImage2ImageRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/images/multi-image2image`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Multi-Image2Image API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建 Omni-Video 视频生成任务
     */
    async createOmniVideo(params: KlingOmniVideoRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/omni-video`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Omni-Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建文生视频任务
     */
    async createText2Video(params: KlingText2VideoRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/text2video`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Text2Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建图生视频任务
     */
    async createImage2Video(params: KlingImage2VideoRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/image2video`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Image2Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建多图参考生视频任务
     */
    async createMultiImage2Video(params: KlingMultiImage2VideoRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/multi-image2video`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Multi-Image2Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建视频延长任务
     */
    async createVideoExtend(params: KlingVideoExtendRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/video-extend`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Video Extend API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建视频特效任务
     */
    async createVideoEffects(params: KlingVideoEffectsRequest): Promise<KlingImageGenerationResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/effects`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Video Effects API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建智能补全主体图任务
     */
    async createAIMultiShot(params: KlingAIMultiShotRequest): Promise<KlingAIMultiShotResponse> {
        const response = await fetch(`${this.baseUrl}/v1/general/ai-multi-shot`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling AI Multi-Shot API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询智能补全主体图任务状态
     */
    async getAIMultiShotStatus(taskId: string): Promise<KlingAIMultiShotResponse> {
        const response = await fetch(`${this.baseUrl}/v1/general/ai-multi-shot/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling AI Multi-Shot status query error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 智能补全主体图（完整流程：创建任务 + 等待完成）
     */
    async generateAIMultiShot(params: KlingAIMultiShotRequest): Promise<Array<{ index: number; url: string }>> {
        // 1. 创建任务
        const createResult = await this.createAIMultiShot(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create AI Multi-Shot task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling AI Multi-Shot] Task created: ${taskId}`)
        
        // 2. 等待任务完成
        let attempts = 0
        const maxAttempts = 60 // 最多等待5分钟
        const pollInterval = 5000 // 每5秒查询一次
        
        while (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, pollInterval))
            attempts++
            
            const queryResult = await this.getAIMultiShotStatus(taskId)
            
            if (queryResult.code !== 0) {
                throw new Error(`Failed to query AI Multi-Shot task: ${queryResult.message}`)
            }
            
            const status = queryResult.data.task_status
            
            if (status === 'succeed') {
                console.log(`[Kling AI Multi-Shot] Task completed after ${attempts} attempts`)
                
                if (queryResult.data.task_result?.images) {
                    return queryResult.data.task_result.images.map(img => ({
                        index: img.index,
                        url: img.url
                    }))
                }
                
                throw new Error('No images in task result')
            } else if (status === 'failed') {
                const errorMsg = queryResult.data.task_status_msg || 'Unknown error'
                throw new Error(`AI Multi-Shot task failed: ${errorMsg}`)
            }
            
            // 继续等待（submitted 或 processing 状态）
            console.log(`[Kling AI Multi-Shot] Attempt ${attempts}/${maxAttempts}, status: ${status}`)
        }
        
        throw new Error(`AI Multi-Shot task timeout after ${maxAttempts * pollInterval / 1000} seconds`)
    }

    /**
     * 图像识别（同步返回结果，无需轮询）
     */
    async recognizeImage(params: KlingImageRecognizeRequest): Promise<KlingImageRecognizeResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/image-recognize`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Image Recognize API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 创建自定义主体
     */
    async createCustomElement(params: KlingCustomElementRequest): Promise<KlingCustomElementResponse> {
        const response = await fetch(`${this.baseUrl}/v1/general/custom-elements`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Create Custom Element API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询自定义主体列表
     */
    async getCustomElements(pageNum: number = 1, pageSize: number = 30): Promise<KlingCustomElementListResponse> {
        const response = await fetch(`${this.baseUrl}/v1/general/custom-elements?pageNum=${pageNum}&pageSize=${pageSize}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Get Custom Elements API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询官方主体列表
     */
    async getPresetElements(pageNum: number = 1, pageSize: number = 30): Promise<KlingCustomElementListResponse> {
        const response = await fetch(`${this.baseUrl}/v1/general/presets-elements?pageNum=${pageNum}&pageSize=${pageSize}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Get Preset Elements API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 删除自定义主体
     */
    async deleteCustomElement(params: KlingDeleteElementRequest): Promise<KlingDeleteElementResponse> {
        const response = await fetch(`${this.baseUrl}/v1/general/delete-elements`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(params)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Delete Custom Element API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询任务状态（标准模型）
     */
    async queryTask(taskId: string): Promise<KlingTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/images/generations/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询 Omni-Image 任务状态
     */
    async queryOmniTask(taskId: string): Promise<KlingTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/images/omni-image/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Omni API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询多图参考生图任务状态
     */
    async queryMultiImage2ImageTask(taskId: string): Promise<KlingTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/images/multi-image2image/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Multi-Image2Image API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询 Omni-Video 任务状态
     */
    async queryOmniVideoTask(taskId: string): Promise<KlingVideoTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/omni-video/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Omni-Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询文生视频任务状态
     */
    async queryText2VideoTask(taskId: string): Promise<KlingVideoTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/text2video/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Text2Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询图生视频任务状态
     */
    async queryImage2VideoTask(taskId: string): Promise<KlingVideoTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/image2video/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Image2Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询多图参考生视频任务状态
     */
    async queryMultiImage2VideoTask(taskId: string): Promise<KlingVideoTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/multi-image2video/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Multi-Image2Video API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询视频延长任务状态
     */
    async queryVideoExtendTask(taskId: string): Promise<KlingVideoTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/video-extend/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Video Extend API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 查询视频特效任务状态
     */
    async queryVideoEffectsTask(taskId: string): Promise<KlingVideoTaskQueryResponse> {
        const response = await fetch(`${this.baseUrl}/v1/videos/effects/${taskId}`, {
            method: 'GET',
            headers: this.getHeaders()
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Kling Video Effects API error: ${response.status} ${response.statusText} - ${errorText}`)
        }

        return await response.json()
    }

    /**
     * 轮询等待任务完成
     */
    async waitForCompletion(
        taskId: string, 
        maxAttempts: number = 60, 
        interval: number = 2000,
        taskType: 'standard' | 'omni' | 'multi-image2image' | 'omni-video' | 'text2video' | 'image2video' | 'multi-image2video' | 'video-extend' | 'video-effects' = 'standard'
    ): Promise<KlingTaskQueryResponse | KlingVideoTaskQueryResponse> {
        for (let i = 0; i < maxAttempts; i++) {
            let result: KlingTaskQueryResponse | KlingVideoTaskQueryResponse
            
            if (taskType === 'omni') {
                result = await this.queryOmniTask(taskId)
            } else if (taskType === 'multi-image2image') {
                result = await this.queryMultiImage2ImageTask(taskId)
            } else if (taskType === 'omni-video') {
                result = await this.queryOmniVideoTask(taskId)
            } else if (taskType === 'text2video') {
                result = await this.queryText2VideoTask(taskId)
            } else if (taskType === 'image2video') {
                result = await this.queryImage2VideoTask(taskId)
            } else if (taskType === 'multi-image2video') {
                result = await this.queryMultiImage2VideoTask(taskId)
            } else if (taskType === 'video-extend') {
                result = await this.queryVideoExtendTask(taskId)
            } else if (taskType === 'video-effects') {
                result = await this.queryVideoEffectsTask(taskId)
            } else {
                result = await this.queryTask(taskId)
            }
            
            if (result.data.task_status === 'succeed') {
                return result
            }
            
            if (result.data.task_status === 'failed') {
                throw new Error(`Task failed: ${result.data.task_status_msg || 'Unknown error'}`)
            }
            
            // 等待后继续轮询
            await new Promise(resolve => setTimeout(resolve, interval))
        }
        
        throw new Error('Task timeout: exceeded maximum polling attempts')
    }

    /**
     * 生成图片（完整流程：创建任务 + 等待完成）
     */
    async generateImage(params: KlingImageGenerationRequest): Promise<string[]> {
        // 1. 创建任务
        const createResult = await this.createImageGeneration(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling] Task created: ${taskId}`)
        
        // 2. 等待任务完成
        const queryResult = await this.waitForCompletion(taskId, 60, 2000, 'standard')
        
        // 3. 返回图片 URLs
        if (queryResult.data.task_result?.images) {
            return queryResult.data.task_result.images.map(img => img.url)
        }
        
        throw new Error('No images in task result')
    }

    /**
     * 生成 Omni-Image（完整流程：创建任务 + 等待完成）
     */
    async generateOmniImage(params: KlingOmniImageRequest): Promise<string[]> {
        // 1. 创建任务
        const createResult = await this.createOmniImageGeneration(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Omni task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Omni] Task created: ${taskId}`)
        
        // 2. 等待任务完成
        const queryResult = await this.waitForCompletion(taskId, 60, 2000, 'omni')
        
        // 3. 返回图片 URLs
        if (queryResult.data.task_result?.images) {
            return queryResult.data.task_result.images.map(img => img.url)
        }
        
        throw new Error('No images in task result')
    }

    /**
     * 多图参考生图（完整流程：创建任务 + 等待完成）
     */
    async generateMultiImage2Image(params: KlingMultiImage2ImageRequest): Promise<string[]> {
        // 1. 创建任务
        const createResult = await this.createMultiImage2Image(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Multi-Image2Image task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Multi-Image2Image] Task created: ${taskId}`)
        
        // 2. 等待任务完成
        const queryResult = await this.waitForCompletion(taskId, 60, 2000, 'multi-image2image') as KlingTaskQueryResponse
        
        // 3. 返回图片 URLs
        if (queryResult.data.task_result?.images) {
            return queryResult.data.task_result.images.map(img => img.url)
        }
        
        throw new Error('No images in task result')
    }

    /**
     * Omni-Video 视频生成（完整流程：创建任务 + 等待完成）
     */
    async generateOmniVideo(params: KlingOmniVideoRequest): Promise<{ url: string; duration: string }[]> {
        // 1. 创建任务
        const createResult = await this.createOmniVideo(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Omni-Video task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Omni-Video] Task created: ${taskId}`)
        
        // 2. 等待任务完成（视频生成时间较长，增加轮询次数和间隔）
        const queryResult = await this.waitForCompletion(taskId, 120, 3000, 'omni-video') as KlingVideoTaskQueryResponse
        
        // 3. 返回视频 URLs 和时长
        if (queryResult.data.task_result?.videos) {
            return queryResult.data.task_result.videos.map(video => ({
                url: video.url,
                duration: video.duration
            }))
        }
        
        throw new Error('No videos in task result')
    }

    /**
     * 文生视频（完整流程：创建任务 + 等待完成）
     */
    async generateText2Video(params: KlingText2VideoRequest): Promise<{ url: string; duration: string }[]> {
        // 1. 创建任务
        const createResult = await this.createText2Video(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Text2Video task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Text2Video] Task created: ${taskId}`)
        
        // 2. 等待任务完成（视频生成时间较长，增加轮询次数和间隔）
        const queryResult = await this.waitForCompletion(taskId, 120, 3000, 'text2video') as KlingVideoTaskQueryResponse
        
        // 3. 返回视频 URLs 和时长
        if (queryResult.data.task_result?.videos) {
            return queryResult.data.task_result.videos.map(video => ({
                url: video.url,
                duration: video.duration
            }))
        }
        
        throw new Error('No videos in task result')
    }

    /**
     * 图生视频（完整流程：创建任务 + 等待完成）
     */
    async generateImage2Video(params: KlingImage2VideoRequest): Promise<{ url: string; duration: string }[]> {
        // 1. 创建任务
        const createResult = await this.createImage2Video(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Image2Video task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Image2Video] Task created: ${taskId}`)
        
        // 2. 等待任务完成（视频生成时间较长，增加轮询次数和间隔）
        const queryResult = await this.waitForCompletion(taskId, 120, 3000, 'image2video') as KlingVideoTaskQueryResponse
        
        // 3. 返回视频 URLs 和时长
        if (queryResult.data.task_result?.videos) {
            return queryResult.data.task_result.videos.map(video => ({
                url: video.url,
                duration: video.duration
            }))
        }
        
        throw new Error('No videos in task result')
    }

    /**
     * 多图参考生视频（完整流程：创建任务 + 等待完成）
     */
    async generateMultiImage2Video(params: KlingMultiImage2VideoRequest): Promise<{ url: string; duration: string }[]> {
        // 1. 创建任务
        const createResult = await this.createMultiImage2Video(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Multi-Image2Video task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Multi-Image2Video] Task created: ${taskId}`)
        
        // 2. 等待任务完成（视频生成时间较长，增加轮询次数和间隔）
        const queryResult = await this.waitForCompletion(taskId, 120, 3000, 'multi-image2video') as KlingVideoTaskQueryResponse
        
        // 3. 返回视频 URLs 和时长
        if (queryResult.data.task_result?.videos) {
            return queryResult.data.task_result.videos.map(video => ({
                url: video.url,
                duration: video.duration
            }))
        }
        
        throw new Error('No videos in task result')
    }

    /**
     * 视频延长（完整流程：创建任务 + 等待完成）
     */
    async extendVideo(params: KlingVideoExtendRequest): Promise<{ url: string; duration: string }[]> {
        // 1. 创建任务
        const createResult = await this.createVideoExtend(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Video Extend task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Video Extend] Task created: ${taskId}`)
        
        // 2. 等待任务完成（视频延长时间较长，增加轮询次数和间隔）
        const queryResult = await this.waitForCompletion(taskId, 120, 3000, 'video-extend') as KlingVideoTaskQueryResponse
        
        // 3. 返回视频 URLs 和时长
        if (queryResult.data.task_result?.videos) {
            return queryResult.data.task_result.videos.map(video => ({
                url: video.url,
                duration: video.duration
            }))
        }
        
        throw new Error('No videos in task result')
    }

    /**
     * 视频特效（完整流程：创建任务 + 等待完成）
     */
    async applyVideoEffects(params: KlingVideoEffectsRequest): Promise<{ url: string; duration: string }[]> {
        // 1. 创建任务
        const createResult = await this.createVideoEffects(params)
        
        if (createResult.code !== 0) {
            throw new Error(`Failed to create Video Effects task: ${createResult.message}`)
        }
        
        const taskId = createResult.data.task_id
        console.log(`[Kling Video Effects] Task created: ${taskId}`)
        
        // 2. 等待任务完成（视频特效时间较长，增加轮询次数和间隔）
        const queryResult = await this.waitForCompletion(taskId, 120, 3000, 'video-effects') as KlingVideoTaskQueryResponse
        
        // 3. 返回视频 URLs 和时长
        if (queryResult.data.task_result?.videos) {
            return queryResult.data.task_result.videos.map(video => ({
                url: video.url,
                duration: video.duration
            }))
        }
        
        throw new Error('No videos in task result')
    }
}

/**
 * 辅助函数：将图片 URL 转换为 Base64
 */
export async function imageUrlToBase64(url: string): Promise<string> {
    const response = await fetch(url)
    const buffer = await response.arrayBuffer()
    const base64 = Buffer.from(buffer).toString('base64')
    return base64
}

/**
 * 辅助函数：从 Base64 字符串中移除前缀
 */
export function cleanBase64(base64: string): string {
    // 移除 data:image/xxx;base64, 前缀
    return base64.replace(/^data:image\/[a-z]+;base64,/, '')
}

