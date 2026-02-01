/**
 * Agent 系统 V3 测试用例
 * 测试各种场景下的行为
 */

import { 
    cocoDecision, 
    analyzeIntent, 
    analyzeVision, 
    generateFinalPrompt,
    collaborativeGeneration,
    UserRequest 
} from './collaboration-v3'
import { AgentType } from './personas-v3'

// 模拟 API 密钥
const TEST_API_KEY = process.env.DASHSCOPE_API_KEY || 'test_key'

/**
 * 测试用例 1：完整提示词
 */
export async function testCompletePrompt() {
    console.log('\n=== 测试用例 1：完整提示词 ===\n')
    
    const request: UserRequest = {
        originalText: '一个现代简约风格的客厅，白色墙面，木质地板，大落地窗，自然光线，北欧风格家具，绿植点缀，4K高清，专业摄影，柔和光线，温馨氛围',
        hasImage: false
    }
    
    const decision = await cocoDecision(request)
    
    console.log('Coco 决策：')
    console.log(`  处理方式: ${decision.处理方式}`)
    console.log(`  路由到: ${decision.路由到}`)
    console.log(`  原因: ${decision.原因}`)
    
    // 验证
    if (decision.处理方式 !== '直接使用提示词') {
        console.error('❌ 错误：应该直接使用提示词')
        return false
    }
    
    if (decision.路由到 !== AgentType.LUMEN) {
        console.error('❌ 错误：应该路由到 Lumen Agent')
        return false
    }
    
    console.log('✅ 测试通过')
    return true
}

/**
 * 测试用例 2：简单需求
 */
export async function testSimpleRequest() {
    console.log('\n=== 测试用例 2：简单需求 ===\n')
    
    const request: UserRequest = {
        originalText: '设计一个春节海报，不要二维码',
        hasImage: false
    }
    
    const decision = await cocoDecision(request)
    
    console.log('Coco 决策：')
    console.log(`  处理方式: ${decision.处理方式}`)
    console.log(`  路由到: ${decision.路由到}`)
    console.log(`  原因: ${decision.原因}`)
    
    // 验证
    if (decision.处理方式 !== '需求分析') {
        console.error('❌ 错误：应该进行需求分析')
        return false
    }
    
    if (decision.路由到 !== AgentType.POSTER) {
        console.error('❌ 错误：应该路由到 Poster Agent')
        return false
    }
    
    console.log('✅ 测试通过')
    return true
}

/**
 * 测试用例 3：参考风格
 */
export async function testStyleReference() {
    console.log('\n=== 测试用例 3：参考风格 ===\n')
    
    const request: UserRequest = {
        originalText: '参考这张图的创意，设计几张春节主题的海报，不要二维码',
        hasImage: true,
        imageUrl: 'https://example.com/reference.jpg'
    }
    
    const decision = await cocoDecision(request)
    
    console.log('Coco 决策：')
    console.log(`  处理方式: ${decision.处理方式}`)
    console.log(`  路由到: ${decision.路由到}`)
    console.log(`  原因: ${decision.原因}`)
    
    // 验证
    if (decision.处理方式 !== '参考图生成') {
        console.error('❌ 错误：应该进行参考图生成')
        return false
    }
    
    if (decision.路由到 !== AgentType.POSTER) {
        console.error('❌ 错误：应该路由到 Poster Agent')
        return false
    }
    
    console.log('✅ 测试通过')
    return true
}

/**
 * 测试用例 4：精确复现
 */
export async function testExactCopy() {
    console.log('\n=== 测试用例 4：精确复现 ===\n')
    
    const request: UserRequest = {
        originalText: '照着这张图给我设计一张一模一样的',
        hasImage: true,
        imageUrl: 'https://example.com/reference.jpg'
    }
    
    const decision = await cocoDecision(request)
    
    console.log('Coco 决策：')
    console.log(`  处理方式: ${decision.处理方式}`)
    console.log(`  路由到: ${decision.路由到}`)
    console.log(`  原因: ${decision.原因}`)
    
    // 验证
    if (decision.处理方式 !== '参考图生成') {
        console.error('❌ 错误：应该进行参考图生成')
        return false
    }
    
    if (!decision.原因.includes('精确复现')) {
        console.error('❌ 错误：应该识别为精确复现')
        return false
    }
    
    console.log('✅ 测试通过')
    return true
}

