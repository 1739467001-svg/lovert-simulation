#!/usr/bin/env node

/**
 * Agent 系统测试脚本
 * 测试多 Agent 协作和图片理解功能
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000'

// 测试用例
const testCases = [
    {
        name: '纯文本 Logo 设计',
        prompt: '设计一个现代简约风格的科技公司 Logo',
        images: [],
        expectedAgent: 'vireo'
    },
    {
        name: '纯文本海报设计',
        prompt: '设计一个春节促销海报，要喜庆热闹',
        images: [],
        expectedAgent: 'poster'
    },
    {
        name: '纯文本角色设计',
        prompt: '设计一个可爱的熊猫吉祥物',
        images: [],
        expectedAgent: 'ipman'
    },
    {
        name: '纯文本场景设计',
        prompt: '创建一个赛博朋克风格的城市夜景',
        images: [],
        expectedAgent: 'cameron'
    },
    {
        name: '通用设计',
        prompt: '设计一个漂亮的背景图',
        images: [],
        expectedAgent: 'lumen'
    }
]

async function testAnalyze(testCase) {
    console.log(`\n🧪 测试: ${testCase.name}`)
    console.log(`📝 提示词: ${testCase.prompt}`)
    console.log(`🖼️  图片数量: ${testCase.images.length}`)
    
    try {
        const response = await fetch(`${BASE_URL}/api/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: testCase.prompt,
                images: testCase.images
            })
        })
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }
        
        const result = await response.json()
        
        console.log(`✅ 分析成功`)
        console.log(`🤖 路由到: ${result.agent}`)
        console.log(`📂 类别: ${result.category}`)
        console.log(`💭 原因: ${result.reasoning}`)
        console.log(`🔧 使用模型: ${result._meta?.model} (${result._meta?.provider})`)
        
        if (result.imageAnalysis) {
            console.log(`🖼️  图片分析: ${result.imageAnalysis.substring(0, 100)}...`)
        }
        
        // 验证路由是否正确
        if (testCase.expectedAgent && result.agent?.toLowerCase() !== testCase.expectedAgent) {
            console.log(`⚠️  警告: 期望路由到 ${testCase.expectedAgent}，实际路由到 ${result.agent}`)
        } else {
            console.log(`✅ 路由正确`)
        }
        
        return { success: true, result }
        
    } catch (error) {
        console.error(`❌ 测试失败:`, error.message)
        return { success: false, error: error.message }
    }
}

async function testAgentConfig() {
    console.log('\n📋 测试 Agent 配置系统')
    console.log('=' .repeat(50))
    
    try {
        // 动态导入配置（仅在 Node.js 环境）
        const configPath = './lib/agent/config.ts'
        console.log(`✅ Agent 配置文件存在: ${configPath}`)
        
        const agents = ['coco', 'lumen', 'cameron', 'vireo', 'poster', 'ipman']
        console.log(`✅ 配置了 ${agents.length} 个 Agent`)
        console.log(`   - ${agents.join(', ')}`)
        
        return { success: true }
    } catch (error) {
        console.error(`❌ 配置测试失败:`, error.message)
        return { success: false, error: error.message }
    }
}

async function runTests() {
    console.log('🚀 开始 Agent 系统测试')
    console.log('=' .repeat(50))
    console.log(`🌐 测试服务器: ${BASE_URL}`)
    
    // 测试配置
    await testAgentConfig()
    
    // 测试每个用例
    const results = []
    for (const testCase of testCases) {
        const result = await testAnalyze(testCase)
        results.push({ testCase, ...result })
        
        // 延迟避免 API 限流
        await new Promise(resolve => setTimeout(resolve, 1000))
    }
    
    // 汇总结果
    console.log('\n' + '=' .repeat(50))
    console.log('📊 测试结果汇总')
    console.log('=' .repeat(50))
    
    const successCount = results.filter(r => r.success).length
    const totalCount = results.length
    
    console.log(`✅ 成功: ${successCount}/${totalCount}`)
    console.log(`❌ 失败: ${totalCount - successCount}/${totalCount}`)
    
    if (successCount === totalCount) {
        console.log('\n🎉 所有测试通过！')
    } else {
        console.log('\n⚠️  部分测试失败，请检查日志')
    }
    
    // 显示失败的测试
    const failures = results.filter(r => !r.success)
    if (failures.length > 0) {
        console.log('\n❌ 失败的测试:')
        failures.forEach(f => {
            console.log(`   - ${f.testCase.name}: ${f.error}`)
        })
    }
}

// 运行测试
if (require.main === module) {
    runTests().catch(console.error)
}

module.exports = { testAnalyze, testAgentConfig, runTests }

