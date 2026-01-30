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
            <nav className="fixed top-0 left-0 right-0 z-40 bg-black/50 backdrop-blur-md border-b border-white/5">
                <div className="flex h-16 items-center justify-between px-6 max-w-7xl mx-auto">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2">
                        <span className="text-2xl font-bold tracking-tighter text-white">
                            LOVART
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
                        <Link href="/" className="hover:text-white transition-colors">
                            Home
                        </Link>
                        <Link href="#" className="hover:text-white transition-colors">
                            Inspiration
                        </Link>
                        <Link href="#" className="hover:text-white transition-colors">
                            Pricing
                        </Link>
                        <Link href="#" className="hover:text-white transition-colors">
                            News
                        </Link>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-4">
                        {session ? (
                            <div className="flex items-center gap-4">
                                <Link href="/home">
                                    <Button variant="default" className="bg-[#ccff00] text-black hover:bg-[#b3e600]">
                                        Dashboard
                                    </Button>
                                </Link>
                                <Button variant="ghost" onClick={() => signOut()} className="text-gray-400 hover:text-white">
                                    Log out
                                </Button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="ghost"
                                    className="text-white hover:text-[#ccff00]"
                                    onClick={() => setIsLoginOpen(true)}
                                >
                                    Log in
                                </Button>
                                <Button
                                    className="bg-[#ccff00] text-black hover:bg-[#b3e600] font-semibold"
                                    onClick={() => setIsLoginOpen(true)}
                                >
                                    Register
                                </Button>
                            </div>
                        )}

                        {/* Mobile Menu Toggle */}
                        <div className="md:hidden">
                            <Button variant="ghost" size="icon">
                                <Menu className="h-6 w-6 text-white" />
                            </Button>
                        </div>
                    </div>
                </div>
            </nav>

            <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
        </>
    )
}
