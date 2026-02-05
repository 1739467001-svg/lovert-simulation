"use client"

import { useRef } from "react"
import { motion, useScroll, useTransform, MotionValue } from "framer-motion"
import Image from "next/image"

const features = [
    {
        title: "Systems Thinking",
        description: "Lovart doesn't just generate images; it understands design systems. It unifies color, layout, and style into a cohesive language.",
        image: "/assets/feature_systems.png",
        color: "from-blue-500/20 to-purple-500/20"
    },
    {
        title: "Points of Control",
        description: "Point, click, and edit. Modify any element in the generated design with surgical precision. It's not magic, it's control.",
        image: "/assets/feature_precise.png",
        color: "from-green-500/20 to-emerald-500/20"
    },
    {
        title: "Text That Fits",
        description: "Typography is an integral part of design. Lovart ensures that text is legible, balanced, and stylistically consistent with the visual elements.",
        image: "/assets/feature_text.png",
        color: "from-orange-500/20 to-red-500/20"
    },
    {
        title: "Consistent Everywhere",
        description: "One design, infinite variations. Automatically adapt your creative assets for social media, print, web, and mobile without losing consistency.",
        image: "/assets/feature_consistency.png",
        color: "from-cyan-500/20 to-blue-500/20"
    },
    {
        title: "Visual Insight",
        description: "Stuck? Let Lovart analyze your moodboards and references. It extracts style tags, color palettes, and composition rules to jumpstart your creativity.",
        image: "/assets/feature_reference.png",
        color: "from-purple-500/20 to-pink-500/20"
    }
]

export function Features() {
    return (
        <section className="bg-black py-20 relative px-6 md:px-0">
            <div className="max-w-[1400px] mx-auto">
                {features.map((feature, index) => (
                    <FeatureItem key={index} feature={feature} index={index} />
                ))}
            </div>
        </section>
    )
}

function FeatureItem({ feature, index }: { feature: typeof features[0], index: number }) {
    const ref = useRef<HTMLDivElement>(null)
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start end", "end start"]
    })

    const y = useTransform(scrollYProgress, [0, 1], [100, -100])
    const opacity = useTransform(scrollYProgress, [0, 0.2, 0.9, 1], [0, 1, 1, 0])
    const scale = useTransform(scrollYProgress, [0, 0.2], [0.8, 1])

    return (
        <div ref={ref} className="min-h-screen flex items-center justify-center sticky top-0 py-20">
            <div className={`absolute inset-0 bg-gradient-to-b ${feature.color} opacity-20 blur-[100px] rounded-full transform -translate-y-1/2 md:translate-y-0`} />

            <motion.div
                style={{ opacity, scale }}
                className="relative z-10 grid md:grid-cols-2 gap-12 items-center max-w-6xl w-full p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm"
            >
                <div className={`space-y-6 ${index % 2 === 1 ? 'md:order-2' : ''}`}>
                    <h2 className="text-4xl md:text-6xl font-bold tracking-tighter text-white">
                        {feature.title}
                    </h2>
                    <p className="text-xl text-gray-400 leading-relaxed">
                        {feature.description}
                    </p>
                </div>

                <div className={`relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/5 bg-black/50 ${index % 2 === 1 ? 'md:order-1' : ''}`}>
                    <Image
                        src={feature.image}
                        alt={feature.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition-transform duration-700 hover:scale-105"
                    />
                </div>
            </motion.div>
        </div>
    )
}
