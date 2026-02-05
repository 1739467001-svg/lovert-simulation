import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        console.log('[API /edit-text] Request body:', JSON.stringify(body, null, 2));
        const { imageUrl, originalText, newText, changes, maskImage } = body;

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        if ((!originalText || !newText) && (!changes || changes.length === 0)) {
            return NextResponse.json({ error: 'Either originalText/newText OR changes array is required' }, { status: 400 });
        }

        console.log('[API /edit-text] Starting text edit operation');

        // Optimize prompt for inpainting if mask is present
        let promptContent = "";
        let inpaintingPrompt = ""; // Simplified prompt for inpainting (what to content fill)

        if (changes && Array.isArray(changes) && changes.length > 0) {
            console.log('[API /edit-text] Processing batch changes:', changes.length);
            promptContent = changes.map((c: any) => `将图片中的文字"${c.originalText}"替换为"${c.newText}"`).join('，');
            inpaintingPrompt = changes.map((c: any) => `${c.newText}`).join(', '); // Just the new text
        } else {
            console.log('[API /edit-text] Original:', originalText, '→ New:', newText);
            promptContent = `将图片中的文字"${originalText}"替换为"${newText}"`;
            inpaintingPrompt = newText;
        }

        const router = (await import('@/lib/models/router')).modelRouter;
        let resultUrl: string;

        // --- NEW: Handle Masking (Strict Inpainting) ---
        if (maskImage) {
            console.log('[API /edit-text] Mask provided, using Inpainting pipeline for strict placement');
            const fullInpaintPrompt = `Text showing "${inpaintingPrompt}". High quality, sharp text, matching background style.`;
            // Or better: just the text often works well for inpainting models if they are good at text.
            // Wanx/Qwen might need specific instruction.
            // Let's try to be descriptive.

            // 1. Try Alibaba Inpaint (Wanx) - likely best for this
            const alibabaProvider = (router as any).providers.get('alibaba');
            if (alibabaProvider && typeof alibabaProvider.inpaint === 'function') {
                try {
                    console.log('[API /edit-text] Using Alibaba Inpaint with mask');
                    resultUrl = await alibabaProvider.inpaint(imageUrl, maskImage, fullInpaintPrompt);
                    return NextResponse.json({ success: true, url: resultUrl });
                } catch (err: any) {
                    console.warn('[API /edit-text] Alibaba Inpaint failed:', err.message);
                }
            }

            // 2. Fallback to Volcengine Inpaint
            const volcengineProvider = (router as any).providers.get('volcengine');
            if (volcengineProvider && typeof volcengineProvider.inpaint === 'function') {
                try {
                    console.log('[API /edit-text] Using Volcengine Inpaint with mask');
                    resultUrl = await volcengineProvider.inpaint(imageUrl, maskImage, fullInpaintPrompt);
                    return NextResponse.json({ success: true, url: resultUrl });
                } catch (err: any) {
                    console.warn('[API /edit-text] Volcengine Inpaint failed:', err.message);
                }
            }

            console.warn('[API /edit-text] All inpainting providers failed, falling back to global edit');
        }

        // --- Original Global Edit Logic ---
        // Build the prompt for text replacement with anti-watermark instruction
        const editPrompt = `${promptContent}。重要提示：不要在图片上添加任何"AI生成"、"AI"、"人工智能生成"等文字、水印或标识。保持图片干净专业，不要有任何AI相关的标签或文字覆盖。`;

        // 优先使用火山引擎（图生图）
        const volcengineProvider = (router as any).providers.get('volcengine');
        if (volcengineProvider && typeof volcengineProvider.editImage === 'function') {
            try {
                console.log('[API /edit-text] Using Volcengine for text editing');
                resultUrl = await volcengineProvider.editImage([imageUrl], editPrompt);
                return NextResponse.json({
                    success: true,
                    url: resultUrl
                });
            } catch (volcengineError: any) {
                console.warn('[API /edit-text] Volcengine failed, falling back to Alibaba:', volcengineError.message);
            }
        }

        // 降级到阿里云
        const apiKey = process.env.DASHSCOPE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'DASHSCOPE_API_KEY not configured' }, { status: 500 });
        }

        // Resolve image URL - prefer OSS upload for reliable access from Alibaba APIs
        let resolvedImageUrl = imageUrl;
        if (imageUrl.startsWith('/')) {
            try {
                const fs = await import('fs');
                const path = await import('path');
                const { ossStorage } = await import('@/lib/storage/oss');

                const filePath = path.join(process.cwd(), 'public', imageUrl);
                if (fs.existsSync(filePath)) {
                    const fileBuffer = fs.readFileSync(filePath);
                    const ext = path.extname(filePath).toLowerCase();
                    const mimeType = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');
                    const ossPath = `edit-text/${Date.now()}_${path.basename(filePath)}`;
                    resolvedImageUrl = await ossStorage.upload(ossPath, fileBuffer, mimeType);
                    console.log('[API /edit-text] Uploaded image to OSS:', resolvedImageUrl);
                } else {
                    // Fallback to localhost URL
                    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
                    resolvedImageUrl = `${baseUrl}${imageUrl}`;
                }
            } catch (err) {
                console.warn('[API /edit-text] OSS upload failed, using localhost URL:', err);
                const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
                resolvedImageUrl = `${baseUrl}${imageUrl}`;
            }
        }

        console.log('[API /edit-text] Calling DashScope native API with prompt:', editPrompt);

        // Use DashScope native API directly with async mode (more reliable for image edit)
        const nativeResponse = await callDashScopeNative(apiKey, resolvedImageUrl, editPrompt);

        if (nativeResponse.success && nativeResponse.url) {
            return NextResponse.json({
                success: true,
                url: nativeResponse.url
            });
        }

        return NextResponse.json({
            error: 'Text edit failed - no output image generated'
        }, { status: 500 });
    } catch (error: any) {
        console.error('[API /edit-text] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// Use DashScope native multimodal API (sync mode - no async header)
async function callDashScopeNative(apiKey: string, imageUrl: string, prompt: string): Promise<{ success: boolean, url?: string }> {
    try {
        console.log('[API /edit-text] Calling qwen-image-edit-max API...');
        console.log('[API /edit-text] Image URL:', imageUrl);
        console.log('[API /edit-text] Prompt:', prompt);

        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
                // Note: NOT using X-DashScope-Async header - sync mode for faster response
            },
            body: JSON.stringify({
                model: process.env.ALIBABA_MODEL_EDIT_QWEN || 'qwen-image-edit-max',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: [
                                { image: imageUrl },
                                { text: prompt }
                            ]
                        }
                    ]
                },
                parameters: {
                    n: 1,
                    negative_prompt: '模糊, 低质量, 变形, 水印, AI生成, AI标识, 人工智能生成',
                    prompt_extend: true,
                    watermark: false
                }
            })
        });

        const result = await response.json();
        console.log('[API /edit-text] DashScope response:', JSON.stringify(result, null, 2));

        if (!response.ok) {
            console.error('[API /edit-text] API error:', result);
            return { success: false };
        }

        // Parse response according to official documentation:
        // output.choices[0].message.content[0].image
        const outputUrl = result.output?.choices?.[0]?.message?.content?.[0]?.image;

        if (outputUrl) {
            console.log('[API /edit-text] Got output image:', outputUrl);
            return { success: true, url: outputUrl };
        }

        // If we got a task_id, the API was in async mode - poll for result
        if (result.output?.task_id) {
            console.log('[API /edit-text] Got task_id, polling for result...');
            const taskResult = await pollDashScopeTask(apiKey, result.output.task_id);
            if (taskResult.url) {
                return { success: true, url: taskResult.url };
            }
        }

        console.error('[API /edit-text] No image in response');
        return { success: false };
    } catch (error) {
        console.error('[API /edit-text] DashScope error:', error);
        return { success: false };
    }
}

