import crypto from 'crypto';

export class AlibabaOSS {
    private bucket: string;
    private region: string;
    private accessKeyId: string;
    private accessKeySecret: string;
    private endpoint: string;

    constructor() {
        this.bucket = process.env.OSS_BUCKET || 'zx-chat-bi';
        this.region = process.env.OSS_REGION || 'oss-cn-beijing';
        this.accessKeyId = process.env.OSS_ACCESS_KEY_ID || 'LTAI5tFhdYtB38xoDYVQFPiC';
        this.accessKeySecret = process.env.OSS_ACCESS_KEY_SECRET || 'Dk3qXaFMq5iWqlp8WRcWRzZiqDS4rI';
        this.endpoint = `${this.bucket}.${this.region}.aliyuncs.com`;
    }

    /**
     * Upload a buffer or string to OSS
     */
    async upload(filename: string, content: Buffer | string, contentType: string = 'image/png'): Promise<string> {
        const date = new Date().toUTCString();
        const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);

        const resource = `/${this.bucket}/${filename}`;
        const stringToSign = [
            'PUT',
            '',
            contentType,
            date,
            resource
        ].join('\n');

        const signature = crypto.createHmac('sha1', this.accessKeySecret)
            .update(stringToSign)
            .digest('base64');

        const url = `https://${this.endpoint}/${filename}`;

        const response = await fetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': contentType,
                'Date': date,
                'Authorization': `OSS ${this.accessKeyId}:${signature}`
            },
            body: new Uint8Array(buffer)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`OSS Upload Failed: ${response.status} - ${errorText}`);
        }

        return url;
    }
}

export const ossStorage = new AlibabaOSS();
