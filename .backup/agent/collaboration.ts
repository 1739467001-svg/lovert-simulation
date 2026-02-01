/**
 * Multi-Agent Collaboration System
 * 多 Agent 协作系统 - 用于复杂设计任务
 */

import { AgentType } from './personas-v3'
import { visionAI } from '@/lib/ai/vision-provider'
import { textAI } from '@/lib/ai/text-provider'

export interface CollaborationTask {
    type: 'poster' | 'logo' | 'character' | 'scene'
    userRequest: string
    referenceImages: string[]
    targetAgent: AgentType
}

export interface AgentContribution {
    agent: AgentType
    role: string
    analysis: string
    suggestions: string[]
}

/**
 * 多 Agent 协作流程
 * 特别针对海报设计的精确复现
 */
export class MultiAgentCollaboration {
    /**
     * 海报设计协作流程
     * 涉及多个 Agent 共同分析和生成
     */
    async posterCollaboration(task: CollaborationTask): Promise<{
        contributions: AgentContribution[]
        finalPrompt: string
        designBrief: string
    }> {
        const contributions: AgentContribution[] = []
        
        console.log('[MultiAgent] Starting poster collaboration...')
        
        // 1. Coco Agent - 整体分析和协调
        const cocoAnalysis = await this.cocoAnalyze(task)
        contributions.push(cocoAnalysis)
        
        // 2. Poster Agent - 布局和排版分析
        const posterAnalysis = await this.posterAnalyze(task, cocoAnalysis)
        contributions.push(posterAnalysis)
        
        // 3. Vireo Agent - 品牌和视觉识别分析（如果有 Logo 或品牌元素）
        const vireoAnalysis = await this.vireoAnalyze(task, cocoAnalysis)
        contributions.push(vireoAnalysis)
        
        // 4. Lumen Agent - 整体美学和风格分析
        const lumenAnalysis = await this.lumenAnalyze(task, cocoAnalysis)
        contributions.push(lumenAnalysis)
        
        // 5. 综合所有 Agent 的分析，生成最终提示词
        const finalPrompt = await this.synthesizePrompt(task, contributions)
        const designBrief = await this.generateDesignBrief(task, contributions)
        
        console.log('[MultiAgent] Collaboration complete')
        console.log(`[MultiAgent] Involved ${contributions.length} agents`)
        
        return {
            contributions,
            finalPrompt,
            designBrief
        }
    }
    
    /**
     * Coco Agent - 整体分析和协调
     */
    private async cocoAnalyze(task: CollaborationTask): Promise<AgentContribution> {
        console.log('[MultiAgent] Coco analyzing...')
        
        const prompt = `作为 Coco，请分析这个设计任务：

用户需求：${task.userRequest}
参考图片数量：${task.referenceImages.length}

⚠️ 重要：正确理解用户意图

1. 用户的文字需求是第一优先级
   - 如果用户说"生成春节海报"，那么输出就是春节海报，不是其他
   - 如果用户说"不要二维码"，那么绝对不能有二维码

2. 参考图片的作用
   - 参考图片是用来学习"风格"和"创意手法"
   - 不是要复制图片的具体内容
   - 例如：参考图是日历，但用户要海报，那就学习日历的创意表现手法，应用到海报上

3. 区分"模仿创意"和"复制内容"
   ❌ 错误：看到日历图片就生成日历
   ✅ 正确：学习日历图片的3D场景手法、温馨氛围、构图方式，应用到用户要的春节海报上

请提供：
1. 用户的核心需求是什么？（输出什么内容）
2. 参考图片的风格特点是什么？（学习什么手法）
3. 哪些元素要保留？哪些要改变？
4. 用户明确不要什么？（如：不要二维码）
5. 需要其他 Agent 协作的方面

特别注意：
- 如果用户说"模仿创意"，重点是创意手法，不是具体内容
- 如果用户说"不要XX"，必须标注清楚`

        let analysis = ''
        
        if (task.referenceImages.length > 0) {
            const result = await visionAI.analyze({
                images: task.referenceImages,
                prompt,
                maxTokens: 2000
            })
            analysis = result.content
        } else {
            const result = await textAI.generate(prompt, {
                temperature: 0.7,
                maxTokens: 1000
            })
            analysis = result.content
        }
        
        return {
            agent: AgentType.COCO,
            role: '整体协调和分析',
            analysis,
            suggestions: this.extractSuggestions(analysis)
        }
    }
    
