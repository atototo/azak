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
    X,
    Trophy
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
        { name: "모델 평가", href: "/evaluations", icon: Trophy, roles: ["user", "admin"] },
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
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
                <Link href="/" className="flex items-center gap-2 overflow-hidden" onClick={onItemClick}>
                    <div className="flex-shrink-0 w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                        <Cookie className="w-5 h-5 text-primary-foreground" />
                    </div>
                    {!isCollapsed && (
                        <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="text-lg font-bold font-heading text-primary"
                        >
                            아작 AZAK
                        </motion.span>
                    )}
                </Link>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="hidden md:flex text-muted-foreground hover:text-primary hover:bg-secondary"
                >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </Button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto no-scrollbar">
                {filteredNav.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link key={item.name} href={item.href} onClick={onItemClick}>
                            <span className={cn(
                                "group flex items-center px-3 py-2.5 text-sm font-medium transition-all",
                                isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                            )}>
                                <item.icon className={cn(
                                    "flex-shrink-0 w-5 h-5 mr-3 transition-colors",
                                    isActive ? "text-primary-foreground" : "group-hover:text-primary"
                                )} />
                                {!isCollapsed && <span>{item.name}</span>}
                            </span>
                        </Link>
                    );
                })}

                {/* Admin Section */}
                {isAdmin && !isCollapsed && (
                    <div className="pt-6 pb-2 px-3">
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                            Admin
                        </div>
                    </div>
                )}

                {isAdmin && adminNavigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link key={item.name} href={item.href} onClick={onItemClick}>
                            <span className={cn(
                                "group flex items-center px-3 py-2.5 text-sm font-medium transition-all",
                                isActive
                                    ? "bg-accent/20 text-accent border-l-2 border-accent"
                                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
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

            {/* User Section */}
            <div className="p-3 border-t border-border">
                {user ? (
                    <div className={cn(
                        "flex items-center gap-3",
                        isCollapsed && "justify-center"
                    )}>
                        <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground border border-border">
                            {user.nickname[0]}
                        </div>
                        {!isCollapsed && (
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{user.nickname}</p>
                                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{user.role}</p>
                            </div>
                        )}
                        {!isCollapsed && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => logout()}
                                className="text-muted-foreground hover:text-price-up hover:bg-price-up/10"
                            >
                                <LogOut className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                ) : (
                    <Link href="/login" className="w-full" onClick={onItemClick}>
                        <Button variant="outline" className="w-full justify-start gap-3 border-border hover:bg-secondary hover:border-primary">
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
                    className="bg-card border border-border hover:bg-secondary hover:border-primary transition-all h-10 w-10"
                >
                    <Menu className="w-5 h-5 text-foreground" />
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
                            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden"
                        />
                        <motion.aside
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border md:hidden"
                        >
                            <div className="absolute top-3 right-3">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setMobileOpen(false)}
                                    className="hover:bg-secondary"
                                >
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
                "hidden md:flex flex-col sticky top-0 h-screen transition-all duration-300 border-r border-border bg-card z-40",
                isCollapsed ? "w-20" : "w-60",
                className
            )}>
                <SidebarContent />
            </aside>
        </>
    );
}
