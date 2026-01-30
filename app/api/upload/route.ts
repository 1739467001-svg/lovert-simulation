import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // Ensure uploads directory exists
        const uploadDir = join(process.cwd(), 'public', 'uploads');
        await mkdir(uploadDir, { recursive: true });

        const safeName = file.name.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, '-');
        const filename = `${uuidv4()}-${safeName || 'image'}`;
        const path = join(uploadDir, filename);

        await writeFile(path, buffer);
        console.log(`[API /upload] File saved to ${path}`);

        // Mirror to Alibaba OSS
        let publicUrl = `/uploads/${filename}`;
        try {
            const { ossStorage } = await import('@/lib/storage/oss');
            publicUrl = await ossStorage.upload(`uploads/${filename}`, buffer, file.type);
            console.log(`[API /upload] File mirrored to OSS: ${publicUrl}`);
        } catch (ossError) {
            console.error('[API /upload] OSS Mirror Failed:', ossError);
            // Fallback to local URL is handled by default value of publicUrl
        }

        return NextResponse.json({
            success: true,
            url: publicUrl,
            localUrl: `/uploads/${filename}`
        });
    } catch (error: any) {
        console.error('[API /upload] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
