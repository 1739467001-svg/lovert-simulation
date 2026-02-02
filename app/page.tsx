"use client"

import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"
import { Hero } from "@/components/home/hero"
import { Features } from "@/components/home/features"

export default function LandingPage() {
  return (
    <main className="bg-black text-white selection:bg-[#ccff00] selection:text-black">
      <Navbar />
      <Hero />
      <Features />
      <Footer />
    </main>
  )
}
