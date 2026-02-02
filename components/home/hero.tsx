"use client"

import { Button } from "@/components/ui/button"
import { motion, useScroll, useTransform } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { useEffect, useState } from "react"
import { Play } from "lucide-react"

const TYPING_TEXTS = [
    "为户外徒步品牌设计海报",
    "为科技公司设计LOGO",
    "为咖啡店设计菜单",
    "为新产品发布设计Banner"
]

export function Hero() {
    const [textIndex, setTextIndex] = useState(0)
    const [displayText, setDisplayText] = useState("")
    const [isDeleting, setIsDeleting] = useState(false)

    const { scrollY } = useScroll()
    const y1 = useTransform(scrollY, [0, 500], [0, 200])
    const opacity = useTransform(scrollY, [0, 300], [1, 0])

    useEffect(() => {
        const currentFullText = TYPING_TEXTS[textIndex]

        const timeout = setTimeout(() => {
            if (!isDeleting) {
                setDisplayText(currentFullText.substring(0, displayText.length + 1))
                if (displayText.length === currentFullText.length) {
                    setTimeout(() => setIsDeleting(true), 2000)
                }
            } else {
                setDisplayText(currentFullText.substring(0, displayText.length - 1))
                if (displayText.length === 0) {
                    setIsDeleting(false)
                    setTextIndex((prev) => (prev + 1) % TYPING_TEXTS.length)
                }
            }
        }, isDeleting ? 50 : 100)

        return () => clearTimeout(timeout)
    }, [displayText, isDeleting, textIndex])

    return (
        <section className="relative pt-32 pb-20 px-6 min-h-screen flex flex-col items-center justify-start text-center overflow-hidden">

            <motion.div
                style={{ y: y1, opacity }}
                className="relative z-10 max-w-5xl mx-auto space-y-10 pt-20"
            >
                <h1 className="text-5xl md:text-7xl font-bold tracking-tighter leading-[1.1]">
                    <span className="text-white block mb-4">The Design Agent</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-400 via-gray-100 to-gray-400 min-h-[1.2em] block">
                        {displayText}
                        <span className="animate-pulse ml-1 text-[#ccff00]">|</span>
                    </span>
                </h1>

                <div className="flex flex-col md:flex-row items-center justify-center gap-4 pt-4">
                    <div className="relative group">
                        <div className="absolute -inset-1 bg-gradient-to-r from-[#ccff00] to-green-400 rounded-full blur opacity-25 group-hover:opacity-75 transition duration-1000 group-hover:duration-200"></div>
                        <Link href="/home">
                            <Button className="relative h-14 px-10 text-lg rounded-full bg-[#ccff00] text-black hover:bg-[#b3e600] font-semibold transition-all hover:scale-105 active:scale-95">
                                立即设计
                            </Button>
                        </Link>
                    </div>

                    <div className="flex items-center gap-2 px-6 text-gray-400">
                        <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer group">
                            <Play className="fill-white text-white w-4 h-4 group-hover:scale-110 transition-transform" />
                        </div>
                        <span className="text-sm font-medium">观看演示</span>
                    </div>
                </div>
            </motion.div>

            {/* Hero Visual */}
            <motion.div
                initial={{ opacity: 0, y: 100, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="mt-24 w-full max-w-[1200px] relative mx-auto"
            >
                <div className="relative rounded-[2rem] overflow-hidden border border-white/10 bg-gray-900/50 shadow-2xl shadow-[#ccff00]/10 ring-1 ring-white/5 mx-4 md:mx-0">
                    <Image
                        src="/assets/hero_demo.png"
                        alt="Lovart Interface"
                        width={1200}
                        height={800}
                        className="w-full h-auto object-cover"
                        priority
                    />

                    {/* Overlay Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60 pointer-events-none" />

                    {/* Floating Elements (Decorative) */}
                    <motion.div
                        animate={{ y: [0, -20, 0] }}
                        transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                        className="absolute -top-10 -right-10 w-40 h-40 bg-[#ccff00]/10 rounded-full blur-[60px]"
                    />
                    <motion.div
                        animate={{ y: [0, 30, 0] }}
                        transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                        className="absolute -bottom-20 -left-20 w-60 h-60 bg-blue-500/10 rounded-full blur-[80px]"
                    />
                </div>
            </motion.div>

        </section>
    )
}
