/**
 * 重新设计的多 Agent 协作系统
 * 核心：精确理解，不要猜测
 */

import { AgentType, AGENT_PERSONAS } from './personas-v3'

export interface UserRequest {
    originalText: string        // 用户原始输入
    hasImage: boolean          // 是否有参考图
    imageUrl?: string          // 参考图 URL
}

export interface IntentAnalysis {
    需求类型: string           // 海报/Logo/图标/场景/其他
    主题: string               // 具体主题
    明确要求: string[]         // 用户明确说的要求
    明确排除: string[]         // 用户明确说不要的
    是否需要参考图分析: boolean
    需求明确度: '明确' | '模糊' | '矛盾'
    建议?: string              // 如果需求不明确的建议
}

export interface VisionAnalysis {
    分析类型: '精确复现' | '参考风格'
    图片类型: string
    精确复现?: {
        具体内容: string
        布局结构: string
        色彩: string
        字体: string
        所有元素: string[]
    }
    如果是参考风格?: {
        核心创意手法: string
        视觉结构: {
            构图方式: string
            视觉层次: string
            元素排列: string
            视角: string
        }
        色彩方案: {
            主色调: string
            辅助色: string
            色彩搭配: string
            色彩情绪: string
        }
        核心元素: {
            主要元素: string
            元素组合: string
            元素风格: string
        }
        细节特征: {
            光影效果: string
            材质质感: string
            装饰细节: string
        }
        整体感觉: {
            视觉风格: string
            情绪氛围: string
            目标受众: string
        }
    }
}

export interface CocoDecision {
    处理方式: '直接使用提示词' | '需求分析' | '参考图生成'
    路由到: AgentType
    原因: string
}

/**
 * Coco Agent 决策逻辑
 * 遵循 Coco 的基本规则和转交指令
 */
export async function cocoDecision(request: UserRequest): Promise<CocoDecision> {
    const text = request.originalText
    const textLength = text.length
    
    // 检查视频数量限制（规则 g）
    const videoCountMatch = text.match(/(\d+)\s*个?\s*视频/)
    if (videoCountMatch) {
        const count = parseInt(videoCountMatch[1])
        if (count > 10) {
            throw new Error('非常抱歉，每个请求最多只能生成 10 个视频。请减少视频数量后重试。')
        }
    }
    
    // 判断 A：用户提供了完整的图片生成提示词
    const hasDetailedDescription = textLength > 100
    const hasProfessionalTerms = /风格|色彩|构图|光线|材质|渲染|4K|高清|专业/.test(text)
    const hasSceneDescription = /场景|环境|背景|前景|中景|远景/.test(text)
    
    if (hasDetailedDescription && (hasProfessionalTerms || hasSceneDescription)) {
        // 用户提供了完整提示词，直接使用
        const targetAgent = routeByKeywords(text)
        return {
            处理方式: '直接使用提示词',
            路由到: targetAgent,
            原因: '用户提供了完整的图片生成提示词，直接使用，不做任何修改'
        }
    }
    
    // 判断 B：用户要求参考图片生成
    if (request.hasImage) {
        const isExactCopy = /一模一样|照着|完全一样|精确|复制|复刻/.test(text)
        const isStyleReference = /参考|模仿|学习|借鉴|风格|创意|手法/.test(text)
        
        if (isExactCopy || isStyleReference) {
            const targetAgent = routeByKeywords(text)
            return {
                处理方式: '参考图生成',
                路由到: targetAgent,
                原因: isExactCopy 
                    ? '用户要求精确复现参考图，需要 Vision Agent 详细分析所有细节'
                    : '用户要求参考图片风格，需要 Vision Agent 分析风格和手法。注意：不猜测图像内容，仅将图像作为参考'
            }
        }
    }
    
    // 判断 C：简单需求描述
    const targetAgent = routeByKeywords(text)
    return {
        处理方式: '需求分析',
        路由到: targetAgent,
        原因: '用户提供了简单需求描述，需要 Intent Agent 理解具体需求'
    }
}

/**
 * 根据关键词路由到专家 Agent
 * 遵循 Coco 的转交指令
 */
