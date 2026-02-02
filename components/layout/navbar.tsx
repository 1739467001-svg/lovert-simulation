"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LoginModal } from "@/components/auth/login-modal"
import { useSession, signOut } from "next-auth/react"
import { Menu } from "lucide-react"

export function Navbar() {
    const { data: session } = useSession()
    const [isLoginOpen, setIsLoginOpen] = useState(false)

    return (
        <>
            <nav className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/5 transition-all duration-300">
                <div className="flex h-16 items-center justify-between px-6 max-w-[1400px] mx-auto">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 group">
                        <span className="text-2xl font-bold tracking-tighter text-white group-hover:text-gray-200 transition-colors">
                            LOVART
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
                        <Link href="/" className="hover:text-white transition-colors">
                            首页
                        </Link>
                        <Link href="#" className="hover:text-white transition-colors">
                            定价
                        </Link>
                        <Link href="#" className="hover:text-white transition-colors">
                            新闻
                        </Link>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-4">
                        {session ? (
                            <div className="flex items-center gap-4">
                                <Link href="/home">
                                    <Button variant="default" className="bg-[#ccff00] text-black hover:bg-[#b3e600] rounded-full h-9 px-6 font-semibold">
                                        工作台
                                    </Button>
                                </Link>
                                <Button variant="ghost" onClick={() => signOut()} className="text-gray-400 hover:text-white hover:bg-white/10 rounded-full h-9">
                                    退出
                                </Button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                <Button
                                    variant="ghost"
                                    className="text-white hover:text-white hover:bg-white/10 rounded-full h-9 px-4"
                                    onClick={() => setIsLoginOpen(true)}
                                >
                                    登录
                                </Button>
                                <Button
                                    className="bg-white text-black hover:bg-gray-200 font-semibold rounded-full h-9 px-6 transition-transform hover:scale-105"
                                    onClick={() => setIsLoginOpen(true)}
                                >
                                    注册
                                </Button>
                            </div>
                        )}

                        {/* Mobile Menu Toggle */}
                        <div className="md:hidden">
                            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
                                <Menu className="h-5 w-5" />
                            </Button>
                        </div>
                    </div>
                </div>
            </nav>

            <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
        </>
    )
}
