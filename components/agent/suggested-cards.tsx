"use client"

interface SuggestedCard {
    title: string
    description: string
    icon: string
    color: string
    prompt: string
    skillType: string // 用于后端识别具体的 Skill 类型
}

const SUGGESTED_CARDS: SuggestedCard[] = [
    {
        title: '电商产品主图生成',
        description: '',
        icon: '🛍',
        color: '#FF6B9D',
        prompt: '为我的产品生成专业的电商主图，包括白底图、场景图和详情页',
        skillType: 'ecommerce_product_image'
    },
    {
        title: 'Logo 品牌设计',
        description: '',
        icon: '🎨',
        color: '#FFA94D',
        prompt: '设计一套完整的品牌视觉识别系统，包括 Logo、配色方案和字体规范',
        skillType: 'logo_brand_design'
    },
    {
        title: '营销海报设计',
        description: '',
        icon: '📄',
        color: '#74C0FC',
        prompt: '创建专业的营销海报，包括促销海报、活动宣传和产品推广',
        skillType: 'marketing_poster'
    },
    {
        title: '社交媒体素材',
        description: '',
        icon: '📱',
        color: '#B197FC',
        prompt: '为社交媒体设计一套视觉素材，包括封面图、帖子模板和故事模板',
        skillType: 'social_media_assets'
    },
    {
        title: '视频故事板',
        description: '',
        icon: '🎬',
        color: '#63E6BE',
        prompt: '创建视频故事板，用于短视频、广告或动画项目的前期规划',
        skillType: 'video_storyboard'
    }
]

interface SuggestedCardsProps {
    onCardClick: (prompt: string, title: string, icon: string) => void
}

export function SuggestedCards({ onCardClick }: SuggestedCardsProps) {
    return (
        <div className="space-y-2">
            {SUGGESTED_CARDS.map((card, index) => (
                <button
                    key={index}
                    onClick={() => onCardClick(card.prompt, card.title, card.icon)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 bg-gray-50/50 hover:bg-gray-100/80 rounded-lg transition-all text-left group"
                    title={card.description}
                >
                    <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0"
                        style={{ backgroundColor: card.color + '20' }}
                    >
                        <span style={{ filter: 'grayscale(0%)' }}>{card.icon}</span>
                    </div>
                    <span className="text-[13px] text-gray-700 group-hover:text-gray-900 font-medium">
                        {card.title}
                            </span>
                </button>
            ))}
        </div>
    )
}
