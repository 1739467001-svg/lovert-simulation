import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { imageUrl, maskData, prompt = '' } = await request.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        if (!maskData) {
            return NextResponse.json({ error: 'Mask data is required' }, { status: 400 });
        }

        // Build effective prompt for erase operation
        // If no prompt provided, use a default erase prompt
        const effectivePrompt = prompt || '删除选中区域的内容，用周围的背景内容自然填充';

        console.log('[API /erase] Starting erase/inpainting operation');
        console.log('[API /erase] Effective prompt:', effectivePrompt);

        const router = (await import('@/lib/models/router')).modelRouter;
        let inpaintedUrl: string;

        // 优先使用火山引擎 async 接口
        const volcengineProvider = (router as any).providers.get('volcengine');
        if (volcengineProvider) {
            try {
                if (prompt) {
                    console.log('[API /erase] Using Volcengine inpaintEdit for prompt-based editing');
                    inpaintedUrl = await volcengineProvider.inpaint(imageUrl, maskData, prompt);
                } else {
                    console.log('[API /erase] Using Volcengine erase for removal');
                    inpaintedUrl = await volcengineProvider.erase(imageUrl, maskData);
                }
                return NextResponse.json({
                    success: true,
                    url: inpaintedUrl
                });
            } catch (volcengineError: any) {
                console.warn('[API /erase] Volcengine failed, falling back to Alibaba/Gemini:', volcengineError.message);
            }
        }

        // 使用阿里云
        const alibabaProvider = (router as any).providers.get('alibaba');
        if (alibabaProvider) {
            try {
                if (!prompt) {
                    console.log('[API /erase] Using Alibaba Erase Completion for removal');
                    inpaintedUrl = await alibabaProvider.erase(imageUrl, maskData);
                } else {
                    console.log('[API /erase] Using Alibaba for inpainting');
                    inpaintedUrl = await alibabaProvider.inpaint(imageUrl, maskData, effectivePrompt);
                }
            } catch (alibabaError: any) {
                console.warn('[API /erase] Alibaba failed, falling back to Gemini:', alibabaError.message);
                // Fallback to Gemini-based inpainting
                const geminiProvider = (router as any).providers.get('newcoin');
                if (geminiProvider && typeof geminiProvider.inpaint === 'function') {
                    console.log('[API /erase] Using Gemini for inpainting');
                    inpaintedUrl = await geminiProvider.inpaint(imageUrl, maskData, effectivePrompt);
                } else {
                    throw alibabaError;
                }
            }
        } else {
            // Try Gemini provider as last resort
            const geminiProvider = (router as any).providers.get('newcoin');
            if (geminiProvider && typeof geminiProvider.inpaint === 'function') {
                console.log('[API /erase] Using Gemini for inpainting');
                inpaintedUrl = await geminiProvider.inpaint(imageUrl, maskData, effectivePrompt);
            } else {
                throw new Error('No inpainting provider available');
            }
        }

        return NextResponse.json({
            success: true,
            url: inpaintedUrl
        });
    } catch (error: any) {
        console.error('[API /erase] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