function routeByKeywords(text: string): AgentType {
    // 检查视频数量限制
    const videoCountMatch = text.match(/(\d+)\s*个?\s*视频/)
    if (videoCountMatch) {
        const count = parseInt(videoCountMatch[1])
        if (count > 10) {
            throw new Error('每个请求最多只能生成 10 个视频。请减少视频数量后重试。')
        }
    }
    
    // e. 当用户需要创建海报时，转交给 Poster Agent
    if (/海报|宣传图|促销|广告/.test(text)) {
        return AgentType.POSTER
    }
    
    // d. 当用户需要创建视觉识别设计，包括 Logo 设计、品牌设计等时，转交给 Vireo Agent
    if (/Logo|标志|品牌|VI|视觉识别|视觉设计/.test(text)) {
        return AgentType.VIREO
    }
    
    // f. 当用户需要创建 IP 角色设计时，转交给 IPMan Agent
    if (/角色|吉祥物|IP|卡通形象|IP角色/.test(text)) {
        return AgentType.IPMAN
    }
    
    // b. 当用户需要创建专业故事板，包括视频、背景音乐、配音和故事板 HTML 时，转交给 Cameron Agent
    // c. 当用户提及故事板、故事叙述顺序、剧本和故事板、场景分解、镜头顺序、电影化序列、视觉叙事、
    //    逐帧规划、场景规划、镜头规划、镜头分解、情景创建，或相关术语如场景可视化、镜头构图或视觉故事讲述时
    if (/故事板|故事叙述|剧本|场景分解|镜头顺序|电影化序列|视觉叙事|逐帧规划|场景规划|镜头规划|镜头分解|情景创建|场景可视化|镜头构图|视觉故事|分镜|视频/.test(text)) {
        return AgentType.CAMERON
    }
    
    // a. 当用户需要创建图像，或创建通用视频时，转交给 Lumen Agent
    // 默认路由到通用 Agent
    return AgentType.LUMEN
}

/**
 * Intent Agent 分析用户需求
 */
export async function analyzeIntent(
    request: UserRequest,
    apiKey: string
): Promise<IntentAnalysis> {
    const systemPrompt = AGENT_PERSONAS[AgentType.INTENT].systemPrompt
    
    const userPrompt = `
用户需求：${request.originalText}
是否有参考图：${request.hasImage ? '是' : '否'}

请按照标准格式分析用户需求。
`
    
    // 调用 AI API 分析
    const response = await callAI(systemPrompt, userPrompt, apiKey)
    
    try {
        return JSON.parse(response)
    } catch (error) {
        // 如果解析失败，返回默认分析
        return {
            需求类型: '未知',
            主题: '未知',
            明确要求: [],
            明确排除: [],
            是否需要参考图分析: request.hasImage,
            需求明确度: '模糊',
            建议: '无法准确理解需求，建议用户提供更多信息'
        }
    }
}

/**
 * Vision Agent 分析参考图片
 */
