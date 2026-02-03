import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { imageUrl } = await request.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        const router = (await import('@/lib/models/router')).modelRouter;
        let result;

        // 优先使用 Replicate (Qwen-Image-Layered)
        const replicateProvider = (router as any).providers.get('replicate');
        if (replicateProvider && typeof replicateProvider.explodeImage === 'function') {
            try {
                console.log('[API /explode] Using Replicate (Qwen-Image-Layered) for image explosion');
                result = await replicateProvider.explodeImage(imageUrl);
                return NextResponse.json(result);
            } catch (replicateError: any) {
                console.warn('[API /explode] Replicate failed, falling back to Volcengine:', replicateError.message);
            }
        }

        // 降级到火山引擎
        const volcengineProvider = (router as any).providers.get('volcengine');
        if (volcengineProvider && typeof volcengineProvider.explodeImage === 'function') {
            try {
                console.log('[API /explode] Using Volcengine entity_seg for image explosion');
                result = await volcengineProvider.explodeImage(imageUrl);
                return NextResponse.json(result);
            } catch (volcengineError: any) {
                console.warn('[API /explode] Volcengine failed, falling back to Alibaba:', volcengineError.message);
            }
        }

        // 降级到阿里云
        const alibabaProvider = (router as any).providers.get('alibaba');
        if (alibabaProvider) {
            try {
                console.log('[API /explode] Using Alibaba for OmniPSD Explosion');
                result = await alibabaProvider.explodeImage(imageUrl);
            } catch (alibabaError: any) {
                console.warn('[API /explode] Alibaba failed, falling back to Gemini:', alibabaError.message);
                const geminiProvider = (router as any).providers.get('newcoin');
                if (!geminiProvider) throw alibabaError;
                result = await geminiProvider.explodeImage?.(imageUrl) || {
                    success: true,
                    layers: [
                        { type: 'background', url: imageUrl, name: 'background' },
                        { type: 'subject', url: imageUrl, name: 'subject' }
                    ]
                };
            }
        } else {
            console.log('[API /explode] Falling back to Gemini mock');
            const geminiProvider = (router as any).providers.get('newcoin');
            if (!geminiProvider) {
                throw new Error('No image processing provider configured');
            }
            result = await geminiProvider.explodeImage?.(imageUrl) || {
                success: true,
                layers: [
                    { type: 'background', url: imageUrl, name: 'background' },
                    { type: 'subject', url: imageUrl, name: 'subject' }
                ]
            };
        }

        return NextResponse.json(result);
    } catch (error: any) {
        console.error('[API /explode] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
