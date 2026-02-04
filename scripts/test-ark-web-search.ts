import dotenv from 'dotenv'
import { VolcengineProvider } from '../lib/models/volcengine'

dotenv.config()
dotenv.config({ path: '.env.local' })

async function testArkWebSearch() {
    console.log('--- Testing Volcengine Ark Web Search ---')

    const volcengine = new VolcengineProvider()
    const query = '2025年有什么最新的设计趋势？'

    console.log(`Query: ${query}`)

    try {
        await volcengine.chatStream(
            [
                {
                    role: 'system',
                    content: '你是AI个人助手，需实现“边想边搜边答”。'
                },
                { role: 'user', content: query }
            ],
            {
                onDelta: (chunk: any) => {
                    const type = chunk.type
                    if (type === 'response.reasoning_summary_text.delta') {
                        process.stdout.write(`[Thinking] ${chunk.delta}`)
                    } else if (type === 'response.output_text.delta') {
                        process.stdout.write(chunk.delta)
                    } else if (type.includes('web_search_call')) {
                        console.log(`\n[Search] ${type}`)
                    }
                }
            }
        )
        console.log('\n--- Test Completed ---')
    } catch (error) {
        console.error('Test Failed:', error)
    }
}

testArkWebSearch()