export async function analyzeVision(
    request: UserRequest,
    intentAnalysis: IntentAnalysis,
    apiKey: string
): Promise<VisionAnalysis> {
    if (!request.hasImage || !request.imageUrl) {
        throw new Error('没有参考图片')
    }
    
    const systemPrompt = AGENT_PERSONAS[AgentType.VISION].systemPrompt
    
    // 判断用户要求
    const text = request.originalText
    const isExactCopy = /一模一样|照着|完全一样|精确|复制|复刻/.test(text)
    
    const userPrompt = `
用户需求：${request.originalText}
用户要求：${isExactCopy ? '精确复现' : '参考风格 - 只分析创意手法，不分析具体内容'}

需求分析：
- 需求类型：${intentAnalysis.需求类型}
- 主题：${intentAnalysis.主题}
- 明确要求：${intentAnalysis.明确要求.join('、')}
- 明确排除：${intentAnalysis.明确排除.join('、')}

⚠️ 重要：用户要求"参考风格"，这意味着：
- ✅ 只分析"如何表现"（创意手法、视觉结构、表现方式）
- ❌ 不要分析"表现什么"（具体主题、具体元素、文字内容）

请深度分析参考图片的**创意手法**，特别注意：

1. 核心创意手法：使用了什么独特的**表现手法**？
   ✅ 正确："将微缩场景嵌入立体容器中，容器从上到下排列，形成多层次空间感"
   ❌ 错误："日历纸片作为视觉载体，微型人物场景嵌入日期卡片" ← 不要说具体是什么
   
2. 视觉结构：构图方式、视觉层次、元素排列、视角
   ✅ 正确："竖版构图，主要元素从上到下排列，俯视视角"
   ❌ 错误："日历卡片从上到下排列" ← 不要说具体元素
   
3. 色彩方案：主色调、辅助色、色彩搭配、色彩情绪（用通用词汇）
   ✅ 正确："暖色调为主（橙黄色系），柔和的色彩过渡，营造温馨氛围"
   ❌ 错误："母亲节主题的粉色调" ← 不要提参考图的具体主题
   
4. 核心元素：元素类型、元素组合、元素风格（用抽象词汇）
   ✅ 正确："立体容器 + 内部微缩场景 + 装饰元素，容器采用 3D 建模"
   ❌ 错误："日历卡片 + 母亲节场景" ← 不要说具体是什么
   
5. 细节特征：光影效果、材质质感、装饰细节
   ✅ 正确："柔和的光影，从上方打光，表面有装饰细节"
   
6. 整体感觉：视觉风格、情绪氛围、目标受众（用通用词汇）
   ✅ 正确："现代风格，温馨亲切的情绪氛围，适合家庭受众"
   ❌ 错误："母亲节主题的温馨风格" ← 不要提参考图的具体主题

⚠️ 关键原则：
- 用"容器"而不是"红包"、"日历"、"卡片"
- 用"微缩场景"而不是"春节场景"、"母亲节场景"
- 用"装饰元素"而不是"福字"、"灯笼"、"二维码"
- 用"暖色调"而不是"春节红色"、"母亲节粉色"
- 用"温馨氛围"而不是"春节喜庆"、"母亲节温情"

请按照标准格式输出 JSON，确保每个字段都用抽象的、通用的词汇描述手法，不要用具体的、特定的词汇描述内容。
`
    
    // 调用 Vision AI API 分析图片
    const response = await callVisionAI(systemPrompt, userPrompt, request.imageUrl, apiKey)
    
    try {
        return JSON.parse(response)
    } catch (error) {
        // 如果解析失败，返回默认分析
        return {
            分析类型: '参考风格',
            图片类型: '未知',
            如果是参考风格: {
                核心创意手法: '无法分析',
                视觉结构: {
                    构图方式: '无法分析',
                    视觉层次: '无法分析',
                    元素排列: '无法分析',
                    视角: '无法分析'
                },
                色彩方案: {
                    主色调: '无法分析',
                    辅助色: '无法分析',
                    色彩搭配: '无法分析',
                    色彩情绪: '无法分析'
                },
                核心元素: {
                    主要元素: '无法分析',
                    元素组合: '无法分析',
                    元素风格: '无法分析'
                },
                细节特征: {
                    光影效果: '无法分析',
                    材质质感: '无法分析',
                    装饰细节: '无法分析'
                },
                整体感觉: {
                    视觉风格: '无法分析',
                    情绪氛围: '无法分析',
                    目标受众: '无法分析'
                }
            }
        }
    }
}

/**
 * 生成最终提示词
 */
