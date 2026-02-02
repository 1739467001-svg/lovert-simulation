/**
 * 测试 Qwen Image Max（阿里云）
 */

async function testQwenImageMax() {
    console.log('🔍 测试 Qwen Image Max...')
    console.log('')

    const accessKeyId = process.env.ALIBABA_CLOUD_ACCESS_KEY_ID
    const accessKeySecret = process.env.ALIBABA_CLOUD_ACCESS_KEY_SECRET

    if (!accessKeyId || !accessKeySecret) {
        console.error('❌ 未配置阿里云密钥')
        console.log('请在 .env.local 中配置：')
        console.log('ALIBABA_CLOUD_ACCESS_KEY_ID=your_key')
        console.log('ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_secret')
        process.exit(1)
    }

    console.log('✅ 阿里云密钥已配置')
    console.log(`   Access Key ID: ${accessKeyId.substring(0, 10)}...`)
    console.log('')

    try {
        // 使用项目中的 AlibabaProvider
        const { AlibabaProvider } = await import('../lib/models/alibaba')
        const provider = new AlibabaProvider()

        console.log('📋 生成测试图片...')
        console.log('   提示词: "一个简单的红色圆圈"')
        console.log('   模型: qwen-image-max')
        console.log('   这可能需要 10-20 秒...')
        console.log('')

        const startTime = Date.now()
        const result = await provider.generate(
            '一个简单的红色圆圈，白色背景',
            { model: 'qwen-image-max' }
        )
        const generationTime = Date.now() - startTime

        console.log('✅ 图片生成成功！')
        console.log(`   生成时间: ${(generationTime / 1000).toFixed(2)} 秒`)
        console.log(`   模型: ${result.model}`)
        console.log(`   提供商: ${result.provider}`)
        
        if (result.imageUrl) {
            console.log(`   图片 URL: ${result.imageUrl.substring(0, 50)}...`)
        }
        if (result.imageBase64) {
            console.log(`   图片大小: ${(result.imageBase64.length / 1024).toFixed(2)} KB`)
        }

        console.log('')
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        console.log('🎉 Qwen Image Max 可用！')
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        console.log('')
        console.log('你可以在项目中使用此模型：')
        console.log('1. 在模型选择器中选择 "Qwen Image Max"')
        console.log('2. 或者在代码中指定 ModelType.ALIBABA_QWEN_MAX')
        console.log('')

    } catch (error: any) {
        console.error('❌ 测试失败')
        console.error(`   错误: ${error.message}`)
        
        if (error.message.includes('InvalidAccessKeyId')) {
            console.log('\n💡 提示：Access Key ID 无效')
        } else if (error.message.includes('SignatureDoesNotMatch')) {
            console.log('\n💡 提示：Access Key Secret 不正确')
        } else if (error.message.includes('quota')) {
            console.log('\n💡 提示：配额已用完，请检查阿里云账户余额')
        }
        
        process.exit(1)
    }
}

testQwenImageMax().catch(error => {
    console.error('未捕获的错误:', error)
    process.exit(1)
})

