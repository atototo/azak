"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    TrendingUp,
    History,
    Settings,
    Users,
    LineChart,
    ShieldCheck,
    ChevronLeft,
    ChevronRight,
    Cookie,
    Bot,
    FlaskConical,
    LogOut,
    Menu,
    X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/app/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";

interface SidebarProps {
    className?: string;
}

export default function Sidebar({ className }: SidebarProps) {
    const pathname = usePathname();
    const { user, isAdmin, logout } = useAuth();
    const [isCollapsed, setIsCollapsed] = React.useState(false);
    const [mobileOpen, setMobileOpen] = React.useState(false);

    const navigation = [
        { name: "대시보드", href: "/", icon: LayoutDashboard, roles: ["user", "admin"] },
        { name: "종목 분석", href: "/stocks", icon: TrendingUp, roles: ["user", "admin"] },
        { name: "예측 이력", href: "/predictions", icon: History, roles: ["admin"] },
        { name: "모델 관리", href: "/models", icon: Bot, roles: ["admin"] },
        { name: "A/B 설정", href: "/ab-config", icon: FlaskConical, roles: ["admin"] },
    ];

    const adminNavigation = [
        { name: "관리자 홈", href: "/admin/dashboard", icon: Settings },
        { name: "종목 관리", href: "/admin/stocks", icon: LineChart },
        { name: "모델 평가", href: "/admin/evaluations", icon: ShieldCheck },
        { name: "사용자 관리", href: "/admin/users", icon: Users },
    ];

    const filteredNav = navigation.filter(item => item.roles.includes(user?.role || "user"));

    const SidebarContent = ({ onItemClick }: { onItemClick?: () => void }) => (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 mb-4">
                <Link href="/" className="flex items-center gap-2 overflow-hidden" onClick={onItemClick}>
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg gold-gradient flex items-center justify-center shadow-lg">
                        <Cookie className="w-5 h-5 text-indigo-950" />
                    </div>
                    {!isCollapsed && (
                        <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="text-xl font-bold font-heading gold-gradient bg-clip-text text-transparent"
                        >
                            아작 AZAK
                        </motion.span>
                    )}
                </Link>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="hidden md:flex text-muted-foreground hover:text-primary"
                >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </Button>
            </div>

            <nav className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar">
                {filteredNav.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link key={item.name} href={item.href} onClick={onItemClick}>
                            <span className={cn(
                                "group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                                isActive
                                    ? "bg-primary text-primary-foreground shadow-md"
                                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                            )}>
                                <item.icon className={cn(
                                    "flex-shrink-0 w-5 h-5 mr-3 transition-colors",
                                    isActive ? "text-primary-foreground" : "group-hover:text-primary"
                                )} />
                                {!isCollapsed && <span>{item.name}</span>}
                                {isActive && !isCollapsed && (
                                    <motion.div
                                        layoutId="sidebar-active"
                                        className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-foreground"
                                    />
                                )}
                            </span>
                        </Link>
                    );
                })}

                {isAdmin && !isCollapsed && (
                    <div className="mt-8 mb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Admin
                    </div>
                )}

                {isAdmin && adminNavigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link key={item.name} href={item.href} onClick={onItemClick}>
                            <span className={cn(
                                "group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                                isActive
                                    ? "bg-accent/20 text-accent border border-accent/30 shadow-sm shadow-accent/10"
                                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                            )}>
                                <item.icon className={cn(
                                    "flex-shrink-0 w-5 h-5 mr-3 transition-colors",
                                    isActive ? "text-accent" : "group-hover:text-accent"
                                )} />
                                {!isCollapsed && <span>{item.name}</span>}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-white/5 space-y-4">
                {user ? (
                    <div className={cn(
                        "flex items-center gap-3",
                        isCollapsed && "justify-center"
                    )}>
                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold ring-1 ring-white/10">
                            {user.nickname[0]}
                        </div>
                        {!isCollapsed && (
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{user.nickname}</p>
                                <p className="text-xs text-muted-foreground truncate">{user.role}</p>
                            </div>
                        )}
                        {!isCollapsed && (
                            <Button variant="ghost" size="icon" onClick={() => logout()} className="text-muted-foreground hover:text-destructive">
                                <LogOut className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                ) : (
                    <Link href="/login" className="w-full" onClick={onItemClick}>
                        <Button variant="outline" className="w-full justify-start gap-3">
                            <LogOut className="w-4 h-4" />
                            {!isCollapsed && <span>로그인</span>}
                        </Button>
                    </Link>
                )}
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile Toggle */}
            <div className="fixed top-3 left-3 z-[60] md:hidden">
                <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setMobileOpen(true)}
                    className="bg-slate-900/90 backdrop-blur-xl border-white/20 shadow-2xl hover:bg-slate-800 transition-all active:scale-90 h-10 w-10"
                >
                    <Menu className="w-6 h-6 text-white" />
                </Button>
            </div>

            {/* Mobile Sidebar Overlay */}
            <AnimatePresence>
                {mobileOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setMobileOpen(false)}
                            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
                        />
                        <motion.aside
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 border-r border-white/10 md:hidden"
                        >
                            <div className="absolute top-4 right-4 focus:outline-none">
                                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)}>
                                    <X className="w-5 h-5 text-muted-foreground" />
                                </Button>
                            </div>
                            <SidebarContent onItemClick={() => setMobileOpen(false)} />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* Desktop Sidebar */}
            <aside className={cn(
                "hidden md:flex flex-col sticky top-0 h-screen transition-all duration-300 border-r border-white/10 bg-slate-950/50 backdrop-blur-xl z-40",
                isCollapsed ? "w-20" : "w-64",
                className
            )}>
                <SidebarContent />
            </aside>
        </>
    );
}