export function generateFinalPrompt(
    request: UserRequest,
    decision: CocoDecision,
    intentAnalysis?: IntentAnalysis,
    visionAnalysis?: VisionAnalysis
): string {
    // 情况 A：直接使用用户提示词
    if (decision.处理方式 === '直接使用提示词') {
        return request.originalText
    }
    
    // 情况 B：参考图生成
    if (decision.处理方式 === '参考图生成' && visionAnalysis && intentAnalysis) {
        if (visionAnalysis.分析类型 === '精确复现' && visionAnalysis.精确复现) {
            // 精确复现：使用参考图的所有细节
            const ref = visionAnalysis.精确复现
            return `
生成一张${intentAnalysis.需求类型}，要求精确复现参考图：

具体内容：${ref.具体内容}
布局结构：${ref.布局结构}
色彩：${ref.色彩}
字体：${ref.字体}
所有元素：${ref.所有元素.join('、')}

用户明确要求：${intentAnalysis.明确要求.join('、')}
用户明确排除：${intentAnalysis.明确排除.join('、')}
`.trim()
        } else if (visionAnalysis.分析类型 === '参考风格' && visionAnalysis.如果是参考风格) {
            // 参考风格：使用需求的内容 + 参考图的深度分析
            const ref = visionAnalysis.如果是参考风格
            
            // 构建详细的提示词
            let prompt = `生成一张${intentAnalysis.需求类型}，主题：${intentAnalysis.主题}\n\n`
            
            // 核心创意手法（最重要）
            if (ref.核心创意手法) {
                prompt += `【核心创意】\n${ref.核心创意手法}\n\n`
            }
            
            // 视觉结构
            if (ref.视觉结构) {
                prompt += `【视觉结构】\n`
                if (ref.视觉结构.构图方式) prompt += `- 构图：${ref.视觉结构.构图方式}\n`
                if (ref.视觉结构.视觉层次) prompt += `- 层次：${ref.视觉结构.视觉层次}\n`
                if (ref.视觉结构.元素排列) prompt += `- 排列：${ref.视觉结构.元素排列}\n`
                if (ref.视觉结构.视角) prompt += `- 视角：${ref.视觉结构.视角}\n`
                prompt += `\n`
            }
            
            // 色彩方案
            if (ref.色彩方案) {
                prompt += `【色彩方案】\n`
                if (ref.色彩方案.主色调) prompt += `- 主色调：${ref.色彩方案.主色调}\n`
                if (ref.色彩方案.辅助色) prompt += `- 辅助色：${ref.色彩方案.辅助色}\n`
                if (ref.色彩方案.色彩搭配) prompt += `- 搭配方式：${ref.色彩方案.色彩搭配}\n`
                if (ref.色彩方案.色彩情绪) prompt += `- 色彩情绪：${ref.色彩方案.色彩情绪}\n`
                prompt += `\n`
            }
            
            // 核心元素
            if (ref.核心元素) {
                prompt += `【核心元素】\n`
                if (ref.核心元素.主要元素) prompt += `- 主要元素：${ref.核心元素.主要元素}\n`
                if (ref.核心元素.元素组合) prompt += `- 组合方式：${ref.核心元素.元素组合}\n`
                if (ref.核心元素.元素风格) prompt += `- 元素风格：${ref.核心元素.元素风格}\n`
                prompt += `\n`
            }
            
            // 细节特征
            if (ref.细节特征) {
                prompt += `【细节特征】\n`
                if (ref.细节特征.光影效果) prompt += `- 光影：${ref.细节特征.光影效果}\n`
                if (ref.细节特征.材质质感) prompt += `- 材质：${ref.细节特征.材质质感}\n`
                if (ref.细节特征.装饰细节) prompt += `- 装饰：${ref.细节特征.装饰细节}\n`
                prompt += `\n`
            }
            
            // 整体感觉
            if (ref.整体感觉) {
                prompt += `【整体感觉】\n`
                if (ref.整体感觉.视觉风格) prompt += `- 视觉风格：${ref.整体感觉.视觉风格}\n`
                if (ref.整体感觉.情绪氛围) prompt += `- 情绪氛围：${ref.整体感觉.情绪氛围}\n`
                if (ref.整体感觉.目标受众) prompt += `- 目标受众：${ref.整体感觉.目标受众}\n`
                prompt += `\n`
            }
            
            // 用户要求
            if (intentAnalysis.明确要求.length > 0) {
                prompt += `【用户明确要求】\n${intentAnalysis.明确要求.map(r => `- ${r}`).join('\n')}\n\n`
            }
            
            if (intentAnalysis.明确排除.length > 0) {
                prompt += `【用户明确排除】\n${intentAnalysis.明确排除.map(r => `- ${r}`).join('\n')}\n\n`
            }
            
            // 重要提醒
            prompt += `【重要提醒】\n`
            prompt += `- 主题必须是：${intentAnalysis.主题}\n`
            prompt += `- 深度学习参考图的创意手法和视觉风格\n`
            prompt += `- 不要复制参考图的具体内容（如文字、数字、产品名称等）\n`
            prompt += `- 将参考图的创意手法应用到用户要求的主题上\n`
            if (intentAnalysis.明确排除.length > 0) {
                prompt += `- 严格遵守用户的明确排除项\n`
            }
            
            return prompt.trim()
        }
    }
    
    // 情况 C：简单需求
    if (decision.处理方式 === '需求分析' && intentAnalysis) {
        return `
生成一张${intentAnalysis.需求类型}，主题：${intentAnalysis.主题}

用户明确要求：${intentAnalysis.明确要求.join('、')}
用户明确排除：${intentAnalysis.明确排除.join('、')}
`.trim()
    }
    
    // 兜底：使用原始文本
    return request.originalText
}

/**
 * 完整的协作流程
 */
