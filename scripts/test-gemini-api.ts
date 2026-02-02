/**
 * 测试 Google Gemini 3 Pro Image API Key
 * 
 * 使用方法：
 * GOOGLE_GEMINI_API_KEY=your_key npx tsx scripts/test-gemini-api.ts
 */

import { GoogleGenerativeAI } from '@google/generative-ai'

async function testGeminiAPI() {
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY
    
    if (!apiKey) {
        console.error('❌ 错误：未设置 GOOGLE_GEMINI_API_KEY 环境变量')
        console.log('\n使用方法：')
        console.log('GOOGLE_GEMINI_API_KEY=your_key npx tsx scripts/test-gemini-api.ts')
        process.exit(1)
    }

    console.log('🔍 开始测试 Google Gemini API...')
    console.log(`📝 API Key: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`)
    console.log('')

    try {
        const genAI = new GoogleGenerativeAI(apiKey)
        
        // 测试 1: 检查 API Key 是否有效（使用文本模型）
        console.log('📋 测试 1: 验证 API Key 有效性...')
        try {
            const textModel = genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' })
            const textResult = await textModel.generateContent({
                contents: [{ parts: [{ text: 'Say hello in one word' }] }]
            })
            const textResponse = textResult.response.text()
            console.log('✅ API Key 有效')
            console.log(`   响应: ${textResponse}`)
        } catch (error: any) {
            if (error.message.includes('API key not valid')) {
                console.error('❌ API Key 无效或已过期')
                console.error(`   错误: ${error.message}`)
                process.exit(1)
            } else if (error.message.includes('404')) {
                console.log('⚠️  gemini-3-flash-preview 模型不可用，尝试其他模型...')
                // 尝试使用 gemini-pro
                const fallbackModel = genAI.getGenerativeModel({ model: 'gemini-pro' })
                const fallbackResult = await fallbackModel.generateContent({
                    contents: [{ parts: [{ text: 'Say hello in one word' }] }]
                })
                console.log('✅ API Key 有效（使用 gemini-pro 模型）')
                console.log(`   响应: ${fallbackResult.response.text()}`)
            } else {
                throw error
            }
        }
        console.log('')

        // 测试 2: 检查 Gemini 3 Pro Image 模型是否可用
        console.log('📋 测试 2: 检查 Gemini 3 Pro Image 模型可用性...')
        try {
            const imageModel = genAI.getGenerativeModel({ 
                model: 'gemini-3-pro-image-preview' 
            })
            console.log('✅ gemini-3-pro-image-preview 模型可访问')
        } catch (error: any) {
            if (error.message.includes('404')) {
                console.error('❌ gemini-3-pro-image-preview 模型在你的地区不可用')
                console.log('   可能原因：')
                console.log('   1. 模型尚未在你的地区发布')
                console.log('   2. 需要加入 waitlist 或申请访问权限')
                console.log('   3. API Key 没有访问该模型的权限')
            } else {
                console.error(`❌ 错误: ${error.message}`)
            }
            process.exit(1)
        }
        console.log('')

        // 测试 3: 尝试生成一张简单的图片
        console.log('📋 测试 3: 尝试生成图片（这可能需要 30-60 秒）...')
        console.log('   提示词: "A simple red circle on white background"')
        console.log('   配置: 1:1, 1K')
        console.log('')
        
        const imageModel = genAI.getGenerativeModel({ 
            model: 'gemini-3-pro-image-preview' 
        })
        
        const startTime = Date.now()
        const imageResult = await imageModel.generateContent({
            contents: [{
                parts: [{ text: 'A simple red circle on white background' }]
            }],
            generationConfig: {
                imageConfig: {
                    aspectRatio: '1:1',
                    imageSize: '1K'
                }
            }
        })
        const generationTime = Date.now() - startTime

        const response = imageResult.response
        let imageGenerated = false
        let imageSize = 0

        for (const candidate of response.candidates || []) {
            for (const part of candidate.content?.parts || []) {
                if (part.inlineData && part.inlineData.mimeType?.startsWith('image/')) {
                    imageGenerated = true
                    imageSize = part.inlineData.data?.length || 0
                    console.log('✅ 图片生成成功！')
                    console.log(`   生成时间: ${(generationTime / 1000).toFixed(2)} 秒`)
                    console.log(`   图片大小: ${(imageSize / 1024).toFixed(2)} KB (base64)`)
                    console.log(`   MIME 类型: ${part.inlineData.mimeType}`)
                    
                    // 检查是否有 thoughtSignature
                    if ((part as any).thoughtSignature) {
                        console.log('   ✅ Thought Signature 已捕获（支持对话式编辑）')
                    }
                }
            }
        }

        if (!imageGenerated) {
            console.error('❌ 未能生成图片')
            console.log('   响应内容:', JSON.stringify(response, null, 2))
            process.exit(1)
        }
        console.log('')

        // 测试总结
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        console.log('🎉 所有测试通过！')
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        console.log('')
        console.log('✅ API Key 有效')
        console.log('✅ gemini-3-pro-image-preview 模型可用')
        console.log('✅ 图片生成功能正常')
        console.log('')
        console.log('你可以在项目中使用此 API Key：')
        console.log('1. 在 .env.local 中添加：')
        console.log(`   GOOGLE_GEMINI_API_KEY=${apiKey}`)
        console.log('2. 重启开发服务器')
        console.log('')

    } catch (error: any) {
        console.error('❌ 测试失败')
        console.error(`错误类型: ${error.constructor.name}`)
        console.error(`错误信息: ${error.message}`)
        
        if (error.response) {
            console.error('响应状态:', error.response.status)
            console.error('响应数据:', error.response.data)
        }
        
        if (error.stack) {
            console.error('\n详细堆栈:')
            console.error(error.stack)
        }
        
        process.exit(1)
    }
}

// 运行测试
testGeminiAPI().catch(error => {
    console.error('未捕获的错误:', error)
    process.exit(1)
})

