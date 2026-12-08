"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { 
    LayoutDashboard, 
    Users, 
    BookOpen, 
    LogOut,
    PlayCircle,
    User,
    BookMarked,
    Globe,
    Flame
} from "lucide-react";

export default function CommercialLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname() || "";
    const router = useRouter();
    const [canViewCvcCampaigns, setCanViewCvcCampaigns] = useState(false);
    const [hotCvcCount, setHotCvcCount] = useState(0);

    useEffect(() => {
        if (pathname === "/commercial/login") return;
        fetch("/api/commercial/cvc-campaigns?checkAccess=1")
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
                if (d?.allowed) {
                    setCanViewCvcCampaigns(true);
                    setHotCvcCount(d.hotCount || 0);
                } else {
                    setCanViewCvcCampaigns(false);
                }
            })
            .catch(() => {});
    }, [pathname]);

    // Do not show sidebar on login page
    if (pathname === "/commercial/login") {
        return <>{children}</>;
    }

    const navItems: Array<{ name: string; href: string; icon: any; badgeCount?: number; highlight?: boolean }> = [
        { name: "Dashboard", href: "/commercial", icon: LayoutDashboard },
        { name: "Prospects", href: "/commercial/prospects", icon: Users },
        ...(canViewCvcCampaigns
            ? [
                  {
                      name: "Campagnes & Clics CVC",
                      href: "/commercial/campagnes-cvc",
                      icon: Flame,
                      badgeCount: hotCvcCount,
                      highlight: true,
                  },
              ]
            : []),
        { name: "International APIFY", href: "/commercial/prospecter-apify", icon: Globe },
        { name: "Playbook", href: "/commercial/playbook", icon: BookMarked },
        { name: "Démonstration", href: "/commercial/demo", icon: PlayCircle },
        { name: "Mon Profil", href: "/commercial/profile", icon: User },
        { name: "Ressources", href: "/commercial/resources", icon: BookOpen },
    ];

    const handleLogout = async () => {
        // Appeler la route de déconnexion si elle existe, ou effacer le cookie côté client (bien que le cookie soit HTTP-only).
        // En l'absence de route de déconnexion dédiée, on peut faire un fetch vers un endpoint logout qui clear le cookie.
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push("/commercial/login");
        router.refresh();
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex">
            {/* Sidebar */}
            <aside className="w-64 bg-[#162230] text-slate-300 flex flex-col fixed h-full z-10 border-r border-slate-800/80">
                <div className="px-6 py-5 border-b border-white/10">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D59B2B] mb-1">
                        Portail Commercial
                    </p>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2 tracking-tight">
                        <span>Gainable.fr</span>
                        <span className="bg-[#D59B2B]/15 text-[#D59B2B] border border-[#D59B2B]/30 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                            CRM
                        </span>
                    </h2>
                </div>

                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href || (item.href !== "/commercial" && pathname.startsWith(item.href));
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm transition-all ${
                                    isActive
                                        ? item.highlight
                                            ? "bg-[#D59B2B] text-[#162230] font-semibold shadow-xs"
                                            : "bg-white/10 text-white font-semibold border-l-2 border-[#D59B2B]"
                                        : item.highlight
                                            ? "bg-[#D59B2B]/10 text-[#D59B2B] border border-[#D59B2B]/25 hover:bg-[#D59B2B]/20"
                                            : "text-slate-300 hover:bg-white/5 hover:text-white"
                                }`}
                            >
                                <span className="flex items-center gap-3 min-w-0">
                                    <item.icon className={`h-4 w-4 shrink-0 ${isActive ? (item.highlight ? "text-[#162230]" : "text-[#D59B2B]") : "text-slate-400"}`} />
                                    <span className="truncate">{item.name}</span>
                                </span>
                                {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
                                    <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                                        isActive ? "bg-[#162230] text-[#D59B2B]" : "bg-[#D59B2B] text-[#162230]"
                                    }`}>
                                        {item.badgeCount}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-3 border-t border-white/10">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-3.5 py-2.5 w-full text-left rounded-lg text-sm transition-colors hover:bg-white/5 text-slate-400 hover:text-red-300 cursor-pointer"
                    >
                        <LogOut className="h-4 w-4" />
                        <span className="font-medium">Déconnexion</span>
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <main className="flex-1 ml-64 p-8">
                <div className="max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