/**
 * 测试用例 5：关键词路由
 */
export async function testKeywordRouting() {
    console.log('\n=== 测试用例 5：关键词路由 ===\n')
    
    const testCases = [
        { text: '设计一个海报', expected: AgentType.POSTER },
        { text: '设计一个 Logo', expected: AgentType.VIREO },
        { text: '设计一个吉祥物', expected: AgentType.IPMAN },
        { text: '设计一个场景', expected: AgentType.CAMERON },
        { text: '设计一张图片', expected: AgentType.LUMEN }
    ]
    
    let allPassed = true
    
    for (const testCase of testCases) {
        const request: UserRequest = {
            originalText: testCase.text,
            hasImage: false
        }
        
        const decision = await cocoDecision(request)
        
        console.log(`\n测试: "${testCase.text}"`)
        console.log(`  期望路由: ${testCase.expected}`)
        console.log(`  实际路由: ${decision.路由到}`)
        
        if (decision.路由到 !== testCase.expected) {
            console.error(`  ❌ 错误：路由不正确`)
            allPassed = false
        } else {
            console.log(`  ✅ 正确`)
        }
    }
    
    return allPassed
}

/**
 * 测试用例 6：提示词长度判断
 */
export async function testPromptLength() {
    console.log('\n=== 测试用例 6：提示词长度判断 ===\n')
    
    const testCases = [
        {
            text: '设计一个海报',
            expectedMode: '需求分析',
            description: '短提示词'
        },
        {
            text: '设计一个现代简约风格的海报，使用蓝色和白色作为主色调，包含公司 Logo，标题使用粗体字，副标题使用细体字，整体布局简洁大方，4K高清，专业设计',
            expectedMode: '直接使用提示词',
            description: '长提示词'
        }
    ]
    
    let allPassed = true
    
    for (const testCase of testCases) {
        const request: UserRequest = {
            originalText: testCase.text,
            hasImage: false
        }
        
        const decision = await cocoDecision(request)
        
        console.log(`\n测试: ${testCase.description}`)
        console.log(`  提示词长度: ${testCase.text.length} 字符`)
        console.log(`  期望模式: ${testCase.expectedMode}`)
        console.log(`  实际模式: ${decision.处理方式}`)
        
        if (decision.处理方式 !== testCase.expectedMode) {
            console.error(`  ❌ 错误：处理方式不正确`)
            allPassed = false
        } else {
            console.log(`  ✅ 正确`)
        }
    }
    
    return allPassed
}

/**
 * 测试用例 7：参考图关键词识别
 */
export async function testReferenceKeywords() {
    console.log('\n=== 测试用例 7：参考图关键词识别 ===\n')
    
    const testCases = [
        {
            text: '照着这张图做一张一模一样的',
            expectedType: '精确复现',
            keywords: ['一模一样', '照着']
        },
        {
            text: '参考这张图的风格设计一个海报',
            expectedType: '参考风格',
            keywords: ['参考', '风格']
        },
        {
            text: '模仿这张图的创意',
            expectedType: '参考风格',
            keywords: ['模仿', '创意']
        },
        {
            text: '完全复制这张图',
            expectedType: '精确复现',
            keywords: ['完全', '复制']
        }
    ]
    
    let allPassed = true
    
    for (const testCase of testCases) {
        const request: UserRequest = {
            originalText: testCase.text,
            hasImage: true,
            imageUrl: 'https://example.com/reference.jpg'
        }
        
        const decision = await cocoDecision(request)
        
        console.log(`\n测试: "${testCase.text}"`)
        console.log(`  关键词: ${testCase.keywords.join(', ')}`)
        console.log(`  期望类型: ${testCase.expectedType}`)
        console.log(`  决策原因: ${decision.原因}`)
        
        const isCorrect = decision.原因.includes(testCase.expectedType)
        
        if (!isCorrect) {
            console.error(`  ❌ 错误：未正确识别类型`)
            allPassed = false
        } else {
            console.log(`  ✅ 正确`)
        }
    }
    
    return allPassed
}

