"use client"

import Link from "next/link"
import { Home, Image as ImageIcon, CreditCard, Newspaper, Settings, LogOut, FilePlus } from "lucide-react"

export function Sidebar() {
    return (
        <aside className="fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-gray-200 flex flex-col z-30">
            <div className="p-4">
                <button className="w-full flex items-center justify-center gap-2 bg-black text-white hover:bg-gray-800 rounded-lg py-2.5 font-medium transition-colors">
                    <FilePlus className="w-4 h-4" />
                    New Project
                </button>
            </div>

            <nav className="flex-1 px-2 space-y-1">
                <SidebarItem icon={Home} label="Home" href="/home" active />
                <SidebarItem icon={ImageIcon} label="Inspiration" href="#" />
                <SidebarItem icon={CreditCard} label="Subscription" href="#" />
                <SidebarItem icon={Newspaper} label="News" href="#" />
            </nav>

            <div className="p-4 border-t border-gray-100">
                <SidebarItem icon={Settings} label="Settings" href="#" />
                <SidebarItem icon={LogOut} label="Log out" href="#" />
            </div>
        </aside>
    )
}

function SidebarItem({ icon: Icon, label, href, active }: any) {
    return (
        <Link href={href} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-gray-100 text-black' : 'text-gray-500 hover:bg-gray-50 hover:text-black'}`}>
            <Icon className="w-5 h-5" />
            {label}
        </Link>
    )
}