    /**
     * Poster Agent - 布局和排版分析
     */
    private async posterAnalyze(task: CollaborationTask, cocoAnalysis: AgentContribution): Promise<AgentContribution> {
        console.log('[MultiAgent] Poster Agent analyzing...')
        
        const prompt = `作为 Poster Agent，专注于海报的布局和排版分析：

用户需求：${task.userRequest}
Coco 的分析：${cocoAnalysis.analysis}

⚠️ 关键理解：
- 用户的文字需求 = 要生成什么内容（如：春节海报）
- 参考图片 = 学习什么风格和手法（如：3D场景、温馨氛围）
- 不要混淆内容和风格！

请分析参考图片的创意手法和风格：
1. 创意表现手法（如：3D场景、微缩模型、场景搭建等）
2. 构图方式（如：俯视、透视、层次感等）
3. 视觉层次（主次关系、视觉引导）
4. 布局风格（对称、不对称、网格等）
5. 留白和间距的处理方式

然后说明如何将这些手法应用到用户要的内容上：
- 用户要生成什么？（从用户需求中提取）
- 如何应用参考图的创意手法？
- 布局应该如何设计？
- 哪些元素要避免？（用户说不要的）

不要分析参考图的具体内容（如日历、数字、特定文字），而是分析创意手法和风格！`

        let analysis = ''
        
        if (task.referenceImages.length > 0) {
            const result = await visionAI.analyze({
                images: task.referenceImages,
                prompt,
                maxTokens: 2500
            })
            analysis = result.content
        } else {
            analysis = '无参考图片，将根据用户需求创建布局'
        }
        
        return {
            agent: AgentType.POSTER,
            role: '布局和排版专家',
            analysis,
            suggestions: this.extractSuggestions(analysis)
        }
    }
    
    /**
     * Vireo Agent - 品牌和视觉识别分析
     */
    private async vireoAnalyze(task: CollaborationTask, cocoAnalysis: AgentContribution): Promise<AgentContribution> {
        console.log('[MultiAgent] Vireo Agent analyzing...')
        
        const prompt = `作为 Vireo Agent，专注于品牌和视觉识别分析：

用户需求：${task.userRequest}
Coco 的分析：${cocoAnalysis.analysis}

请分析参考图片中的：
1. Logo 和品牌标识（位置、大小、样式）
2. 品牌色彩系统（主色、辅助色、强调色）
3. 字体系统（品牌字体、标题字体、正文字体）
4. 视觉风格（现代、复古、简约、华丽等）
5. 品牌元素（图标、图案、装饰）

如果需要精确复现品牌元素，请提供：
- Logo 的精确位置和大小
- 品牌色的 HEX 色值（如果可识别）
- 字体的具体特征（粗细、风格、装饰）`

        let analysis = ''
        
        if (task.referenceImages.length > 0) {
            const result = await visionAI.analyze({
                images: task.referenceImages,
                prompt,
                maxTokens: 2000
            })
            analysis = result.content
        } else {
            analysis = '无参考图片，将根据用户需求设计品牌元素'
        }
        
        return {
            agent: AgentType.VIREO,
            role: '品牌和视觉识别专家',
            analysis,
            suggestions: this.extractSuggestions(analysis)
        }
    }
    
