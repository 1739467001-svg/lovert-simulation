"use client"

import { Button } from "@/components/ui/button"
import { Navbar } from "@/components/layout/navbar"
import { motion } from "framer-motion"
import Link from "next/link"

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-black text-white overflow-hidden">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 min-h-[90vh] flex flex-col items-center justify-center text-center">
        {/* Background Gradients */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-6xl pointer-events-none">
          <div className="absolute top-20 left-10 w-[500px] h-[500px] bg-blue-500/10 blur-[120px] rounded-full" />
          <div className="absolute top-40 right-10 w-[400px] h-[400px] bg-purple-500/10 blur-[120px] rounded-full" />
          <div className="absolute bottom-0 left-1/3 w-[600px] h-[400px] bg-[#ccff00]/5 blur-[100px] rounded-full" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 max-w-4xl mx-auto space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm text-[#ccff00]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ccff00] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ccff00]"></span>
            </span>
            New: Nano Banana Pro Model Live
          </div>

          <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-none">
            LOVART <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-500">
              THE DESIGN AGENT
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto">
            Your intelligent creative partner. Generate professional designs, illustrations, and videos with state-of-the-art AI models.
          </p>

          <div className="flex items-center justify-center gap-4 pt-4">
            <Link href="/home">
              <Button className="h-14 px-8 text-lg rounded-full bg-[#ccff00] text-black hover:bg-[#b3e600] transition-transform hover:scale-105">
                Start Designing Now
              </Button>
            </Link>
            <Button variant="outline" className="h-14 px-8 text-lg rounded-full border-white/20 hover:bg-white/10 transition-colors">
              View Gallery
            </Button>
          </div>
        </motion.div>

        {/* Feature Marquee / Visuals */}
        <div className="mt-20 w-full max-w-7xl relative mx-auto h-[400px] bg-white/5 rounded-2xl border border-white/10 overflow-hidden flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
          <p className="z-20 text-gray-500 text-sm uppercase tracking-widest">Interactive Canvas Preview</p>
          {/* Placeholder for complex canvas visual */}
          <div className="absolute inset-0 grid grid-cols-3 gap-4 p-4 opacity-50 grayscale hover:grayscale-0 transition-all duration-700">
            {/* Mock items */}
            <div className="bg-gray-800 rounded-lg"></div>
            <div className="bg-gray-700 rounded-lg translate-y-8"></div>
            <div className="bg-gray-800 rounded-lg"></div>
          </div>
        </div>

      </section>

      {/* Footer Placeholder */}
      <footer className="py-10 border-t border-white/10 text-center text-gray-500 text-sm">
        © 2026 Lovart.ai. All rights reserved.
      </footer>
    </main>
  )
}
