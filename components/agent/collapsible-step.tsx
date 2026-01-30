"use client"

import { useState } from 'react'
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react'

interface CollapsibleStepProps {
    title: string
    icon?: React.ReactNode
    isExpanded?: boolean
    isLoading?: boolean
    children?: React.ReactNode
}

export function CollapsibleStep({
    title,
    icon,
    isExpanded: defaultExpanded = false,
    isLoading = false,
    children
}: CollapsibleStepProps) {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded)

    return (
        <div className="my-2">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors group"
            >
                {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                ) : (
                    <span className="text-blue-500">
                        {icon || (isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />)}
                    </span>
                )}
                <span className="font-medium">{title}</span>
                {!isLoading && (
                    <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                )}
            </button>

            {isExpanded && children && (
                <div className="mt-3 ml-6 animate-in slide-in-from-top-2 duration-200">
                    {children}
                </div>
            )}
        </div>
    )
}

// Image gallery grid for reference images
interface ImageGalleryProps {
    images: string[]
    title?: string
}

export function ImageGallery({ images, title }: ImageGalleryProps) {
    return (
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            {title && (
                <h4 className="font-semibold text-sm text-gray-900 mb-3">{title}</h4>
            )}
            <div className="grid grid-cols-4 gap-2">
                {images.slice(0, 12).map((img, idx) => (
                    <div
                        key={idx}
                        className="aspect-square bg-gray-100 rounded-lg overflow-hidden group cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
                    >
                        <img
                            src={img}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            alt={`Reference ${idx + 1}`}
                            loading="lazy"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23f3f4f6" width="100" height="100"/><text x="50" y="50" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="12">图片</text></svg>'
                            }}
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}

// Bullet point list for design features
interface FeatureListProps {
    features: string[]
    intro?: string
}

export function FeatureList({ features, intro }: FeatureListProps) {
    return (
        <div className="text-sm text-gray-700 space-y-2">
            {intro && <p className="mb-3">{intro}</p>}
            <ul className="space-y-1.5">
                {features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                        <span className="text-gray-400 mt-1">•</span>
                        <span>{feature}</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

// Model tag component
interface ModelTagProps {
    modelName: string
}

export function ModelTag({ modelName }: ModelTagProps) {
    return (
        <div className="inline-flex items-center gap-1.5 text-xs text-gray-500 mt-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span>{modelName}</span>
        </div>
    )
}
