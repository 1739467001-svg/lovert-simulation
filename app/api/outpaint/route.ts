import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { imageUrl, direction = 'all', ratio = 1.5, prompt = '', model } = await request.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        // Valid directions: 'up', 'down', 'left', 'right', 'all'
        const validDirections = ['up', 'down', 'left', 'right', 'all'];
        const targetDirection = validDirections.includes(direction) ? direction : 'all';

        console.log(`[API /outpaint] Outpainting image direction: ${targetDirection}, ratio: ${ratio}, model: ${model}`);

        // 增强提示词：添加反水印指令和内容保持指令
        const enhancedPrompt = prompt
            ? `${prompt}. IMPORTANT: KEEP THE ORIGINAL CONTENT 100% UNCHANGED. ONLY EXTEND THE BACKGROUND NATURALLY. Do not add any "AI generated", "AI", watermarks, or meta information. Keep it clean and professional.`
            : 'KEEP THE ORIGINAL CONTENT 100% UNCHANGED. ONLY EXTEND THE BACKGROUND NATURALLY. IMPORTANT: Do not add any "AI generated", "AI", watermarks, or meta information. Keep it clean and professional.';

        const router = (await import('@/lib/models/router')).modelRouter;

        // Try Alibaba first for outpainting
        const alibabaProvider = (router as any).providers.get('alibaba');
        let outpaintedUrl: string;

        if (alibabaProvider && typeof alibabaProvider.outpaint === 'function') {
            try {
                console.log('[API /outpaint] Using Alibaba for outpainting');

                // Only pass the model name if it's explicitly an Alibaba model name.
                // Otherwise, let the provider use its default high-quality outpainting model.
                const alibabaModel = (model && (model.includes('qwen') || model.includes('wanx') || model.includes('alibaba')))
                    ? model
                    : undefined;

                outpaintedUrl = await alibabaProvider.outpaint(imageUrl, targetDirection, ratio, enhancedPrompt, alibabaModel);
            } catch (alibabaError: any) {
                console.warn('[API /outpaint] Alibaba failed:', alibabaError.message);
                // Fallback to Gemini-based outpainting
                const geminiProvider = (router as any).providers.get('newcoin');
                if (!geminiProvider) throw alibabaError;
                outpaintedUrl = await geminiProvider.outpaint(imageUrl, targetDirection, ratio, enhancedPrompt);
            }
        } else {
            // Try Gemini provider
            const geminiProvider = (router as any).providers.get('newcoin');
            if (geminiProvider && typeof geminiProvider.outpaint === 'function') {
                console.log('[API /outpaint] Using Gemini for outpainting');
                outpaintedUrl = await geminiProvider.outpaint(imageUrl, targetDirection, ratio, enhancedPrompt);
            } else {
                throw new Error('No outpainting provider available');
            }
        }

        return NextResponse.json({
            success: true,
            url: outpaintedUrl,
            direction: targetDirection,
            ratio
        });
    } catch (error: any) {
        console.error('[API /outpaint] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