// Poll for async task completion
async function pollDashScopeTask(apiKey: string, taskId: string): Promise<{ url?: string }> {
    const maxAttempts = 60;  // Max 60 seconds

    for (let i = 0; i < maxAttempts; i++) {
        await new Promise(resolve => setTimeout(resolve, 1000));  // Wait 1 second

        const response = await fetch(`https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        });

        const result = await response.json();
        console.log(`[API /edit-text] Task poll ${i + 1}:`, result.output?.task_status);

        if (result.output?.task_status === 'SUCCEEDED') {
            // Try multiple paths for different API response formats
            const imageUrl =
                // qwen-image-edit-max format
                result.output?.choices?.[0]?.message?.content?.[0]?.image ||
                result.output?.choices?.[0]?.message?.content?.find?.((c: any) => c.image)?.image ||
                // wanx format
                result.output?.results?.[0]?.url ||
                result.output?.results?.[0]?.image ||
                // fallback
                result.output?.output_image_url;

            console.log('[API /edit-text] Task succeeded, image URL:', imageUrl);
            console.log('[API /edit-text] Full output:', JSON.stringify(result.output, null, 2));
            return { url: imageUrl };
        } else if (result.output?.task_status === 'FAILED') {
            console.error('[API /edit-text] Task failed:', result);
            return {};
        }
    }

    console.error('[API /edit-text] Task timeout');
    return {};
}
