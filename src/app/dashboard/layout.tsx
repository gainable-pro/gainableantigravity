"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    UserCircle,
    Activity,
    Building2,
    Image as ImageIcon,
    CreditCard,
    Search,
    LogOut,
    FileText,
    Inbox,
    Shield,
    Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetClose
} from "@/components/ui/sheet";
import { useState, useEffect } from "react";
import { MobileBottomNav } from "@/components/dashboard/mobile-bottom-nav";

const sidebarItems = [
    { label: "Mon Profil", icon: UserCircle, href: "/dashboard" },
    { label: "Demandes / Leads", icon: Inbox, href: "/dashboard/leads" },
    { label: "Mes Médias", icon: ImageIcon, href: "/dashboard/media" },
    { label: "Articles SEO", icon: FileText, href: "/dashboard/articles" },
    { label: "Factures", icon: CreditCard, href: "/dashboard/factures" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [isAdmin, setIsAdmin] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        fetch('/api/dashboard/profile')
            .then(res => {
                if (res.status === 401) {
                    const nextPath = typeof window !== "undefined" ? window.location.pathname : "/dashboard";
                    window.location.href = `/auth/login?redirect=${encodeURIComponent(nextPath)}`;
                    return null;
                }
                return res.json();
            })
            .then(data => {
                if (data?.user?.role?.toLowerCase() === 'admin') {
                    setIsAdmin(true);
                }
            })
            .catch(err => console.error(err));
    }, []);

    const NavigationContent = () => (
        <div className="flex flex-col h-full">
            <div className="px-6 py-5 border-b border-slate-200/80">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D59B2B]">
                    Portail Partenaire
                </p>
                <h1 className="text-lg font-bold text-[#1F2D3D] mt-0.5">Espace Pro</h1>
                <p className="text-xs text-slate-500 mt-0.5">Gérez votre visibilité et vos demandes</p>
            </div>

            <nav className="flex-1 p-3 space-y-1">
                {isAdmin && (
                    <Link href="/admin" onClick={() => setOpen(false)}>
                        <span className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#162230] hover:bg-[#1F2D3D] border border-slate-700 transition-colors mb-3">
                            <Shield className="w-4 h-4 text-[#D59B2B]" />
                            Administration
                        </span>
                    </Link>
                )}
                {sidebarItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));
                    return (
                        <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                            <span className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${isActive
                                ? "bg-[#1F2D3D] text-white shadow-xs"
                                : "text-slate-600 hover:bg-slate-100/80 hover:text-[#1F2D3D]"
                                }`}>
                                <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#D59B2B]" : "text-slate-400"}`} />
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-3 border-t border-slate-200/80">
                <Button
                    variant="ghost"
                    onClick={async () => {
                        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                        window.location.href = "/auth/login";
                    }}
                    className="w-full justify-start gap-2.5 text-slate-600 hover:text-red-700 hover:bg-red-50/80 rounded-lg text-sm font-medium"
                >
                    <LogOut className="w-4 h-4" />
                    Déconnexion
                </Button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col w-full overflow-x-hidden">
            {/* Mobile Header */}
            <div className="md:hidden bg-white border-b border-slate-200/80 px-4 py-3.5 flex items-center justify-center sticky top-0 z-40 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <h1 className="text-base font-bold text-[#1F2D3D] tracking-tight">Espace Pro</h1>
            </div>

            <div className="flex flex-1 w-full min-w-0">
                {/* Desktop Sidebar */}
                <aside className="w-64 bg-white border-r border-slate-200/80 hidden md:flex flex-col h-full sticky top-0">
                    <NavigationContent />
                </aside>

                {/* Main Content */}
                <main className="flex-1 min-w-0 overflow-x-hidden p-4 md:p-8 pb-24 md:pb-8">
                    <div className="max-w-5xl mx-auto">
                        {children}
                    </div>
                </main>
            </div>
            <MobileBottomNav />
        </div>
    );
}
