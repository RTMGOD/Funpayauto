import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Activity,
  BookOpen,
  DollarSign,
  Package,
  RefreshCw,
  TrendingUp,
  Wifi,
  WifiOff,
  Zap,
  Clock,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";

export default function Dashboard() {
  const [, navigate] = useLocation();
  const [refreshing, setRefreshing] = useState(false);

  const accountQuery = trpc.account.get.useQuery();
  const activityQuery = trpc.activity.list.useQuery({ limit: 5 });
  const schedulesQuery = trpc.raiser.schedules.useQuery();
  const jobsQuery = trpc.publish.jobs.useQuery();
  const lotsQuery = trpc.lots.list.useQuery();
  const refreshMutation = trpc.account.refreshStats.useMutation();
  const raiseNowMutation = trpc.raiser.raiseNow.useMutation();
  const utils = trpc.useUtils();

  const account = accountQuery.data;
  const activity = activityQuery.data || [];
  const schedules = schedulesQuery.data || [];
  const jobs = jobsQuery.data || [];
  const lots = lotsQuery.data || [];

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await refreshMutation.mutateAsync();
      if (result) {
        toast.success(`Обновлено: ${result.username}, баланс: ${result.balance}`);
        await utils.account.get.invalidate();
      }
    } catch {
      toast.error("Ошибка обновления");
    } finally {
      setRefreshing(false);
    }
  };

  const handleRaiseNow = async (categoryId: string) => {
    try {
      const result = await raiseNowMutation.mutateAsync({ categoryId });
      if (result.success) {
        toast.success("Лоты подняты!");
        await utils.raiser.schedules.invalidate();
        await utils.activity.list.invalidate();
      } else {
        toast.error(result.message);
      }
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка поднятия");
    }
  };

  const stats = [
    {
      label: "Баланс",
      value: account?.balance || "—",
      icon: DollarSign,
      color: "text-accent",
      bg: "bg-accent/10",
    },
    {
      label: "Активных лотов",
      value: lots.filter((l) => l.isActive).length || "—",
      icon: Package,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Расписаний поднятия",
      value: schedules.filter((s) => s.isEnabled).length,
      icon: TrendingUp,
      color: "text-yellow-400",
      bg: "bg-yellow-400/10",
    },
    {
      label: "Публикаций всего",
      value: jobs.length,
      icon: Zap,
      color: "text-purple-400",
      bg: "bg-purple-400/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Дашборд</h1>
          <p className="text-muted-foreground text-sm mt-1">Обзор вашего FunPay аккаунта</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          className="border-border hover:border-primary/50"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Обновить
        </Button>
      </div>

      {/* Account status card */}
      {!account ? (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex items-center gap-4 py-5">
            <AlertCircle className="w-8 h-8 text-destructive flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium text-foreground">Golden Key не настроен</p>
              <p className="text-sm text-muted-foreground">Перейдите в настройки чтобы подключить FunPay аккаунт</p>
            </div>
            <Button size="sm" onClick={() => navigate("/settings")} className="bg-primary hover:bg-primary/90">
              Настроить
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-accent/30 bg-accent/5">
          <CardContent className="flex items-center gap-4 py-5">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              {account.isOnline ? (
                <Wifi className="w-5 h-5 text-accent" />
              ) : (
                <WifiOff className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">{account.username || "Аккаунт"}</span>
                <Badge variant="outline" className="border-accent/50 text-accent text-xs">
                  {account.isOnline ? "Онлайн" : "Оффлайн"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                ID: {account.funpayUserId || "—"} · Обновлено:{" "}
                {account.lastChecked ? new Date(account.lastChecked).toLocaleTimeString("ru") : "—"}
              </p>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-foreground">{account.balance || "0 ₽"}</div>
              <div className="text-xs text-muted-foreground">Баланс</div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border bg-card card-hover">
            <CardContent className="py-4 px-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted-foreground">{stat.label}</span>
                <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Raise schedules */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Авто-поднятие
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/settings")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Настроить
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {schedules.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Нет активных расписаний</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3 text-xs"
                  onClick={() => navigate("/settings")}
                >
                  Добавить расписание
                </Button>
              </div>
            ) : (
              schedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {schedule.categoryName || schedule.categoryId}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      Каждые {schedule.intervalMinutes} мин
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        schedule.isEnabled
                          ? "border-accent/50 text-accent text-xs"
                          : "border-border text-muted-foreground text-xs"
                      }
                    >
                      {schedule.isEnabled ? "Активно" : "Пауза"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-primary hover:bg-primary/10"
                      onClick={() => handleRaiseNow(schedule.categoryId)}
                      disabled={raiseNowMutation.isPending}
                    >
                      Поднять
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                Последние действия
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/activity")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Все
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {activity.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Нет активности</p>
              </div>
            ) : (
              activity.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 py-2">
                  <div className="mt-0.5">
                    {entry.isError ? (
                      <AlertCircle className="w-4 h-4 text-destructive" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-accent" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{entry.title}</p>
                    {entry.message && (
                      <p className="text-xs text-muted-foreground truncate">{entry.message}</p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {new Date(entry.createdAt).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Быстрые действия</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Библиотека товаров", icon: BookOpen, path: "/library", color: "text-primary" },
              { label: "Массовая публикация", icon: Zap, path: "/publish", color: "text-yellow-400" },
              { label: "Управление лотами", icon: Package, path: "/lots", color: "text-accent" },
              { label: "Настройки", icon: TrendingUp, path: "/settings", color: "text-purple-400" },
            ].map((action) => (
              <button
                key={action.path}
                onClick={() => navigate(action.path)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-secondary/30 hover:border-primary/40 hover:bg-primary/5 transition-all duration-200"
              >
                <action.icon className={`w-6 h-6 ${action.color}`} />
                <span className="text-xs font-medium text-foreground text-center">{action.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