    /**
     * Lumen Agent - 整体美学和风格分析
     */
    private async lumenAnalyze(task: CollaborationTask, cocoAnalysis: AgentContribution): Promise<AgentContribution> {
        console.log('[MultiAgent] Lumen Agent analyzing...')
        
        const prompt = `作为 Lumen Agent，专注于整体美学和风格分析：

用户需求：${task.userRequest}
Coco 的分析：${cocoAnalysis.analysis}

请分析参考图片的：
1. 整体色彩方案（色调、饱和度、明度、对比度）
2. 视觉风格和氛围（现代、复古、科技、自然等）
3. 图像处理风格（滤镜、纹理、光影效果）
4. 装饰元素和图案（背景、边框、装饰图形）
5. 整体美学感受（专业、活泼、严肃、温暖等）

如果需要精确复现风格，请提供：
- 精确的色彩描述（主色调、配色方案）
- 具体的视觉效果（渐变、阴影、高光、纹理）
- 氛围和情绪的详细描述`

        let analysis = ''
        
        if (task.referenceImages.length > 0) {
            const result = await visionAI.analyze({
                images: task.referenceImages,
                prompt,
                maxTokens: 2000
            })
            analysis = result.content
        } else {
            analysis = '无参考图片，将根据用户需求创建美学风格'
        }
        
        return {
            agent: AgentType.LUMEN,
            role: '美学和风格专家',
            analysis,
            suggestions: this.extractSuggestions(analysis)
        }
    }
    
    /**
     * 综合所有 Agent 的分析，生成最终提示词
     */
    private async synthesizePrompt(task: CollaborationTask, contributions: AgentContribution[]): Promise<string> {
        console.log('[MultiAgent] Synthesizing final prompt...')
        
        const synthesisPrompt = `作为 AI 设计系统，请综合以下多个专家 Agent 的分析，生成一个详细的图片生成提示词：

用户原始需求：${task.userRequest}

专家分析：
${contributions.map(c => `
【${c.agent} - ${c.role}】
${c.analysis}
`).join('\n')}

请生成一个详细的、可执行的图片生成提示词，要求：
1. 整合所有专家的分析结果
2. 包含所有关键设计元素的详细描述
3. 如果用户要求精确复现，必须包含：
   - 精确的布局描述（位置、比例、对齐）
   - 详细的色彩描述（色调、饱和度、对比度）
   - 具体的字体和排版描述
   - 所有视觉元素的精确位置和大小
4. 使用专业的设计术语
5. 确保提示词足够详细，能够生成几乎一模一样的结果

提示词格式：
- 开头：整体描述
- 布局：详细的布局结构
- 色彩：精确的色彩方案
- 字体：具体的字体和排版
- 元素：所有视觉元素的描述
- 风格：整体风格和氛围
- 结尾：质量要求

请直接输出提示词，不要有其他说明。`

        const result = await textAI.generate(synthesisPrompt, {
            temperature: 0.3, // 低温度以确保精确性
            maxTokens: 3000
        })
        
        return result.content
    }
    
    /**
     * 生成设计简报
     */
    private async generateDesignBrief(task: CollaborationTask, contributions: AgentContribution[]): Promise<string> {
        const brief = `# 多 Agent 协作设计简报

## 用户需求
${task.userRequest}

## 参考图片
- 数量：${task.referenceImages.length}
- 分析方式：多 Agent 协作深度分析

## Agent 协作分析

${contributions.map(c => `
### ${c.agent} - ${c.role}

${c.analysis}

**关键建议：**
${c.suggestions.map(s => `- ${s}`).join('\n')}
`).join('\n')}

## 设计策略

本次设计采用多 Agent 协作模式，确保：
1. ✅ 布局精确复现（Poster Agent）
2. ✅ 品牌元素准确（Vireo Agent）
3. ✅ 风格完美匹配（Lumen Agent）
4. ✅ 整体协调统一（Coco Agent）

## 质量保证

- 多重分析确保无遗漏
- 精确描述确保高还原度
- 专业术语确保生成质量
`
        
        return brief
    }
    
    /**
     * 从分析中提取建议
     */
    private extractSuggestions(analysis: string): string[] {
        // 简单的建议提取逻辑
        const suggestions: string[] = []
        
        // 查找包含"建议"、"应该"、"需要"等关键词的句子
        const lines = analysis.split('\n')
        for (const line of lines) {
            if (line.includes('建议') || line.includes('应该') || line.includes('需要') || 
                line.includes('必须') || line.includes('关键') || line.includes('重要')) {
                suggestions.push(line.trim())
            }
        }
        
        return suggestions.slice(0, 5) // 最多返回 5 条建议
    }
}

// 单例实例
export const multiAgentCollaboration = new MultiAgentCollaboration()

