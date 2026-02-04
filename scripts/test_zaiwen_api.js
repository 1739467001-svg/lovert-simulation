const https = require('https');

const API_KEY = 'sk-3ec5ec9ba4f7a965ab3343d62ee72fdafdea8ec312c2f5144d1fe5874493f6e7';
const MODEL_NAME = 'gpt-4o';
const API_URL = 'https://back.zaiwenai.com/api/v1/ai/chat/completions';

async function testNonStreaming() {
    console.log('--- Testing Non-Streaming Request ---');
    const data = JSON.stringify({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: '你好，请简单介绍一下你自己。' }],
        stream: false
    });

    const options = {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_KEY}`,
            'Content-Type': 'application/json'
        }
    };

    return new Promise((resolve, reject) => {
        const req = https.request(API_URL, options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    console.log('Response:', JSON.parse(body));
                    resolve();
                } else {
                    console.error(`Error: ${res.statusCode}`, body);
                    reject(new Error(`Status: ${res.statusCode}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(data);
        req.end();
    });
}

async function testStreaming() {
    console.log('\n--- Testing Streaming (SSE) Request ---');
    const data = JSON.stringify({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: '请用流式响应给我讲一个短故事。' }],
        stream: true
    });

    const options = {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_KEY}`,
            'Content-Type': 'application/json'
        }
    };

    return new Promise((resolve, reject) => {
        const req = https.request(API_URL, options, (res) => {
            console.log('Stream started:');
            res.on('data', (chunk) => {
                const lines = chunk.toString().split('\n');
                for (const line of lines) {
                    if (line.trim() === '') continue;
                    if (line.startsWith('data: ')) {
                        const message = line.replace(/^data: /, '');
                        if (message === '[DONE]') {
                            console.log('\nStream completed.');
                            resolve();
                        } else {
                            try {
                                const json = JSON.parse(message);
                                const content = json.choices[0]?.delta?.content || '';
                                process.stdout.write(content);
                            } catch (e) {
                                // console.error('Error parsing JSON:', message);
                            }
                        }
                    }
                }
            });

            res.on('end', () => {
                console.log('\nConnection closed.');
                resolve();
            });
        });

        req.on('error', (e) => reject(e));
        req.write(data);
        req.end();
    });
}

async function main() {
    try {
        await testNonStreaming();
        await testStreaming();
    } catch (error) {
        console.error('Test failed:', error);
    }
}

main();
