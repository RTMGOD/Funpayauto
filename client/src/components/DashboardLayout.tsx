import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Gauge,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "./ui/button";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";

const navItems = [
  { icon: LayoutDashboard, label: "Дашборд", path: "/dashboard" },
  { icon: Settings, label: "Настройки", path: "/settings" },
  { icon: BookOpen, label: "Библиотека", path: "/library" },
  { icon: Zap, label: "Публикация", path: "/publish" },
  { icon: Package, label: "Мои лоты", path: "/lots" },
  { icon: TrendingUp, label: "Авто-поднятие", path: "/dashboard#raiser" },
  { icon: Activity, label: "Лог активности", path: "/activity" },
  { icon: MessageSquare, label: "Чаты", path: "/chats" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [location, navigate] = useLocation();
  const { loading, user, logout } = useAuth();
  const accountQuery = trpc.account.get.useQuery(undefined, { enabled: !!user });

  if (loading) return <DashboardLayoutSkeleton />;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="text-4xl font-bold gradient-text">FunPay Automator</div>
          <p className="text-muted-foreground">Войдите чтобы продолжить</p>
          <Button onClick={() => (window.location.href = getLoginUrl())} className="bg-primary hover:bg-primary/90">
            Войти
          </Button>
        </div>
      </div>
    );
  }

  const account = accountQuery.data;

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col border-r border-border bg-sidebar transition-all duration-300 relative",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          {!collapsed && (
            <div>
              <div className="font-bold text-sm text-foreground">FunPay</div>
              <div className="text-xs text-primary font-semibold">Automator</div>
            </div>
          )}
        </div>

        {/* Account status */}
        {!collapsed && account && (
          <div className="mx-3 mt-3 p-3 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-accent pulse-online flex-shrink-0" />
              <span className="text-xs font-medium text-foreground truncate">{account.username || "Аккаунт"}</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {account.balance || "Баланс не загружен"}
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.path || (item.path !== "/dashboard" && location.startsWith(item.path.split("#")[0]));
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path.split("#")[0])}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150",
                  isActive
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
              >
                <item.icon className={cn("w-4 h-4 flex-shrink-0", isActive && "text-primary")} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-2 py-3 border-t border-border space-y-1">
          {!collapsed && (
            <div className="px-3 py-2 text-xs text-muted-foreground truncate">
              {user.name || user.email}
            </div>
          )}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Выйти</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-secondary border border-border flex items-center justify-center hover:bg-primary/20 transition-colors z-10"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3 border-b border-border bg-background/80 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">
              {navItems.find((n) => location.startsWith(n.path.split("#")[0]))?.label || "FunPay Automator"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {account && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>FunPay подключён</span>
              </div>
            )}
            {!account && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-destructive" />
                <span>Не подключён</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