/**
 * 测试用例 8：最终提示词生成
 */
export async function testFinalPromptGeneration() {
    console.log('\n=== 测试用例 8：最终提示词生成 ===\n')
    
    // 场景 1：直接使用提示词
    console.log('\n场景 1：直接使用提示词')
    const request1: UserRequest = {
        originalText: '一个现代简约风格的客厅，白色墙面，木质地板',
        hasImage: false
    }
    const decision1 = await cocoDecision(request1)
    const prompt1 = generateFinalPrompt(request1, decision1)
    
    console.log(`  原始提示词: ${request1.originalText}`)
    console.log(`  最终提示词: ${prompt1}`)
    
    if (prompt1 !== request1.originalText) {
        console.error('  ❌ 错误：应该完全相同')
        return false
    }
    console.log('  ✅ 正确')
    
    // 场景 2：简单需求
    console.log('\n场景 2：简单需求')
    const request2: UserRequest = {
        originalText: '设计一个春节海报',
        hasImage: false
    }
    const decision2 = await cocoDecision(request2)
    const intentAnalysis2 = {
        需求类型: '海报',
        主题: '春节',
        明确要求: ['春节主题', '海报格式'],
        明确排除: [] as string[],
        是否需要参考图分析: false,
        需求明确度: '明确' as const
    }
    const prompt2 = generateFinalPrompt(request2, decision2, intentAnalysis2)
    
    console.log(`  最终提示词: ${prompt2}`)
    
    if (!prompt2.includes('海报') || !prompt2.includes('春节')) {
        console.error('  ❌ 错误：应该包含需求类型和主题')
        return false
    }
    console.log('  ✅ 正确')
    
    return true
}

/**
 * 运行所有测试
 */
export async function runAllTests() {
    console.log('🚀 开始运行 Agent 系统 V3 测试\n')
    console.log('=' .repeat(60))
    
    const tests = [
        { name: '完整提示词', fn: testCompletePrompt },
        { name: '简单需求', fn: testSimpleRequest },
        { name: '参考风格', fn: testStyleReference },
        { name: '精确复现', fn: testExactCopy },
        { name: '关键词路由', fn: testKeywordRouting },
        { name: '提示词长度判断', fn: testPromptLength },
        { name: '参考图关键词识别', fn: testReferenceKeywords },
        { name: '最终提示词生成', fn: testFinalPromptGeneration }
    ]
    
    const results = []
    
    for (const test of tests) {
        try {
            const passed = await test.fn()
            results.push({ name: test.name, passed })
        } catch (error: any) {
            console.error(`\n❌ 测试 "${test.name}" 抛出异常:`, error.message)
            results.push({ name: test.name, passed: false })
        }
    }
    
    console.log('\n' + '='.repeat(60))
    console.log('\n📊 测试结果汇总\n')
    
    let passedCount = 0
    let failedCount = 0
    
    for (const result of results) {
        const icon = result.passed ? '✅' : '❌'
        const status = result.passed ? '通过' : '失败'
        console.log(`${icon} ${result.name}: ${status}`)
        
        if (result.passed) {
            passedCount++
        } else {
            failedCount++
        }
    }
    
    console.log('\n' + '='.repeat(60))
    console.log(`\n总计: ${tests.length} 个测试`)
    console.log(`✅ 通过: ${passedCount}`)
    console.log(`❌ 失败: ${failedCount}`)
    console.log(`📈 通过率: ${((passedCount / tests.length) * 100).toFixed(1)}%`)
    
    if (failedCount === 0) {
        console.log('\n🎉 所有测试通过！')
    } else {
        console.log('\n⚠️  有测试失败，请检查')
    }
    
    return failedCount === 0
}

// 如果直接运行此文件，执行所有测试
if (require.main === module) {
    runAllTests()
        .then(success => {
            process.exit(success ? 0 : 1)
        })
        .catch(error => {
            console.error('测试运行失败:', error)
            process.exit(1)
        })
}

