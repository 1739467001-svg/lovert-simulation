import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { imageUrl, scale = 2 } = await request.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        // Validate scale
        const validScales = [2, 4];
        const targetScale = validScales.includes(scale) ? scale : 2;

        console.log(`[API /upscale] Upscaling image ${targetScale}x`);

        const router = (await import('@/lib/models/router')).modelRouter;
        let upscaledUrl: string;

        // 优先使用火山引擎 lens_lqir
        const volcengineProvider = (router as any).providers.get('volcengine');
        if (volcengineProvider && typeof volcengineProvider.upscaleImage === 'function') {
            try {
                console.log('[API /upscale] Using Volcengine lens_nnsr2_pic_common for upscaling');
                upscaledUrl = await volcengineProvider.upscaleImageNNSR(imageUrl);
                return NextResponse.json({
                    success: true,
                    url: upscaledUrl,
                    scale: targetScale
                });
            } catch (volcengineError: any) {
                console.warn('[API /upscale] Volcengine failed, falling back to Alibaba:', volcengineError.message);
            }
        }

        // 降级到阿里云
        const alibabaProvider = (router as any).providers.get('alibaba');
        if (alibabaProvider && typeof alibabaProvider.upscaleImage === 'function') {
            try {
                console.log('[API /upscale] Using Alibaba for super resolution');
                upscaledUrl = await alibabaProvider.upscaleImage(imageUrl, targetScale);
            } catch (alibabaError: any) {
                console.warn('[API /upscale] Alibaba failed:', alibabaError.message);
                // Fallback to Gemini-based upscaling
                const geminiProvider = (router as any).providers.get('newcoin');
                if (!geminiProvider) throw alibabaError;
                upscaledUrl = await geminiProvider.upscaleImage(imageUrl, targetScale);
            }
        } else {
            // Try Gemini provider
            const geminiProvider = (router as any).providers.get('newcoin');
            if (geminiProvider && typeof geminiProvider.upscaleImage === 'function') {
                console.log('[API /upscale] Using Gemini for upscaling');
                upscaledUrl = await geminiProvider.upscaleImage(imageUrl, targetScale);
            } else {
                // Fallback: return original image with message
                console.warn('[API /upscale] No upscale provider available, returning original');
                upscaledUrl = imageUrl;
            }
        }

        return NextResponse.json({
            success: true,
            url: upscaledUrl,
            scale: targetScale
        });
    } catch (error: any) {
        console.error('[API /upscale] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
