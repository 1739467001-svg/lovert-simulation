/**
 * 测试 Kling API JWT Token 生成
 */

const crypto = require('crypto')

// 从环境变量读取密钥
require('dotenv').config({ path: '.env.local' })

const accessKey = process.env.KLING_ACCESS_KEY
const secretKey = process.env.KLING_SECRET_KEY

if (!accessKey || !secretKey) {
    console.error('❌ 错误: 未配置 KLING_ACCESS_KEY 或 KLING_SECRET_KEY')
    console.error('请在 .env.local 文件中配置这些环境变量')
    process.exit(1)
}

console.log('✅ 环境变量已配置')
console.log('Access Key:', accessKey.substring(0, 8) + '...')
console.log('Secret Key:', secretKey.substring(0, 8) + '...')
console.log('')

/**
 * 生成 JWT Token
 */
function generateJWTToken(ak, sk) {
    // JWT Header
    const header = {
        alg: 'HS256',
        typ: 'JWT'
    }

    // JWT Payload
    const now = Math.floor(Date.now() / 1000)
    const payload = {
        iss: ak,           // 签发者：Access Key
        exp: now + 1800,   // 过期时间：当前时间 + 30分钟
        nbf: now - 5       // 生效时间：当前时间 - 5秒
    }

    // Base64 URL 编码
    const base64UrlEncode = (obj) => {
        const json = JSON.stringify(obj)
        const base64 = Buffer.from(json).toString('base64')
        return base64
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '')
    }

    // 生成签名
    const encodedHeader = base64UrlEncode(header)
    const encodedPayload = base64UrlEncode(payload)
    const signatureInput = `${encodedHeader}.${encodedPayload}`

    // 使用 HMAC SHA256 生成签名
    const signature = crypto
        .createHmac('sha256', sk)
        .update(signatureInput)
        .digest('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '')

    // 组装 JWT Token
    return `${encodedHeader}.${encodedPayload}.${signature}`
}

// 生成 JWT Token
const jwtToken = generateJWTToken(accessKey, secretKey)

console.log('🔑 生成的 JWT Token:')
console.log(jwtToken)
console.log('')

// 解析 Token 各部分
const [header, payload, signature] = jwtToken.split('.')

console.log('📋 Token 结构:')
console.log('Header:', header)
console.log('Payload:', payload)
console.log('Signature:', signature)
console.log('')

// 解码 Header 和 Payload
const decodeBase64Url = (str) => {
    const base64 = str
        .replace(/-/g, '+')
        .replace(/_/g, '/')
    const padding = '='.repeat((4 - base64.length % 4) % 4)
    return Buffer.from(base64 + padding, 'base64').toString('utf8')
}

console.log('🔍 解码后的内容:')
console.log('Header:', JSON.parse(decodeBase64Url(header)))
console.log('Payload:', JSON.parse(decodeBase64Url(payload)))
console.log('')

// 测试 API 调用
async function testKlingAPI() {
    console.log('🧪 测试 Kling API 调用...')
    console.log('')

    const apiUrl = 'https://api-beijing.klingai.com/v1/images/generations'
    
    const requestBody = {
        model_name: 'kling-v2-1',
        prompt: '一只可爱的小猫',
        aspect_ratio: '1:1',
        n: 1,
        watermark_info: {
            enabled: false
        }
    }

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${jwtToken}`
            },
            body: JSON.stringify(requestBody)
        })

        console.log('📡 响应状态:', response.status, response.statusText)
        
        const responseText = await response.text()
        console.log('📄 响应内容:', responseText)
        console.log('')

        if (response.ok) {
            const result = JSON.parse(responseText)
            console.log('✅ API 调用成功！')
            console.log('任务 ID:', result.data?.task_id)
            console.log('任务状态:', result.data?.task_status)
        } else {
            console.error('❌ API 调用失败')
            try {
                const error = JSON.parse(responseText)
                console.error('错误码:', error.code)
                console.error('错误信息:', error.message)
            } catch (e) {
                console.error('无法解析错误响应')
            }
        }
    } catch (error) {
        console.error('❌ 请求失败:', error.message)
    }
}

// 运行测试
testKlingAPI()

