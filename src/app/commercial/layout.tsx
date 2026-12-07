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
        <div className="min-h-screen bg-slate-50 flex">
            {/* Sidebar */}
            <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col fixed h-full z-10">
                <div className="p-6 border-b border-slate-800">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <span className="bg-blue-600 text-white p-1.5 rounded-lg text-sm">CRM</span>
                        Gainable.fr
                    </h2>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href || (item.href !== "/commercial" && pathname.startsWith(item.href));
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl transition-colors ${
                                    isActive 
                                    ? item.highlight
                                        ? "bg-amber-500 text-slate-950 font-bold"
                                        : "bg-blue-600 text-white" 
                                    : item.highlight
                                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25"
                                        : "hover:bg-slate-800 hover:text-white"
                                }`}
                            >
                                <span className="flex items-center gap-3 min-w-0">
                                    <item.icon className="h-5 w-5 shrink-0" />
                                    <span className="font-medium truncate">{item.name}</span>
                                </span>
                                {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
                                    <span className={`px-2 py-0.5 text-[11px] font-extrabold rounded-full ${
                                        isActive ? "bg-slate-950 text-amber-300" : "bg-amber-500 text-slate-950"
                                    }`}>
                                        {item.badgeCount}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-slate-800">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-3 w-full text-left rounded-xl transition-colors hover:bg-slate-800 text-red-400 hover:text-red-300"
                    >
                        <LogOut className="h-5 w-5" />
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
