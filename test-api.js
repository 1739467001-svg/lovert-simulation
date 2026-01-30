
async function testApi() {
    const baseUrl = process.env.NEWCOIN_API_URL || 'https://api.newcoin.tech';
    const apiKey = process.env.NEWCOIN_API_KEY;
    const modelId = process.env.NEWCOIN_MODEL_ID || 'gemini-3-pro-image-preview';
    const testImageUrl = 'https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png';

    const endpoints = [
        '/v1/images/remove-background',
        '/v1/images/remove_background',
        '/v1/images/segmentation',
        '/v1/images/segment',
        '/v1/images/edits',
        '/v1/images/edit',
        '/v1/images/rembg'
    ];

    for (const ep of endpoints) {
        console.log(`\nTesting Endpoint: ${ep}...`);
        try {
            const res = await fetch(`${baseUrl}${ep}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: modelId,
                    image: testImageUrl
                })
            });
            const data = await res.json();
            console.log(`Result ${res.status}:`, JSON.stringify(data).substring(0, 200));
        } catch (e) {
            console.log(`Failed ${ep}: ${e.message}`);
        }
    }
}

testApi();
