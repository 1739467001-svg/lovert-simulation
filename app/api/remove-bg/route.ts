import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { imageUrl } = await request.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        const router = (await import('@/lib/models/router')).modelRouter;
        let processedImageUrl: string;

        // 优先使用火山引擎
        const volcengineProvider = (router as any).providers.get('volcengine');
        if (volcengineProvider && typeof volcengineProvider.removeBackground === 'function') {
            try {
                console.log('[API /remove-bg] Using Volcengine entity_seg for background removal');
                processedImageUrl = await volcengineProvider.removeBackground(imageUrl);
                return NextResponse.json({
                    success: true,
                    url: processedImageUrl
                });
            } catch (volcengineError: any) {
                console.warn('[API /remove-bg] Volcengine failed, falling back to Alibaba:', volcengineError.message);
            }
        }

        // 降级到阿里云
        const alibabaProvider = (router as any).providers.get('alibaba');
        if (alibabaProvider) {
            try {
                console.log('[API /remove-bg] Using Alibaba qwen-image-edit-max for background removal');
                processedImageUrl = await alibabaProvider.removeBackground(imageUrl);
            } catch (alibabaError: any) {
                console.warn('[API /remove-bg] Alibaba failed, falling back to Gemini:', alibabaError.message);
                const geminiProvider = (router as any).providers.get('newcoin');
                if (!geminiProvider) throw alibabaError;
                processedImageUrl = await geminiProvider.removeBackground(imageUrl);
            }
        } else {
            const geminiProvider = (router as any).providers.get('newcoin');
            if (!geminiProvider) {
                throw new Error('No image processing provider configured');
            }
            console.log('[API /remove-bg] Using Gemini prompt-based removal');
            processedImageUrl = await geminiProvider.removeBackground(imageUrl);
        }

        return NextResponse.json({
            success: true,
            url: processedImageUrl
        });
    } catch (error: any) {
        console.error('[API /remove-bg] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
