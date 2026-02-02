import Link from "next/link"
import { Facebook, Instagram, Linkedin, Twitter, Github } from "lucide-react"

export function Footer() {
    return (
        <footer className="bg-black border-t border-white/10 pt-20 pb-10 px-6">
            <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">

                {/* Brand */}
                <div className="space-y-6">
                    <Link href="/" className="text-2xl font-bold tracking-tighter text-white">
                        LOVART
                    </Link>
                    <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
                        Empowering creativity with artificial intelligence. Design faster, smarter, and closer to your vision.
                    </p>
                    <div className="flex gap-4">
                        <SocialIcon icon={Twitter} />
                        <SocialIcon icon={Github} />
                        <SocialIcon icon={Instagram} />
                        <SocialIcon icon={Linkedin} />
                    </div>
                </div>

                {/* Links Column 1 */}
                <div className="space-y-6">
                    <h4 className="text-white font-semibold">Product</h4>
                    <ul className="space-y-4 text-sm text-gray-400">
                        <li><Link href="#" className="hover:text-white transition-colors">Features</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Pricing</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Integrations</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Changelog</Link></li>
                    </ul>
                </div>

                {/* Links Column 2 */}
                <div className="space-y-6">
                    <h4 className="text-white font-semibold">Company</h4>
                    <ul className="space-y-4 text-sm text-gray-400">
                        <li><Link href="#" className="hover:text-white transition-colors">About</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Blog</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Careers</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Contact</Link></li>
                    </ul>
                </div>

                {/* Links Column 3 */}
                <div className="space-y-6">
                    <h4 className="text-white font-semibold">Legal</h4>
                    <ul className="space-y-4 text-sm text-gray-400">
                        <li><Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Terms of Service</Link></li>
                        <li><Link href="#" className="hover:text-white transition-colors">Cookie Policy</Link></li>
                    </ul>
                </div>
            </div>

            <div className="mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
                <p>© 2026 Lovart AI Inc. All rights reserved.</p>
                <div className="flex items-center gap-6">
                    <span>English (US)</span>
                    <span>Sitemap</span>
                </div>
            </div>
        </footer>
    )
}

function SocialIcon({ icon: Icon }: { icon: any }) {
    return (
        <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white transition-all">
            <Icon className="w-4 h-4" />
        </a>
    )
}
