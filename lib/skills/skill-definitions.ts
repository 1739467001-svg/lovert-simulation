/**
 * Lovart Skills 定义
 * 每个 Skill 包含专业的 Prompt 模板和生成参数
 */

export interface SkillDefinition {
    id: string
    name: string
    description: string
    icon: string
    color: string
    category: string
    
    // Prompt 模板
    promptTemplate: string
    negativePrompt: string
    
    // 生成参数
    preferredModel: string
    outputType: 'image' | 'video' | '3d'
    aspectRatio?: string
    stylePreset?: string
    
    // AI 分析提示
    analysisPrompt: string
}

export const LOVART_SKILLS: Record<string, SkillDefinition> = {
    'ecommerce_product_image': {
        id: 'ecommerce_product_image',
        name: '电商产品主图生成',
        description: '生成专业的电商主图、白底图、场景图和详情页',
        icon: '🛍',
        color: '#FF6B9D',
        category: '电商设计',
        
        promptTemplate: `Professional e-commerce product photography. {userInput}

Requirements:
- Clean white background (RGB 255,255,255)
- Product centered and well-lit
- High resolution, sharp details
- Professional studio lighting
- Suitable for Amazon, Shopify, or Taobao listing
- Multiple angles if needed
- Lifestyle scene optional

Style: Commercial photography, professional product shot`,
        
        negativePrompt: 'watermark, text, logo, distorted, blurry, low quality, amateur, cluttered background, poor lighting',
        
        preferredModel: 'gemini-3-pro-image-preview',
        outputType: 'image',
        aspectRatio: '1:1',
        stylePreset: 'product-photography',
        
        analysisPrompt: '分析用户需求，提取产品类型、风格要求、场景需求等关键信息'
    },
    
    'logo_brand_design': {
        id: 'logo_brand_design',
        name: 'Logo 品牌设计',
        description: '设计完整的品牌视觉识别系统、Logo、配色和字体',
        icon: '🎨',
        color: '#FFA94D',
        category: '品牌设计',
        
        promptTemplate: `Professional logo and brand identity design. {userInput}

Requirements:
- Clean, memorable, and scalable logo
- Modern and timeless design
- Suitable for various applications (web, print, merchandise)
- Clear brand personality
- Professional color palette
- Vector-style, clean lines
- Minimalist or detailed based on brand needs

Style: Professional branding, corporate identity, modern logo design`,
        
        negativePrompt: 'watermark, text overlay, cluttered, amateur, pixelated, low quality, distorted',
        
        preferredModel: 'gemini-3-pro-image-preview',
        outputType: 'image',
        aspectRatio: '1:1',
        stylePreset: 'logo-design',
        
        analysisPrompt: '分析品牌定位、行业特点、目标受众、设计风格偏好等'
    },
    
    'marketing_poster': {
        id: 'marketing_poster',
        name: '营销海报设计',
        description: '创建促销海报、活动宣传和产品推广素材',
        icon: '📄',
        color: '#74C0FC',
        category: '营销设计',
        
        promptTemplate: `Professional marketing poster design. {userInput}

Requirements:
- Eye-catching visual hierarchy
- Clear call-to-action
- Balanced composition
- Professional typography layout
- Vibrant colors that attract attention
- Suitable for print or digital display
- Modern design trends
- Brand-consistent style

Style: Commercial advertising, promotional design, marketing campaign`,
        
        negativePrompt: 'watermark, cluttered, amateur, poor typography, illegible text, low quality, distorted',
        
        preferredModel: 'gemini-3-pro-image-preview',
        outputType: 'image',
        aspectRatio: '9:16',
        stylePreset: 'poster-design',
        
        analysisPrompt: '分析活动主题、目标受众、宣传重点、视觉风格等'
    },
    
    'social_media_assets': {
        id: 'social_media_assets',
        name: '社交媒体素材',
        description: '设计封面图、帖子模板和故事模板',
        icon: '📱',
        color: '#B197FC',
        category: '社交媒体',
        
        promptTemplate: `Professional social media visual content. {userInput}

Requirements:
- Optimized for Instagram, Facebook, Twitter, or TikTok
- Mobile-friendly design
- Engaging and shareable
- On-brand aesthetics
- Clear focal point
- Trendy and modern style
- Suitable for stories, posts, or covers

Style: Social media design, digital content, modern aesthetics`,
        
        negativePrompt: 'watermark, cluttered, amateur, poor composition, low quality, outdated style',
        
        preferredModel: 'gemini-3-pro-image-preview',
        outputType: 'image',
        aspectRatio: '9:16',
        stylePreset: 'social-media',
        
        analysisPrompt: '分析平台特点、内容主题、目标受众、视觉风格等'
    },
    
    'video_storyboard': {
        id: 'video_storyboard',
        name: '视频故事板',
        description: '创建短视频、广告或动画的故事板',
        icon: '🎬',
        color: '#63E6BE',
        category: '视频制作',
        
        promptTemplate: `Professional video storyboard and scene design. {userInput}

Requirements:
- Clear narrative flow
- Cinematic composition
- Dynamic camera angles
- Professional lighting and mood
- Suitable for video production planning
- Scene-by-scene visualization
- Character and environment details

Style: Cinematic storyboard, film production, video planning`,
        
        negativePrompt: 'watermark, static, boring composition, poor lighting, low quality, amateur',
        
        preferredModel: 'volcengine-doubao-video',
        outputType: 'video',
        aspectRatio: '16:9',
        stylePreset: 'storyboard',
        
        analysisPrompt: '分析视频主题、叙事结构、场景需求、视觉风格等'
    }
}

/**
 * 根据用户输入识别对应的 Skill
 */
export function detectSkill(userInput: string): SkillDefinition | null {
    const input = userInput.toLowerCase()
    
    // 关键词匹配
    const keywords: Record<string, string[]> = {
        'ecommerce_product_image': ['电商', '产品图', '主图', '白底图', '详情页', '商品', '淘宝', '亚马逊', 'product', 'ecommerce'],
        'logo_brand_design': ['logo', 'brand', '品牌', '标志', '商标', 'vi', '视觉识别'],
        'marketing_poster': ['海报', '宣传', '广告', '促销', 'poster', 'marketing', '活动'],
        'social_media_assets': ['社交', '小红书', '抖音', 'instagram', 'facebook', '朋友圈', 'social'],
        'video_storyboard': ['视频', '故事板', '动画', 'video', 'storyboard', '短视频', 'tiktok']
    }
    
    for (const [skillId, words] of Object.entries(keywords)) {
        if (words.some(word => input.includes(word))) {
            return LOVART_SKILLS[skillId]
        }
    }
    
    return null
}

/**
 * 生成 Skill 专用的 Prompt
 */
export function generateSkillPrompt(skill: SkillDefinition, userInput: string): string {
    return skill.promptTemplate.replace('{userInput}', userInput)
}

