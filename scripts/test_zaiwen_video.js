
const apiKey = process.env.ZAIWEN_API_KEY;
const baseUrl = process.env.ZAIWEN_API_URL || 'https://back.zaiwenai.com/api/v1/ai';

async function testVideoGeneration() {
    console.log('Testing Zaiwen Video Generation...');
    console.log('API Key:', apiKey ? 'Present' : 'Missing');
    console.log('Base URL:', baseUrl);

    try {
        // Try video generations endpoint
        const response = await fetch(`${baseUrl}/videos/generations`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'Seedream-4.0', // Try with a known model name
                prompt: 'A beautiful sunset over the ocean',
                ratio: '16:9'
            })
        });

        console.log('Response Status:', response.status);
        const data = await response.json();
        console.log('Response Data:', JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error:', error.message);
    }
}

testVideoGeneration();
