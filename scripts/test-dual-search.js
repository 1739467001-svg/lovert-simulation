/**
 * 双模式搜索功能测试脚本
 * 
 * 使用方法：
 * 1. 确保环境变量已配置（ARK_API_KEY 必需，BING_SEARCH_API_KEY 可选）
 * 2. 启动开发服务器：npm run dev
 * 3. 运行测试：node scripts/test-dual-search.js
 */

const BASE_URL = 'http://localhost:3000'

async function testDualModeSearch() {
    console.log('🧪 开始测试双模式搜索功能...\n')

    // 测试 1：自动模式（优先 Bing，失败则 Doubao）
    console.log('📝 测试 1: 自动模式搜索')
    try {
        const response = await fetch(`${BASE_URL}/api/search/dual-mode`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: '科技感海报设计',
                mode: 'auto',
                limit: 3
            })
        })
        const data = await response.json()
        console.log(`✅ 成功 - 使用模式: ${data.mode}`)
        console.log(`   来源: ${data.source}`)
        console.log(`   结果数量: ${data.results?.length || 0}`)
        if (data.fallback) {
            console.log(`   ⚠️  已降级到备用搜索`)
        }
    } catch (error) {
        console.log(`❌ 失败: ${error.message}`)
    }
    console.log('')

    // 测试 2：Bing 模式
    console.log('📝 测试 2: Bing Search 模式')
    try {
        const response = await fetch(`${BASE_URL}/api/search/dual-mode`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: '蓝色海景',
                mode: 'bing',
                limit: 3
            })
        })
        const data = await response.json()
        if (data.success) {
            console.log(`✅ 成功 - 找到 ${data.results.length} 张图片`)
        } else {
            console.log(`⚠️  Bing Search 不可用: ${data.error}`)
        }
    } catch (error) {
        console.log(`❌ 失败: ${error.message}`)
    }
    console.log('')

    // 测试 3：Doubao 模式
    console.log('📝 测试 3: Doubao 向量搜索模式')
    try {
        const response = await fetch(`${BASE_URL}/api/search/dual-mode`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: '现代简约设计',
                mode: 'doubao',
                limit: 3
            })
        })
        const data = await response.json()
        if (data.success) {
            console.log(`✅ 成功 - 找到 ${data.results.length} 张图片`)
        } else {
            console.log(`❌ 失败: ${data.error}`)
        }
    } catch (error) {
        console.log(`❌ 失败: ${error.message}`)
    }
    console.log('')

    // 测试 4：向量库管理
    console.log('📝 测试 4: 向量库管理')
    
    // 4.1 添加图片到向量库
    console.log('   4.1 添加图片到向量库')
    try {
        const response = await fetch(`${BASE_URL}/api/search/vector-store`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                imageUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926',
                title: '科技感背景',
                description: '蓝色科技风格的抽象背景',
                tags: ['科技', '蓝色', '抽象']
            })
        })
        const data = await response.json()
        if (data.success) {
            console.log(`   ✅ 成功添加 - ID: ${data.id}`)
            console.log(`   向量库总数: ${data.totalItems}`)
        } else {
            console.log(`   ❌ 失败: ${data.error}`)
        }
    } catch (error) {
        console.log(`   ❌ 失败: ${error.message}`)
    }

    // 4.2 搜索向量库
    console.log('   4.2 搜索向量库')
    try {
        const response = await fetch(`${BASE_URL}/api/search/vector-store?query=科技背景&limit=3`)
        const data = await response.json()
        if (data.success) {
            console.log(`   ✅ 成功 - 找到 ${data.results.length} 个相似图片`)
            if (data.results.length > 0) {
                console.log(`   最相似图片相似度: ${data.results[0].similarity.toFixed(4)}`)
            }
        } else {
            console.log(`   ⚠️  ${data.message || data.error}`)
        }
    } catch (error) {
        console.log(`   ❌ 失败: ${error.message}`)
    }
    console.log('')

    console.log('🎉 测试完成！\n')
    console.log('📊 总结：')
    console.log('   - 自动模式：支持智能降级')
    console.log('   - Bing Search：需要配置 BING_SEARCH_API_KEY')
    console.log('   - Doubao 向量搜索：需要配置 ARK_API_KEY')
    console.log('   - 向量库：支持添加和搜索图片')
}

// 运行测试
testDualModeSearch().catch(console.error)

