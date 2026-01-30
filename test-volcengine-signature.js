const crypto = require('crypto');

// 配置
const accessKeyId = 'AKLTZTg3N2RjNjEyNTIyNGVlYmE5N2VkN2Y2NzRiYTAwZDE';
const secretAccessKey = 'WWpBME5qUXhaakV6WVRNek5HUmpNR0ZsTlRWbE16Y3haVE0yTm1GaFltWQ==';
const imageUrl = 'https://zx-chat-bi.oss-cn-beijing.aliyuncs.com/uploads/96cf99c1-1573-4322-903e-71384965f889-1-(2).jpg';

// 生成签名
function generateSignature(method, path, query, headers, body, timestamp) {
    // 1. 构建 Canonical Request
    const canonicalHeaders = Object.keys(headers)
        .sort()
        .map(key => `${key.toLowerCase()}:${headers[key].trim()}`)
        .join('\n');
    
    const signedHeaders = Object.keys(headers)
        .sort()
        .map(key => key.toLowerCase())
        .join(';');

    const hashedPayload = crypto.createHash('sha256').update(body).digest('hex');

    const canonicalRequest = [
        method,
        path,
        query,
        canonicalHeaders,
        '',
        signedHeaders,
        hashedPayload
    ].join('\n');

    console.log('=== Canonical Request ===');
    console.log(canonicalRequest);
    console.log('');

    // 2. 构建 String to Sign
    const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex');
    const shortDate = timestamp.split('T')[0];
    const credentialScope = `${shortDate}/cn-north-1/cv/request`;
    
    const stringToSign = [
        'HMAC-SHA256',
        timestamp,
        credentialScope,
        hashedCanonicalRequest
    ].join('\n');

    console.log('=== String to Sign ===');
    console.log(stringToSign);
    console.log('');

    // 3. 计算签名
    const kDate = crypto.createHmac('sha256', secretAccessKey).update(shortDate).digest();
    const kRegion = crypto.createHmac('sha256', kDate).update('cn-north-1').digest();
    const kService = crypto.createHmac('sha256', kRegion).update('cv').digest();
    const kSigning = crypto.createHmac('sha256', kService).update('request').digest();
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    return signature;
}

// 测试 API 调用
async function testVolcengineAPI() {
    const baseUrl = 'https://visual.volcengineapi.com';
    const path = '/';
    const query = 'Action=CVProcess&Version=2022-08-31';
    
    const requestBody = {
        image_urls: [imageUrl],
        req_key: 'entity_seg',
        return_url: true,
        max_entity: 20,
        return_format: 1,
        refine_mask: 1
    };

    const body = JSON.stringify(requestBody);
    const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z';
    
    const headers = {
        'Content-Type': 'application/json',
        'Host': 'visual.volcengineapi.com',
        'X-Date': timestamp
    };

    const signature = generateSignature('POST', path, query, headers, body, timestamp);
    const shortDate = timestamp.split('T')[0];
    const signedHeaders = Object.keys(headers)
        .sort()
        .map(key => key.toLowerCase())
        .join(';');

    const authorization = `HMAC-SHA256 Credential=${accessKeyId}/${shortDate}/cn-north-1/cv/request, SignedHeaders=${signedHeaders}, Signature=${signature}`;
    
    headers['Authorization'] = authorization;

    console.log('=== Request Info ===');
    console.log('URL:', `${baseUrl}?${query}`);
    console.log('Timestamp:', timestamp);
    console.log('Authorization:', authorization);
    console.log('');

    try {
        const response = await fetch(`${baseUrl}?${query}`, {
            method: 'POST',
            headers: headers,
            body: body
        });

        console.log('=== Response ===');
        console.log('Status:', response.status, response.statusText);
        
        const responseText = await response.text();
        console.log('Body:', responseText);
        
        if (response.ok) {
            const result = JSON.parse(responseText);
            console.log('\n✅ API 调用成功！');
            console.log('返回数据:', JSON.stringify(result, null, 2));
        } else {
            console.log('\n❌ API 调用失败');
        }
    } catch (error) {
        console.error('❌ 请求错误:', error.message);
    }
}

testVolcengineAPI();