export async function collaborativeGeneration(
    request: UserRequest,
    apiKey: string
): Promise<{
    finalPrompt: string
    targetAgent: AgentType
    decision: CocoDecision
    intentAnalysis?: IntentAnalysis
    visionAnalysis?: VisionAnalysis
}> {
    // 第一步：Coco 决策
    const decision = await cocoDecision(request)
    
    let intentAnalysis: IntentAnalysis | undefined
    let visionAnalysis: VisionAnalysis | undefined
    
    // 第二步：根据决策执行
    if (decision.处理方式 === '需求分析' || decision.处理方式 === '参考图生成') {
        // 调用 Intent Agent
        intentAnalysis = await analyzeIntent(request, apiKey)
        
        // 如果需求不明确，提前返回
        if (intentAnalysis.需求明确度 === '模糊' || intentAnalysis.需求明确度 === '矛盾') {
            throw new Error(`需求不明确：${intentAnalysis.建议}`)
        }
    }
    
    if (decision.处理方式 === '参考图生成' && intentAnalysis) {
        // 调用 Vision Agent
        visionAnalysis = await analyzeVision(request, intentAnalysis, apiKey)
    }
    
    // 第三步：生成最终提示词
    const finalPrompt = generateFinalPrompt(request, decision, intentAnalysis, visionAnalysis)
    
    return {
        finalPrompt,
        targetAgent: decision.路由到,
        decision,
        intentAnalysis,
        visionAnalysis
    }
}

/**
 * 调用 AI API（文本）
 * 使用阿里云通义千问
 */
async function callAI(systemPrompt: string, userPrompt: string, apiKey: string): Promise<string> {
    try {
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'qwen-max',
                input: {
                    messages: [
                        {
                            role: 'system',
                            content: systemPrompt
                        },
                        {
                            role: 'user',
                            content: userPrompt
                        }
                    ]
                },
                parameters: {
                    result_format: 'message',
                    temperature: 0.3, // 降低温度，提高准确性
                    max_tokens: 2000
                }
            })
        })

        if (!response.ok) {
            throw new Error(`API 调用失败: ${response.status} ${response.statusText}`)
        }

        const data = await response.json()
        
        if (data.output?.choices?.[0]?.message?.content) {
            return data.output.choices[0].message.content
        }
        
        throw new Error('API 返回格式错误')
    } catch (error: any) {
        console.error('[AI API] 调用失败:', error.message)
        throw new Error(`AI 分析失败: ${error.message}`)
    }
}

/**
 * 调用 Vision AI API（图片分析）
 * 使用 Gemini 3 Pro Image Preview
 */
async function callVisionAI(
    systemPrompt: string,
    userPrompt: string,
    imageUrl: string,
    apiKey: string
): Promise<string> {
    try {
        // 首先尝试使用 Gemini
        const geminiKey = process.env.GOOGLE_GEMINI_API_KEY || process.env.NEWCOIN_API_KEY
        
        if (geminiKey) {
            try {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${geminiKey}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                {
                                    text: `${systemPrompt}\n\n${userPrompt}`
                                },
                                {
                                    inline_data: {
                                        mime_type: 'image/jpeg',
                                        data: imageUrl.startsWith('data:') 
                                            ? imageUrl.split(',')[1] 
                                            : await fetchImageAsBase64(imageUrl)
                                    }
                                }
                            ]
                        }],
                        generationConfig: {
                            temperature: 0.3,
                            maxOutputTokens: 2000
                        }
                    })
                })

                if (response.ok) {
                    const data = await response.json()
                    if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
                        return data.candidates[0].content.parts[0].text
                    }
                }
            } catch (geminiError) {
                console.warn('[Vision AI] Gemini 调用失败，尝试备用方案')
            }
        }
        
        // 备用方案：使用阿里云通义千问 VL
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'qwen-vl-max',
                input: {
                    messages: [
                        {
                            role: 'system',
                            content: [{ text: systemPrompt }]
                        },
                        {
                            role: 'user',
                            content: [
                                { text: userPrompt },
                                { image: imageUrl }
                            ]
                        }
                    ]
                },
                parameters: {
                    result_format: 'message',
                    temperature: 0.3,
                    max_tokens: 2000
                }
            })
        })

        if (!response.ok) {
            throw new Error(`API 调用失败: ${response.status} ${response.statusText}`)
        }

        const data = await response.json()
        
        if (data.output?.choices?.[0]?.message?.content?.[0]?.text) {
            return data.output.choices[0].message.content[0].text
        }
        
        throw new Error('API 返回格式错误')
    } catch (error: any) {
        console.error('[Vision AI] 调用失败:', error.message)
        throw new Error(`图片分析失败: ${error.message}`)
    }
}

/**
 * 将图片 URL 转换为 Base64
 */
async function fetchImageAsBase64(url: string): Promise<string> {
    try {
        const response = await fetch(url)
        const buffer = await response.arrayBuffer()
        const base64 = Buffer.from(buffer).toString('base64')
        return base64
    } catch (error: any) {
        throw new Error(`获取图片失败: ${error.message}`)
    }
}

