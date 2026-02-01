/**
 * 可灵 API 测试脚本
 * 用于验证 API 配置和基本功能
 */

import { KlingImageAPI } from '../lib/api/kling'

async function testKlingAPI() {
    console.log('🧪 开始测试可灵 API...\n')

    // 检查环境变量
    const accessKey = process.env.KLING_ACCESS_KEY
    const secretKey = process.env.KLING_SECRET_KEY

    if (!accessKey || !secretKey) {
        console.error('❌ 错误：未配置 KLING_ACCESS_KEY 或 KLING_SECRET_KEY')
        console.log('请在 .env.local 文件中配置：')
        console.log('KLING_ACCESS_KEY=your_access_key')
        console.log('KLING_SECRET_KEY=your_secret_key')
        process.exit(1)
    }

    console.log('✅ 环境变量配置正确')
    console.log(`Access Key: ${accessKey.substring(0, 10)}...`)
    console.log(`Secret Key: ${secretKey.substring(0, 10)}...\n`)

    // 初始化 API
    const kling = new KlingImageAPI(accessKey, secretKey)

    // 测试 1: 标准模型文生图
    console.log('📝 测试 1: Kling V2.1 文生图')
    try {
        const result1 = await kling.generateImage({
            model_name: 'kling-v2-1',
            prompt: '一只可爱的橘猫，坐在窗台上，阳光洒在身上，温暖的氛围',
            resolution: '1k',
            aspect_ratio: '1:1',
            n: 1,
            watermark_info: {
                enabled: false
            }
        })
        console.log('✅ 生成成功！')
        console.log('图片 URL:', result1[0])
        console.log()
    } catch (error: any) {
        console.error('❌ 生成失败:', error.message)
        console.log()
    }

    // 测试 2: Omni-Image 文生图
    console.log('📝 测试 2: Omni-Image O1 文生图（智能画面比例）')
    try {
        const result2 = await kling.generateOmniImage({
            model_name: 'kling-image-o1',
            prompt: '未来科技城市，霓虹灯闪烁，赛博朋克风格',
            resolution: '1k',
            aspect_ratio: 'auto', // 智能选择
            n: 1,
            watermark_info: {
                enabled: false
            }
        })
        console.log('✅ 生成成功！')
        console.log('图片 URL:', result2[0])
        console.log()
    } catch (error: any) {
        console.error('❌ 生成失败:', error.message)
        console.log()
    }

    console.log('🎉 测试完成！')
}

// 运行测试
testKlingAPI().catch(error => {
    console.error('💥 测试过程中发生错误:', error)
    process.exit(1)
})

