/**
 * 测试 Antigravity 代理服务
 * 
 * 使用方法：
 * npx tsx scripts/test-antigravity.ts
 */

async function testAntigravity() {
    console.log('🔍 开始测试 Antigravity 代理服务...')
    console.log('')

    const proxyUrl = 'http://127.0.0.1:8045'
    const apiKey = 'sk-614e68928e1e455381f4d1bfdb5c79fb'

    // 测试 1: 检查代理服务是否运行
    console.log('📋 测试 1: 检查代理服务是否运行...')
    console.log(`   代理地址: ${proxyUrl}`)
    
    try {
        const healthCheck = await fetch(`${proxyUrl}/health`, {
            method: 'GET',
            signal: AbortSignal.timeout(5000)
        }).catch(() => null)

        if (!healthCheck) {
            console.log('⚠️  无法连接到代理服务（这可能是正常的，某些代理不提供 /health 端点）')
        } else {
            console.log('✅ 代理服务正在运行')
            console.log(`   状态: ${healthCheck.status}`)
        }
    } catch (error: any) {
        console.log('⚠️  健康检查失败（继续测试实际 API）')
    }
    console.log('')

    // 测试 2: 测试文本生成（使用 OpenAI 兼容格式）
    console.log('📋 测试 2: 测试文本生成（gemini-3-flash）...')
    console.log(`   API Key: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`)
    
    try {
        const response = await fetch(`${proxyUrl}/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gemini-3-flash',
                messages: [
                    { role: 'user', content: 'Say hello in one word' }
                ],
                max_tokens: 10
            }),
            signal: AbortSignal.timeout(30000)
        })

        if (!response.ok) {
            const errorText = await response.text()
            console.error('❌ API 请求失败')
            console.error(`   状态码: ${response.status}`)
            console.error(`   错误信息: ${errorText}`)
            
            if (response.status === 404) {
                console.log('\n💡 提示：')
                console.log('   1. 确保 Antigravity 代理服务正在运行')
                console.log('   2. 检查代理地址是否正确（127.0.0.1:8045）')
                console.log('   3. 确认代理服务支持 /v1/chat/completions 端点')
            } else if (response.status === 401 || response.status === 403) {
                console.log('\n💡 提示：')
                console.log('   1. 检查 API Key 是否正确')
                console.log('   2. 确认 API Key 是否已激活')
            }
            
            process.exit(1)
        }

        const data = await response.json()
        const textResponse = data.choices?.[0]?.message?.content || data.choices?.[0]?.text
        
        console.log('✅ 文本生成成功')
        console.log(`   响应: ${textResponse}`)
        console.log(`   模型: ${data.model || 'gemini-3-flash'}`)
        console.log(`   用量: ${JSON.stringify(data.usage || {})}`)
    } catch (error: any) {
        if (error.name === 'AbortError' || error.name === 'TimeoutError') {
            console.error('❌ 请求超时（30秒）')
            console.log('\n💡 可能的原因：')
            console.log('   1. 代理服务未运行')
            console.log('   2. 网络连接问题')
            console.log('   3. 代理服务响应缓慢')
        } else {
            console.error('❌ 请求失败')
            console.error(`   错误: ${error.message}`)
        }
        process.exit(1)
    }
    console.log('')

    // 测试 3: 测试图片生成（如果支持）
    console.log('📋 测试 3: 测试图片生成（gemini-3-pro-image-preview）...')
    console.log('   提示词: "A simple red circle"')
    console.log('   这可能需要 30-60 秒...')
    console.log('')
    
    try {
        // 尝试使用 Google Gemini 原生格式
        const imageResponse = await fetch(`${proxyUrl}/v1beta/models/gemini-3-pro-image-preview:generateContent`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: 'A simple red circle on white background' }]
                }],
                generationConfig: {
                    imageConfig: {
                        aspectRatio: '1:1',
                        imageSize: '1K'
                    }
                }
            }),
            signal: AbortSignal.timeout(90000)
        })

        if (!imageResponse.ok) {
            const errorText = await imageResponse.text()
            console.log('⚠️  图片生成失败（可能不支持此端点）')
            console.log(`   状态码: ${imageResponse.status}`)
            console.log(`   错误: ${errorText.substring(0, 200)}`)
            
            if (imageResponse.status === 404) {
                console.log('\n💡 提示：')
                console.log('   Antigravity 代理可能不支持图片生成端点')
                console.log('   你可以使用其他已配置的模型：')
                console.log('   - Qwen Image Max (Alibaba)')
                console.log('   - Doubao Seedream (Volcengine)')
            }
        } else {
            const imageData = await imageResponse.json()
            let imageGenerated = false

            for (const candidate of imageData.candidates || []) {
                for (const part of candidate.content?.parts || []) {
                    if (part.inlineData && part.inlineData.mimeType?.startsWith('image/')) {
                        imageGenerated = true
                        const imageSize = part.inlineData.data?.length || 0
                        console.log('✅ 图片生成成功！')
                        console.log(`   图片大小: ${(imageSize / 1024).toFixed(2)} KB (base64)`)
                        console.log(`   MIME 类型: ${part.inlineData.mimeType}`)
                    }
                }
            }

            if (!imageGenerated) {
                console.log('⚠️  响应中未找到图片数据')
            }
        }
    } catch (error: any) {
        if (error.name === 'AbortError' || error.name === 'TimeoutError') {
            console.log('⚠️  图片生成超时（90秒）')
        } else {
            console.log('⚠️  图片生成测试失败')
            console.log(`   错误: ${error.message}`)
        }
    }
    console.log('')

    // 测试总结
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('📊 测试总结')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('')
    console.log('✅ Antigravity 代理服务可用')
    console.log('✅ 文本生成功能正常')
    console.log('')
    console.log('📝 配置建议：')
    console.log('')
    console.log('在 .env.local 中添加：')
    console.log('```')
    console.log('# Antigravity 代理配置')
    console.log('NEWCOIN_API_KEY=sk-614e68928e1e455381f4d1bfdb5c79fb')
    console.log('NEWCOIN_API_URL=http://127.0.0.1:8045')
    console.log('NEWCOIN_MODEL_ID=gemini-3-flash')
    console.log('```')
    console.log('')
    console.log('⚠️  注意：')
    console.log('1. 确保 Antigravity 代理服务始终运行')
    console.log('2. 如果图片生成不可用，使用 Qwen Image Max 或 Doubao Seedream')
    console.log('3. 代理服务重启后需要重启你的应用')
    console.log('')
}

// 运行测试
testAntigravity().catch(error => {
    console.error('未捕获的错误:', error)
    process.exit(1)
})

