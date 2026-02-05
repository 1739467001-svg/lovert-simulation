"use client"

import { useI18n } from '@/lib/i18n'

interface SuggestedCard {
    titleKey: string
    icon: string
    color: string
    promptKey: string
    skillType: string
}

const SUGGESTED_CARDS: SuggestedCard[] = [
    {
        titleKey: 'skill.ecommerce',
        icon: '🛍',
        color: '#FF6B9D',
        promptKey: 'skill.ecommercePrompt',
        skillType: 'ecommerce_product_image'
    },
    {
        titleKey: 'skill.logoDesign',
        icon: '🎨',
        color: '#FFA94D',
        promptKey: 'skill.logoDesignPrompt',
        skillType: 'logo_brand_design'
    },
    {
        titleKey: 'skill.marketingPoster',
        icon: '📄',
        color: '#74C0FC',
        promptKey: 'skill.marketingPosterPrompt',
        skillType: 'marketing_poster'
    },
    {
        titleKey: 'skill.socialMedia',
        icon: '📱',
        color: '#B197FC',
        promptKey: 'skill.socialMediaPrompt',
        skillType: 'social_media_assets'
    },
    {
        titleKey: 'skill.videoStoryboard',
        icon: '🎬',
        color: '#63E6BE',
        promptKey: 'skill.videoStoryboardPrompt',
        skillType: 'video_storyboard'
    }
]

interface SuggestedCardsProps {
    onCardClick: (prompt: string, title: string, icon: string) => void
}

export function SuggestedCards({ onCardClick }: SuggestedCardsProps) {
    const { t } = useI18n()
    
    return (
        <div className="space-y-2">
            {SUGGESTED_CARDS.map((card, index) => (
                <button
                    key={index}
                    onClick={() => onCardClick(t(card.promptKey as any), t(card.titleKey as any), card.icon)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 bg-gray-50/50 hover:bg-gray-100/80 rounded-lg transition-all text-left group"
                >
                    <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0"
                        style={{ backgroundColor: card.color + '20' }}
                    >
                        <span style={{ filter: 'grayscale(0%)' }}>{card.icon}</span>
                    </div>
                    <span className="text-[13px] text-gray-700 group-hover:text-gray-900 font-medium">
                        {t(card.titleKey as any)}
                    </span>
                </button>
            ))}
        </div>
    )
}
