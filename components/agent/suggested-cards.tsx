"use client"

interface SuggestedCard {
    title: string
    description: string
    tag: string
    thumbnail: string
    prompt: string
}

const SUGGESTED_CARDS: SuggestedCard[] = [
    {
        title: 'Wine List',
        description: 'Make the effect to guests...',
        tag: '海报',
        thumbnail: '/suggestions/wine.jpg',
        prompt: '设计一个高端红酒品鉴会的海报，要有优雅的氛围'
    },
    {
        title: 'Coffee Shop Branding',
        description: 'you are a brand design...',
        tag: '品牌',
        thumbnail: '/suggestions/coffee.jpg',
        prompt: '为一家精品咖啡店设计完整的品牌视觉系统'
    },
    {
        title: 'Story Board',
        description: 'I need a story board...',
        tag: '视频',
        thumbnail: '/suggestions/storyboard.jpg',
        prompt: '创建一个产品宣传视频的故事板'
    }
]

interface SuggestedCardsProps {
    onCardClick: (prompt: string) => void
}

export function SuggestedCards({ onCardClick }: SuggestedCardsProps) {
    return (
        <div className="space-y-3">
            {SUGGESTED_CARDS.map((card, index) => (
                <button
                    key={index}
                    onClick={() => onCardClick(card.prompt)}
                    className="w-full flex items-start gap-4 p-4 bg-white border border-[#E5E5E5] rounded-xl hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all text-left"
                >
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 bg-[#E6F2FF] text-[#147DFF] text-[10px] font-medium rounded">
                                {card.tag}
                            </span>
                        </div>
                        <h3 className="font-semibold text-sm text-gray-900 mb-1">
                            {card.title}
                        </h3>
                        <p className="text-xs text-gray-500 line-clamp-2">
                            {card.description}
                        </p>
                    </div>
                    <div className="w-20 h-20 bg-gray-100 rounded-lg shrink-0 overflow-hidden">
                        {/* Placeholder for thumbnail */}
                        <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                            <span className="text-2xl">
                                {card.tag === '海报' && '🍷'}
                                {card.tag === '品牌' && '☕'}
                                {card.tag === '视频' && '🎬'}
                            </span>
                        </div>
                    </div>
                </button>
            ))}
        </div>
    )
}
