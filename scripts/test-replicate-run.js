
const fs = require('fs');
const path = require('path');
const Replicate = require('replicate');

// Load env
try {
    const envPath = path.resolve(process.cwd(), '.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/REPLICATE_API_TOKEN=(.*)/);
    if (match) {
        process.env.REPLICATE_API_TOKEN = match[1].trim();
    }
} catch (e) {
    console.error('Could not load .env.local');
}

async function test() {
    console.log('Token:', process.env.REPLICATE_API_TOKEN ? 'Found' : 'Missing');
    const replicate = new Replicate({
        auth: process.env.REPLICATE_API_TOKEN,
    });

    try {
        console.log('Testing replicate.run("qwen/qwen-image-layered")...');
        const output = await replicate.run(
            "qwen/qwen-image-layered",
            {
                input: {
                    image: "https://replicate.delivery/pbxt/OGJVQUlkQmQSozG4vxiA5NKCveSE3mAJDppBHrs1Smp2G23p/office-split.png"
                }
            }
        );
        console.log('Success!', output);
    } catch (e) {
        console.error('replicate.run failed:', e.message);
        console.error('Full error:', e);

        // Try fallback if specific error
        if (e.message.includes('version')) {
            console.log('Attempting predictions.create fallback...');
            try {
                const prediction = await replicate.predictions.create({
                    model: "qwen/qwen-image-layered",
                    input: {
                        image: "https://replicate.delivery/pbxt/OGJVQUlkQmQSozG4vxiA5NKCveSE3mAJDppBHrs1Smp2G23p/office-split.png"
                    }
                });
                console.log('Prediction created:', prediction.id);
                console.log('Status:', prediction.status);
            } catch (e2) {
                console.error('predictions.create failed:', e2.message);
            }
        }
    }
}

test();
