import { ModelProvider, GenerationOptions, GenerationResult } from './types'
import fs from 'fs'
import path from 'path'
import { ossStorage } from '../storage/oss'

export class AlibabaProvider implements ModelProvider {
    name = 'Alibaba Cloud'
    private accessKeyId: string
    private accessKeySecret: string

    constructor(accessKeyId?: string, accessKeySecret?: string) {
        this.accessKeyId = accessKeyId || process.env.ALIBABA_CLOUD_ACCESS_KEY_ID || ''
        this.accessKeySecret = accessKeySecret || process.env.ALIBABA_CLOUD_ACCESS_KEY_SECRET || ''
    }

    async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
        const startTime = Date.now()

        if (!this.accessKeyId) {
            throw new Error('Alibaba Cloud API Key not configured')
        }

        const modelName = (options as any).model || '';
        const isQwenEdit = modelName.includes('qwen-image-edit');
        const isQwenMax = options.style === 'qwen-image-max' || modelName.includes('qwen-image-max') || modelName === 'alibaba-qwen-max';

        try {
            if (isQwenEdit) {
                // If it's an edit model, we MUST have reference images
                if (options.referenceImages && options.referenceImages.length > 0) {
                    const imageUrl = await this.editImage(options.referenceImages, prompt);
                    return {
                        imageUrl,
                        model: modelName || (process.env.ALIBABA_MODEL_EDIT_QWEN || 'qwen-image-edit-max'),
                        provider: 'Alibaba Cloud',
                        generationTime: Date.now() - startTime,
                        revisedPrompt: prompt
                    }
                } else {
                    console.warn('[AlibabaProvider] Qwen Image Edit requested but no reference images provided. Falling back to Qwen Image Max.');
                    // Fallthrough to standard generation
                }
            }

            if (isQwenMax) {
                return await this.generateQwenMax(prompt, options, startTime)
            }
            return await this.generateWanx(prompt, options, startTime)
        } catch (error: any) {
            console.error('[AlibabaProvider] Error:', error)
            throw new Error(`Alibaba Cloud generation failed: ${error.message}`)
        }
    }

    private async generateQwenMax(prompt: string, options: GenerationOptions, startTime: number): Promise<GenerationResult> {
        const { width = 1664, height = 928, negativePrompt } = options

        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/api/v1/services/aigc/multimodal-generation/generation`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: (options as any).model || process.env.ALIBABA_MODEL_IMAGE_QWEN || 'qwen-image-max',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: [
                                {
                                    text: prompt
                                }
                            ]
                        }
                    ]
                },
                parameters: {
                    negative_prompt: negativePrompt || '低分辨率，低画质，肢体畸形，手指畸形，画面过饱和，蜡像感，人脸无细节，过度光滑，画面具有AI感。构图混乱。文字模糊，扭曲。',
                    prompt_extend: true,
                    watermark: false,
                    size: `${width}*${height}`
                }
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Alibaba Qwen Image Max API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        console.log('[AlibabaProvider] Qwen Image Max response:', JSON.stringify(result, null, 2))

        // Correct path for multimodal-generation (qwen-image-max)
        const imageUrl = result.output?.choices?.[0]?.message?.content?.[0]?.image ||
            result.output?.choices?.[0]?.message?.content?.[0]?.image_url ||
            result.output?.results?.[0]?.url

        if (!imageUrl) {
            throw new Error('No image URL in Qwen Image Max response')
        }

        return {
            imageUrl,
            model: (options as any).model || process.env.ALIBABA_MODEL_IMAGE_QWEN || 'qwen-image-max',
            provider: 'Alibaba Cloud',
            generationTime: Date.now() - startTime,
            revisedPrompt: result.output?.results?.[0]?.revised_prompt || prompt
        }
    }

    private async generateWanx(prompt: string, options: GenerationOptions, startTime: number): Promise<GenerationResult> {
        const { width = 1024, height = 1024 } = options

        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/api/v1/services/aigc/text2image/image-synthesis`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_IMAGE_WANX || 'wanx-v2',  // 最新版本
                input: {
                    prompt: prompt
                },
                parameters: {
                    size: `${width}*${height}`,
                    n: 1,
                    seed: options.seed || Math.floor(Math.random() * 100000),
                    style: '<auto>'
                }
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Alibaba Wanx API error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()

        if (result.output?.task_id) {
            const imageUrl = await this.pollTaskResult(result.output.task_id)
            return {
                imageUrl,
                model: process.env.ALIBABA_MODEL_IMAGE_WANX || 'wanx-v2',
                provider: 'Alibaba Cloud',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }
        }

        if (result.output?.results?.[0]?.url) {
            return {
                imageUrl: result.output.results[0].url,
                model: process.env.ALIBABA_MODEL_IMAGE_WANX || 'wanx-v2',
                provider: 'Alibaba Cloud',
                generationTime: Date.now() - startTime,
                revisedPrompt: prompt
            }
        }

        throw new Error('No image URL in Wanx response')
    }

    private async pollTaskResult(taskId: string, maxAttempts = 30): Promise<string> {
        for (let i = 0; i < maxAttempts; i++) {
            await new Promise(resolve => setTimeout(resolve, 2000)) // 等待2秒

            const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
            const response = await fetch(`${baseUrl}/api/v1/tasks/${taskId}`, {
                headers: {
                    'Authorization': `Bearer ${this.accessKeyId}`
                }
            })

            if (!response.ok) {
                throw new Error('Failed to poll task status')
            }

            const result = await response.json()

            if (result.output?.task_status === 'SUCCEEDED') {
                // Pattern 1: Wanx/Segmentation results[0].url
                if (result.output?.results?.[0]?.url) {
                    return result.output.results[0].url
                }
                // Pattern 3: Documentation pattern for image-instance-segmentation
                if (result.output?.output_image_url) {
                    return result.output.output_image_url
                }
                // Pattern 2: Qwen Image Edit choices[0].message.content[0].image
                const qwenImage = result.output?.choices?.[0]?.message?.content?.[0]?.image
                if (qwenImage) {
                    return qwenImage
                }

                console.log('[AlibabaProvider] Success but no URL found in standard paths. Data:', JSON.stringify(result.output))
            }

            if (result.output?.task_status === 'FAILED') {
                throw new Error(`Task failed: ${result.output?.message || 'Unknown error'}`)
            }

            // 继续轮询
        }

        throw new Error('Task timeout - exceeded maximum polling attempts')
    }

    private async ensurePublicUrl(url: string): Promise<string> {
        // If it's already an Aliyun OSS URL, it's fine
        if (url.includes('aliyuncs.com')) return url;

        // If it's a data URL (base64)
        if (url.startsWith('data:')) {
            try {
                const [header, base64Part] = url.split(',');
                const mimeType = header.split(':')[1].split(';')[0];
                const extension = mimeType.split('/')[1] || 'png';
                const buffer = Buffer.from(base64Part, 'base64');
                const filename = `uploads/base64_${Date.now()}_${Math.floor(Math.random() * 1000)}.${extension}`;
                const ossUrl = await ossStorage.upload(filename, buffer, mimeType);
                console.log(`[AlibabaProvider] Successfully uploaded base64 to OSS: ${ossUrl}`);
                return ossUrl;
            } catch (err) {
                console.error('[AlibabaProvider] base64 OSS upload failed:', err);
            }
        }

        // If it's a local upload
        if (url.startsWith('/uploads/')) {
            try {
                const filePath = path.join(process.cwd(), 'public', url);
                console.log(`[AlibabaProvider] Uploading local image to OSS: ${filePath}`);
                if (fs.existsSync(filePath)) {
                    const fileBuffer = fs.readFileSync(filePath);
                    const ext = path.extname(filePath).toLowerCase();
                    const mimeType = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');
                    const filename = `uploads/${path.basename(filePath)}`;
                    const ossUrl = await ossStorage.upload(filename, fileBuffer, mimeType);
                    console.log(`[AlibabaProvider] Successfully uploaded to OSS: ${ossUrl}`);
                    return ossUrl;
                }
            } catch (err) {
                console.error('[AlibabaProvider] Local OSS upload failed:', err);
            }
        }

        // If it's an external URL, prefer direct use to avoid proxy failures in some environments.
        if (url.startsWith('http')) {
            const forceProxy = process.env.ALIBABA_FORCE_OSS_PROXY === '1';
            if (!forceProxy) {
                return url;
            }
            try {
                console.log(`[AlibabaProvider] Proxying external image through OSS: ${url}`);
                const response = await fetch(url);
                if (!response.ok) throw new Error(`Failed to fetch image: ${response.statusText}`);

                const arrayBuffer = await response.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                const contentType = response.headers.get('content-type') || 'image/jpeg';

                // Generate a unique filename for the proxy
                const ext = contentType.split('/')[1] || 'jpg';
                const filename = `proxy/ext_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;

                const ossUrl = await ossStorage.upload(filename, buffer, contentType);
                console.log(`[AlibabaProvider] Successfully proxied through OSS: ${ossUrl}`);
                return ossUrl;
            } catch (err) {
                console.error('[AlibabaProvider] External proxy upload failed:', err);
            }
        }

        return url;
    }

    async segmentObject(imageUrl: string, retries = 2): Promise<string> {
        const finalImageUrl = await this.ensurePublicUrl(imageUrl);

        const fetchWithRetry = async (attempt: number): Promise<Response> => {
            try {
                console.log(`[AlibabaProvider] Calling DashScope Segmentation (Attempt ${attempt + 1})...`);
                // Use the documentation-provided endpoint for image-instance-segmentation
                const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
                const res = await fetch(`${baseUrl}/api/v1/services/aigc/image2image/image-synthesis`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.accessKeyId}`,
                        'Content-Type': 'application/json',
                        'X-DashScope-Async': 'enable'
                    },
                    body: JSON.stringify({
                        model: process.env.ALIBABA_MODEL_SEGMENTATION || 'image-instance-segmentation',
                        input: {
                            image_url: finalImageUrl
                        }
                    }),
                    // @ts-ignore
                    signal: AbortSignal.timeout(20000)
                });
                return res;
            } catch (err: any) {
                if (attempt < retries) {
                    console.warn(`[AlibabaProvider] API call failed, retrying... (${err.message})`);
                    return fetchWithRetry(attempt + 1);
                }
                throw err;
            }
        };

        const response = await fetchWithRetry(0);

        if (!response.ok) {
            const error = await response.json();
            console.error('[AlibabaProvider] DashScope Segmentation Error:', JSON.stringify(error));
            throw new Error(`Alibaba Segmentation API error: ${JSON.stringify(error)}`);
        }

        const result = await response.json();
        if (result.output?.task_id) {
            console.log(`[AlibabaProvider] Segmentation Task created: ${result.output.task_id}`);
            return await this.pollTaskResult(result.output.task_id);
        }

        throw new Error('No task ID in segmentation response');
    }

    // Remove background using qwen-image-edit-max (more flexible than segmentation)
    async removeBackground(imageUrl: string): Promise<string> {
        console.log('[AlibabaProvider] Removing background using qwen-image-edit-max');

        try {
            // Use qwen-image-edit-max with natural language prompt
            const result = await this.editImage(
                [imageUrl],
                '移除背景，只保留主体，背景设为透明或纯白色'
            );
            return result;
        } catch (error: any) {
            console.warn('[AlibabaProvider] qwen-image-edit-max failed, falling back to segmentation:', error.message);
            // Fallback to traditional segmentation API
            return this.segmentObject(imageUrl);
        }
    }

    // Remove watermark using wanx2.1-imageedit 'remove_watermark' function
    async removeWatermark(imageUrl: string): Promise<string> {
        console.log('[AlibabaProvider] Removing watermark using wanx2.1 remove_watermark');

        return this.imageEditWanx({
            function: 'remove_watermark',
            prompt: '', // remove_watermark doesn't need prompt
            baseImageUrl: imageUrl
        });
    }

    // Segment common image using Alibaba Vision Intelligence Platform API
    async segmentCommonImage(imageUrl: string, returnForm: 'crop' | 'mask' | 'whiteBK' | 'default' = 'crop'): Promise<string> {
        console.log(`[AlibabaProvider] Segmenting image using SegmentCommonImage API (returnForm: ${returnForm})`);

        const finalImageUrl = await this.ensurePublicUrl(imageUrl);

        // Use Alibaba Vision Intelligence Platform endpoint
        const baseUrl = 'https://imageseg.cn-shanghai.aliyuncs.com';
        const params = new URLSearchParams({
            Action: 'SegmentCommonImage',
            ImageURL: finalImageUrl,
            ...(returnForm !== 'default' && { ReturnForm: returnForm })
        });

        const response = await fetch(`${baseUrl}/?${params.toString()}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('[AlibabaProvider] SegmentCommonImage Error:', JSON.stringify(error));
            throw new Error(`SegmentCommonImage API error: ${JSON.stringify(error)}`);
        }

        const result = await response.json();
        console.log('[AlibabaProvider] SegmentCommonImage response:', JSON.stringify(result, null, 2));

        const resultImageUrl = result.Data?.ImageURL;
        if (!resultImageUrl) {
            throw new Error('No ImageURL in SegmentCommonImage response');
        }

        console.log(`[AlibabaProvider] ✅ Segmentation successful, result URL: ${resultImageUrl}`);
        return resultImageUrl;
    }

    private async segmentObjectLegacy(imageUrl: string): Promise<string> {
        console.log('[AlibabaProvider] Calling Legacy Segmentation API...')
        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/api/v1/services/aigc/segmentation/image-segmentation`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_SEGMENTATION || 'image-instance-segmentation',
                input: {
                    image_url: imageUrl
                }
            })
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(`Alibaba Segmentation API legacy error: ${JSON.stringify(error)}`)
        }

        const result = await response.json()
        if (result.output?.task_id) {
            return await this.pollTaskResult(result.output.task_id)
        }

        throw new Error('No task ID in legacy segmentation response')
    }
    async editImage(imageUrls: string[], prompt: string, options: { size?: string, n?: number } = {}) {
        console.log('========================================')
        console.log('[阿里云 editImage] 开始图片编辑')
        console.log('[阿里云 editImage] 图片数量:', imageUrls.length)
        console.log('[阿里云 editImage] 编辑指令:', prompt)

        const finalImages = await Promise.all(imageUrls.map(url => this.ensurePublicUrl(url)));
        console.log('[阿里云 editImage] ✅ 图片URL处理完成，准备调用API')

        // Build content array: images first, then text prompt
        const content = [
            ...finalImages.map(img => ({ image: img })),
            { text: prompt }
        ]

        console.log(`[阿里云 editImage] 📦 请求内容: ${finalImages.length} 张图片 + 文本指令`)

        // Use sync mode (no X-DashScope-Async header) for faster response
        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const apiUrl = `${baseUrl}/api/v1/services/aigc/multimodal-generation/generation`

        console.log('[阿里云 editImage] 🌐 API地址:', apiUrl)
        console.log('[阿里云 editImage] 🤖 使用模型:', process.env.ALIBABA_MODEL_EDIT_QWEN || 'qwen-image-edit-max')
        console.log('[阿里云 editImage] 🚀 发送请求...')

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.accessKeyId}`
                // Note: NOT using X-DashScope-Async header - sync mode
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_EDIT_QWEN || 'qwen-image-edit-max',  // 最新版本
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: content
                        }
                    ]
                },
                parameters: {
                    n: options.n || 1,
                    negative_prompt: '模糊, 低质量, 变形, 水印, 多余的手指',
                    prompt_extend: true,
                    watermark: false,
                    size: options.size || '1024*1024'
                }
            })
        })

        const data = await response.json()

        console.log('[阿里云 editImage] 📥 收到响应')
        console.log('[阿里云 editImage] HTTP状态:', response.status, response.ok ? '✅' : '❌')
        console.log('[阿里云 editImage] 响应数据:', JSON.stringify(data, null, 2))

        if (!response.ok) {
            console.error('[阿里云 editImage] ❌❌❌ API错误')
            console.error('[阿里云 editImage] 错误详情:', JSON.stringify(data, null, 2))
            throw new Error(data.message || 'Failed to edit image')
        }

        // Parse response according to official documentation:
        // output.choices[0].message.content[0].image
        const outputUrl = data.output?.choices?.[0]?.message?.content?.[0]?.image;

        if (outputUrl) {
            console.log('[阿里云 editImage] ✅✅✅ 编辑成功！')
            console.log('[阿里云 editImage] 🖼️  结果图片URL:', outputUrl)
            console.log('========================================')
            return outputUrl;
        }

        // Fallback: if async mode was triggered, poll for result
        if (data.output?.task_id) {
            console.log(`[阿里云 editImage] ⏳ 异步模式，任务ID: ${data.output.task_id}`)
            console.log('[阿里云 editImage] 开始轮询结果...')
            const result = await this.pollTaskResult(data.output.task_id)
            console.log('[阿里云 editImage] ✅ 轮询完成，获得结果')
            console.log('========================================')
            return result
        }

        console.error('[阿里云 editImage] ❌ 响应中没有图片URL')
        console.log('========================================')
        throw new Error('No image in response from qwen-image-edit-max')
    }

    async generateBackground(imageUrl: string, refPrompt?: string, refImageUrl?: string): Promise<string> {
        const baseImageUrl = await this.ensurePublicUrl(imageUrl);
        const finalRefImageUrl = refImageUrl ? await this.ensurePublicUrl(refImageUrl) : undefined;

        console.log(`[AlibabaProvider] Generating background for: ${baseImageUrl}`);

        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/api/v1/services/aigc/background-generation/generation/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_BACKGROUND || 'wanx-background-generation-v2',
                input: {
                    base_image_url: baseImageUrl,
                    ref_image_url: finalRefImageUrl,
                    ref_prompt: refPrompt
                },
                parameters: {
                    n: 1,
                    model_version: 'v3'
                }
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(`Alibaba Background Generation API error: ${JSON.stringify(error)}`);
        }

        const result = await response.json();
        if (result.output?.task_id) {
            return await this.pollTaskResult(result.output.task_id);
        }

        throw new Error('No task ID in background generation response');
    }

    // Pure erase using image-erase-completion API (pixel-level mask-based erasure)
    async imageEraseCompletion(imageUrl: string, maskUrl: string, foregroundUrl?: string): Promise<string> {
        const finalImageUrl = await this.ensurePublicUrl(imageUrl);
        const finalMaskUrl = await this.ensurePublicUrl(maskUrl);
        const finalForegroundUrl = foregroundUrl ? await this.ensurePublicUrl(foregroundUrl) : undefined;

        console.log(`[AlibabaProvider] Using image-erase-completion API`);
        console.log(`[AlibabaProvider] Image: ${finalImageUrl}`);
        console.log(`[AlibabaProvider] Mask: ${finalMaskUrl}`);

        const input: any = {
            image_url: finalImageUrl,
            mask_url: finalMaskUrl
        };

        // Optional: foreground_url for areas to preserve
        if (finalForegroundUrl) {
            input.foreground_url = finalForegroundUrl;
        }

        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/api/v1/services/aigc/image2image/image-synthesis`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_ERASE || 'image-erase-completion',
                input: input,
                parameters: {
                    dilate_flag: true  // Expand mask edges for cleaner erasure
                }
            })
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('[AlibabaProvider] Image Erase Completion Error:', JSON.stringify(error));
            throw new Error(`Alibaba Image Erase Completion API error: ${JSON.stringify(error)}`);
        }

        const result = await response.json();
        console.log('[AlibabaProvider] Erase task response:', JSON.stringify(result, null, 2));

        if (result.output?.task_id) {
            console.log(`[AlibabaProvider] Erase task created: ${result.output.task_id}`);
            return await this.pollTaskResult(result.output.task_id);
        }

        throw new Error('No task ID in erase completion response');
    }

    // High-level erase method for API consistency
    async erase(imageUrl: string, maskData: string): Promise<string> {
        console.log('[AlibabaProvider] erase called (using image-erase-completion)');
        return this.imageEraseCompletion(imageUrl, maskData);
    }

    async imageEditWanx(options: {
        function: string;
        prompt: string;
        baseImageUrl: string;
        maskImageUrl?: string;
        extraParameters?: any;
    }): Promise<string> {
        const finalBaseImageUrl = await this.ensurePublicUrl(options.baseImageUrl);
        const finalMaskImageUrl = options.maskImageUrl ? await this.ensurePublicUrl(options.maskImageUrl) : undefined;

        const body: any = {
            model: process.env.ALIBABA_MODEL_EDIT_WANX || 'wen-image-edit-max',  // Correct Wanx 2.1 Edit model
            input: {
                function: options.function,
                prompt: options.prompt,
                base_image_url: finalBaseImageUrl
            },
            parameters: {
                n: 1,
                ...options.extraParameters
            }
        };

        if (finalMaskImageUrl) {
            body.input.mask_image_url = finalMaskImageUrl;
        }

        console.log(`[AlibabaProvider] Calling Wanx 2.1 Image Edit (${options.function})`);

        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/api/v1/services/aigc/image2image/image-synthesis`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessKeyId}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('[AlibabaProvider] Wanx 2.1 Image Edit API error:', JSON.stringify(error));
            throw new Error(`Alibaba Wanx 2.1 Image Edit API error: ${JSON.stringify(error)}`);
        }

        const result = await response.json();
        if (result.output?.task_id) {
            return await this.pollTaskResult(result.output.task_id);
        }

        throw new Error('No task ID in Wanx 2.1 Image Edit response');
    }

    // Outpaint using wanx2.1-imageedit 'expand' function or qwen-image-edit-max
    async outpaint(imageUrl: string, direction: string, ratio: number, prompt: string = '', model?: string): Promise<string> {
        console.log(`[AlibabaProvider] Outpainting (model: ${model || 'default'})`);
        console.log(`[AlibabaProvider] Direction: ${direction}, Ratio: ${ratio}`);

        // Default to Qwen for outpainting as it's more robust and matches user expectation
        const isQwen = !model || model === 'default' || model === 'alibaba-qwen-edit' || (model && model.includes('qwen-image-edit'));

        if (isQwen) {
            console.log('[AlibabaProvider] Using qwen-image-edit-max for expansion');

            // Map direction for prompt
            const directionTextMap: { [key: string]: string } = {
                'up': '上方',
                'down': '下方',
                'left': '左侧',
                'right': '右侧',
                'all': '四周'
            };
            const dirText = directionTextMap[direction] || '四周';
            // Construct expansion prompt - use stronger weight on original preservation
            const expansionPrompt = prompt || `保持原图所有内容100%不变，严禁重绘原图。仅向${dirText}方向自然平滑地延伸画面背景，补全细节，确保延伸部分与原图风格、色彩和光影完全一致。`;

            // Map ratio to standard size strings for Qwen
            // Support more standard resolutions to match ghost area
            let size = '1024*1024';
            if (ratio >= 2.2) size = '2048*872';        // 21:9
            else if (ratio >= 1.7) size = '1920*1080';  // 16:9
            else if (ratio >= 1.45) size = '1536*1024'; // 3:2
            else if (ratio >= 1.3) size = '1440*1080';  // 4:3
            else if (ratio >= 0.9) size = '1024*1024';  // 1:1
            else if (ratio >= 0.7) size = '1080*1440';  // 3:4
            else if (ratio >= 0.6) size = '1024*1536';  // 2:3
            else if (ratio >= 0.5) size = '1080*1920';  // 9:16
            else size = '872*2048';                     // Tall

            // Note: editImage handles the actual API call
            return this.editImage([imageUrl], expansionPrompt, { size });
        }

        // Map direction to expand_direction parameter for Wanx
        // wanx2.1 expand supports: 'left', 'right', 'top', 'bottom', 'all'
        const directionMap: { [key: string]: string } = {
            'up': 'top',
            'down': 'bottom',
            'left': 'left',
            'right': 'right',
            'all': 'all'
        };
        const expandDirection = directionMap[direction] || 'all';

        // Calculate expand ratio (1.0 = no expand, 2.0 = double size)
        const expandRatio = Math.max(1.0, Math.min(3.0, ratio)); // Clamp between 1.0 and 3.0

        // Build prompt for expansion
        const expandPrompt = prompt || '保持原图内容不变，自然延伸四周画面背景';

        return this.imageEditWanx({
            function: 'expand',
            prompt: expandPrompt,
            baseImageUrl: imageUrl,
            extraParameters: {
                expand_direction: expandDirection,
                expand_ratio: 1.5 // Standardize to 1.5x expansion for stability
            }
        });
    }

    // Upscale using wanx2.1-imageedit 'super_resolution' function
    async upscaleImage(imageUrl: string, scale: number = 2): Promise<string> {
        console.log(`[AlibabaProvider] Upscaling using wanx2.1 super_resolution function`);
        console.log(`[AlibabaProvider] Scale: ${scale}x`);

        // wanx2.1 super_resolution supports scale 2 or 4
        const validScale = scale === 4 ? 4 : 2;

        return this.imageEditWanx({
            function: 'super_resolution',
            prompt: '', // super_resolution doesn't need prompt
            baseImageUrl: imageUrl,
            extraParameters: {
                upscale_factor: validScale
            }
        });
    }

    async localRedraw(imageUrl: string, maskUrl: string, prompt: string): Promise<string> {
        return this.imageEditWanx({
            function: 'description_edit_with_mask',
            prompt,
            baseImageUrl: imageUrl,
            maskImageUrl: maskUrl
        });
    }

    async inPaint(imageUrl: string, prompt: string, maskUrl?: string): Promise<string> {
        console.log(`[AlibabaProvider] In-painting: ${prompt}`);

        if (maskUrl) {
            // With mask: use wanx2.1 local redraw
            return this.localRedraw(imageUrl, maskUrl, prompt);
        }

        // Without mask: try qwen-image-edit-max first (better for natural language edits)
        try {
            console.log('[AlibabaProvider] Using qwen-image-edit-max for prompt-based editing');
            return await this.editImage([imageUrl], prompt);
        } catch (error: any) {
            console.warn('[AlibabaProvider] qwen-image-edit-max failed, falling back to wanx:', error.message);
            // Fallback to wanx description_edit
            return this.imageEditWanx({
                function: 'description_edit',
                prompt,
                baseImageUrl: imageUrl
            });
        }
    }

    // Alias for route handler compatibility (expects lowercase 'inpaint')
    async inpaint(imageUrl: string, maskData: string, prompt: string): Promise<string> {
        console.log(`[AlibabaProvider] inpaint called`);
        console.log(`[AlibabaProvider] Prompt: "${prompt}"`);
        console.log(`[AlibabaProvider] Has mask: ${!!maskData}`);

        // If prompt is provided but no real mask, use qwen-image-edit-max
        if (prompt && (!maskData || maskData === '')) {
            console.log('[AlibabaProvider] No mask provided, using qwen-image-edit-max for prompt-based editing');
            return this.editImage([imageUrl], prompt);
        }

        // Convert maskData to URL if needed
        let maskUrl: string | undefined;

        if (maskData) {
            // If maskData is a data URL (base64), upload it to OSS first
            if (maskData.startsWith('data:')) {
                try {
                    const base64Data = maskData.split(',')[1];
                    const buffer = Buffer.from(base64Data, 'base64');
                    const filename = `masks/mask_${Date.now()}.png`;
                    maskUrl = await ossStorage.upload(filename, buffer, 'image/png');
                    console.log(`[AlibabaProvider] Uploaded mask to OSS: ${maskUrl}`);
                } catch (err) {
                    console.error(`[AlibabaProvider] Failed to upload mask:`, err);
                    // If mask upload fails, try prompt-only edit
                    if (prompt) {
                        return this.editImage([imageUrl], prompt);
                    }
                    throw err;
                }
            } else {
                // Assume it's already a URL
                maskUrl = maskData;
            }
        }

        // Determine whether to use pure erasure or semantic inpainting
        const isDefaultErasePrompt = !prompt ||
            prompt.includes('删除选中区域') ||
            prompt.includes('擦除') ||
            prompt.includes('移除') ||
            prompt.includes('erase') ||
            prompt.includes('remove');

        if (maskUrl) {
            if (isDefaultErasePrompt) {
                // Pure erasure: use image-erase-completion API for best results
                console.log('[AlibabaProvider] Using image-erase-completion for pure erasure');
                try {
                    return await this.imageEraseCompletion(imageUrl, maskUrl);
                } catch (error: any) {
                    console.warn('[AlibabaProvider] image-erase-completion failed, falling back to wanx:', error.message);
                    // Fallback to wanx local redraw
                    return this.localRedraw(imageUrl, maskUrl, prompt || '删除选中区域');
                }
            } else {
                // Semantic inpainting with custom prompt: use wanx local redraw
                console.log('[AlibabaProvider] Using wanx local redraw for semantic inpainting');
                return this.localRedraw(imageUrl, maskUrl, prompt);
            }
        }

        // No mask, use prompt-based editing
        return this.inPaint(imageUrl, prompt);
    }

    async explodeImage(imageUrl: string): Promise<{ success: boolean; layers: any[] }> {
        console.log(`[AlibabaProvider] Exploding image into layers: ${imageUrl}`);

        const layers: any[] = [];
        const finalImageUrl = await this.ensurePublicUrl(imageUrl);

        try {
            // Step 1: Extract Subject using background removal (High Quality RGBA)
            console.log('[AlibabaProvider] Step 1: Extracting subject...');
            let subjectUrl;
            try {
                subjectUrl = await this.removeBackground(finalImageUrl);
            } catch (e) {
                console.warn("Subject extraction failed, skipping subject layer", e);
                // Fallback: If subject extraction fails, we might not have a subject layer, or use original?
                // Using original as subject is bad. We skip.
            }

            // Step 2: Generate Clean Background (Inpaint Subject + Remove Text)
            console.log('[AlibabaProvider] Step 2: Generating clean background...');
            try {
                // 2a. Remove Subject first
                const bgNoSubject = await this.editImage(
                    [finalImageUrl],
                    "移除画面中的前景主体（人物、物品），高质量修复背景，保留天空、地面、光影等环境细节，不要改变背景原有结构"
                );

                let finalBackgroundUrl = bgNoSubject;

                // 2b. Remove Text (Watermark) from the background
                try {
                    finalBackgroundUrl = await this.removeWatermark(bgNoSubject);
                } catch (wmError: any) {
                    console.warn('[AlibabaProvider] Background watermark removal failed, using inpainted background.', wmError.message);
                    // Continue using bgNoSubject (which at least has no subject)
                }

                layers.unshift({
                    name: "background",
                    url: finalBackgroundUrl,
                    type: "background",
                    editable: true
                });
            } catch (bgError: any) {
                console.warn('[AlibabaProvider] Background generation failed completely:', bgError.message);
                // Only fallback to original if Inpainting (2a) failed
                layers.unshift({
                    name: "background",
                    url: finalImageUrl,
                    type: "background",
                    editable: true
                });
            }

            // Step 1.5: Clean Text from Subject Layer
            // If text overlaps the subject, the extracted subject layer will still have text on it.
            // We need to clean it to ensure a true 'Text-Free' subject layer.
            if (subjectUrl) {
                console.log('[AlibabaProvider] Step 1.5: Cleaning text from subject layer...');
                try {
                    const cleanSubjectUrl = await this.removeWatermark(subjectUrl);
                    layers.push({
                        name: "subject",
                        url: cleanSubjectUrl,
                        type: "subject",
                        editable: true
                    });
                } catch (e) {
                    console.warn('[AlibabaProvider] Failed to clean subject text, using original subject.');
                    layers.push({
                        name: "subject",
                        url: subjectUrl,
                        type: "subject",
                        editable: true
                    });
                }
            }

            // Step 3: Extract Text using qwen-vl-ocr
            console.log('[AlibabaProvider] Step 3: Extracting text with OCR...');
            try {
                const textData = await this.extractTextOCR(finalImageUrl);
                if (textData.length > 0) {
                    // Process text into Smart Image Layers (Cropped & Matted)
                    console.log('[AlibabaProvider] Processing text layers into smart images...');
                    const processedTextLayers = await this.processTextLayers(finalImageUrl, textData);
                    layers.push(...processedTextLayers);
                }
            } catch (ocrError: any) {
                console.warn('[AlibabaProvider] OCR extraction failed:', ocrError.message);
            }

            return {
                success: true,
                layers: layers
            };
        } catch (error: any) {
            console.error('[AlibabaProvider] Explode Error:', error);
            throw error;
        }
    }

    // Extract text from image using qwen-vl-ocr
    async extractTextOCR(imageUrl: string): Promise<any[]> {
        console.log('[AlibabaProvider] Extracting text with qwen-vl-ocr');

        const finalImageUrl = await this.ensurePublicUrl(imageUrl);

        const baseUrl = process.env.DASHSCOPE_API_URL || 'https://dashscope.aliyuncs.com'
        const response = await fetch(`${baseUrl}/compatible-mode/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.accessKeyId}`
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_OCR || 'qwen-vl-ocr',
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'image_url',
                                image_url: { url: finalImageUrl },
                                min_pixels: 28 * 28 * 4,
                                max_pixels: 28 * 28 * 1280
                            },
                            {
                                type: 'text',
                                text: 'Read all text in the image. Return a JSON array. Each text item should have: "text" (content), "rotate_rect" (array [cx, cy, w, h, angle]), "text_color" (hex), "style" (heading/body/label), and "has_container" (boolean). Output ONLY the JSON.'
                            }
                        ]
                    }
                ]
            })
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('[AlibabaProvider] OCR Error:', JSON.stringify(error));
            throw new Error(`OCR API error: ${JSON.stringify(error)}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';

        console.log('[AlibabaProvider] OCR Result:', content);

        const textLayers: any[] = [];
        try {
            const jsonMatch = content.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                parsed.forEach((item: any, index: number) => {
                    let position = 'center';
                    let x = 0, y = 0, width = 0, height = 0, angle = 0;

                    if (Array.isArray(item.rotate_rect) && item.rotate_rect.length >= 4) {
                        // [cx, cy, w, h, angle]
                        const [cx, cy, w, h, ang] = item.rotate_rect;
                        width = w;
                        height = h;
                        angle = ang || 0;
                        // Convert center to top-left for Canvas
                        x = cx - w / 2;
                        y = cy - h / 2;
                    }

                    // Calculate fontSize based on the SMALLER dimension to handle both horizontal and vertical text
                    // For horizontal text: use height
                    // For vertical text: use width
                    const minDimension = Math.min(width, height)
                    const fontSize = minDimension > 0 ? Math.round(minDimension * 0.8) : 24

                    textLayers.push({
                        name: `text_${index + 1}`,
                        type: 'text',
                        text: item.text || item.content || '',
                        x,
                        y,
                        width,
                        height,
                        rotation: angle,
                        fill: item.text_color || '#333333',
                        style: item.style || 'body',
                        editable: true,
                        fontSize: fontSize
                    });
                });
            }
        } catch (parseError) {
            console.error("OCR Parse Error", parseError);
            if (content.trim()) {
                textLayers.push({
                    name: 'text_1',
                    type: 'text',
                    text: content.trim().slice(0, 50),
                    fontSize: 24,
                    fill: '#333333',
                    editable: true
                });
            }
        }

        return textLayers;
    }
    private async processTextLayers(imageUrl: string, textLayers: any[]): Promise<any[]> {
        // Sequential processing to avoid Rate Limits (Throttling.RateQuota)
        const results: any[] = [];

        console.log(`[AlibabaProvider] Processing ${textLayers.length} text layers into smart images...`);

        for (const item of textLayers) {
            try {
                console.log(`[AlibabaProvider] Processing text: "${item.text.slice(0, 20)}..."`, {
                    rotate_rect: item.rotate_rect,
                    width: item.width,
                    height: item.height
                });

                // Calculate AABB to check size
                const aabb = this.calculateAABB(item.rotate_rect);
                const totalPixels = aabb.width * aabb.height;

                // Check if the text area is too small for matting
                if (totalPixels < 3136) {
                    console.warn(`[AlibabaProvider] Text area too small (${Math.round(aabb.width)}×${Math.round(aabb.height)} = ${totalPixels}px), skipping matting, using text fallback`);
                    results.push(item);
                    continue;
                }

                // 1. Calculate Crop URL with extra padding to ensure minimum size
                const paddingScale = Math.max(1.5, Math.sqrt(3136 / totalPixels)); // Ensure at least 3136 pixels
                const cropUrl = this.generateCropUrl(imageUrl, item.rotate_rect, paddingScale);
                console.log(`[AlibabaProvider] Crop URL generated (padding: ${paddingScale.toFixed(2)}):`, cropUrl);

                // 2. Remove Background using SegmentCommonImage API
                console.log(`[AlibabaProvider] Starting segmentation for text: ${item.text.slice(0, 10)}...`);

                // Add a small delay to be kind to the API rate limit
                if (results.length > 0) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                // Use SegmentCommonImage API with 'crop' return form (4-channel PNG with cropped edges)
                const matteUrl = await this.segmentCommonImage(cropUrl, 'crop');

                console.log(`[AlibabaProvider] ✅ Segmentation successful for "${item.text.slice(0, 10)}..."`);

                // 3. Return as Image Layer (with metadata)
                results.push({
                    name: `text_img_${item.name}`,
                    type: 'image',
                    subtype: 'text-image',
                    url: matteUrl,
                    x: aabb.x,
                    y: aabb.y,
                    width: aabb.width,
                    height: aabb.height,
                    editable: true,
                    // Metadata
                    ocrText: item.text,
                    ocrRotation: item.rotation,
                    ocrStyle: item.style
                });

            } catch (e: any) {
                console.warn(`[AlibabaProvider] ❌ Failed to segment text "${item.text}", falling back to flat text.`);
                console.warn(`[AlibabaProvider] Error details:`, e.message);
                // Fallback: Return original text item (flat text)
                results.push(item);
            }
        }

        console.log(`[AlibabaProvider] Processed ${results.length} layers (${results.filter(r => r.subtype === 'text-image').length} as images, ${results.filter(r => r.type === 'text').length} as text)`);

        return results;
    }

    private generateCropUrl(baseUrl: string, rotateRect: number[], paddingScale: number = 1.0): string {
        const aabb = this.calculateAABB(rotateRect, paddingScale);

        // OSS Crop Parameters: ?x-oss-process=image/crop,x_100,y_50,w_100,h_100
        // Ensure values are integers and within bounds (we assume image is large enough or OSS handles clamp)
        const x = Math.max(0, Math.floor(aabb.x));
        const y = Math.max(0, Math.floor(aabb.y));
        const w = Math.floor(aabb.width);
        const h = Math.floor(aabb.height);

        // Check if baseUrl already has params
        const separator = baseUrl.includes('?') ? '&' : '?';
        return `${baseUrl}${separator}x-oss-process=image/crop,x_${x},y_${y},w_${w},h_${h}`;
    }

    private calculateAABB(rotateRect: number[], paddingScale: number = 1.0): { x: number, y: number, width: number, height: number } {
        // rotate_rect: [cx, cy, w, h, angle]
        if (!rotateRect || rotateRect.length < 5) return { x: 0, y: 0, width: 100, height: 100 };

        const [cx, cy, w, h, angleDeg] = rotateRect;
        const angleRad = (angleDeg || 0) * (Math.PI / 180);
        const halfW = (w / 2) * paddingScale;
        const halfH = (h / 2) * paddingScale;

        // 4 Corners relative to center
        const corners = [
            { x: -halfW, y: -halfH },
            { x: halfW, y: -halfH },
            { x: halfW, y: halfH },
            { x: -halfW, y: halfH }
        ];

        // Rotate and translate
        const transformed = corners.map(p => ({
            x: cx + (p.x * Math.cos(angleRad) - p.y * Math.sin(angleRad)),
            y: cy + (p.x * Math.sin(angleRad) + p.y * Math.cos(angleRad))
        }));

        // Find min/max
        const minX = Math.min(...transformed.map(p => p.x));
        const maxX = Math.max(...transformed.map(p => p.x));
        const minY = Math.min(...transformed.map(p => p.y));
        const maxY = Math.max(...transformed.map(p => p.y));

        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }
}
