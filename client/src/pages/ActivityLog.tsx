import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Info,
  MessageSquare,
  Package,
  Trash2,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useState } from "react";

const TYPE_CONFIG = {
  raise: { icon: TrendingUp, color: "text-primary", bg: "bg-primary/10", label: "Поднятие" },
  publish: { icon: Zap, color: "text-yellow-400", bg: "bg-yellow-400/10", label: "Публикация" },
  error: { icon: AlertCircle, color: "text-destructive", bg: "bg-destructive/10", label: "Ошибка" },
  auth: { icon: CheckCircle2, color: "text-accent", bg: "bg-accent/10", label: "Авторизация" },
  lot_edit: { icon: Package, color: "text-purple-400", bg: "bg-purple-400/10", label: "Лоты" },
  chat: { icon: MessageSquare, color: "text-blue-400", bg: "bg-blue-400/10", label: "Чат" },
  system: { icon: Info, color: "text-muted-foreground", bg: "bg-secondary", label: "Система" },
};

type LogType = keyof typeof TYPE_CONFIG;

export default function ActivityLog() {
  const [filter, setFilter] = useState<LogType | "all">("all");
  const [clearing, setClearing] = useState(false);

  const activityQuery = trpc.activity.list.useQuery({ limit: 200 });
  const clearMutation = trpc.activity.clear.useMutation();
  const utils = trpc.useUtils();

  const entries = activityQuery.data || [];
  const filtered = filter === "all" ? entries : entries.filter((e) => e.type === filter);

  const handleClear = async () => {
    if (!confirm("Очистить весь лог активности?")) return;
    setClearing(true);
    try {
      await clearMutation.mutateAsync();
      toast.success("Лог очищен");
      await utils.activity.list.invalidate();
    } catch {
      toast.error("Ошибка");
    } finally {
      setClearing(false);
    }
  };

  const countByType = (type: LogType) => entries.filter((e) => e.type === type).length;
  const errorCount = entries.filter((e) => e.isError).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Лог активности</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {entries.length} записей
            {errorCount > 0 && <span className="text-destructive ml-2">· {errorCount} ошибок</span>}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={clearing || entries.length === 0}
          className="border-destructive/30 text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Очистить
        </Button>
      </div>

      {/* Type filters */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            filter === "all"
              ? "bg-primary/20 border-primary/50 text-primary"
              : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
          }`}
        >
          Все ({entries.length})
        </button>
        {(Object.keys(TYPE_CONFIG) as LogType[]).map((type) => {
          const config = TYPE_CONFIG[type];
          const count = countByType(type);
          if (count === 0) return null;
          return (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                filter === type
                  ? "bg-primary/20 border-primary/50 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {config.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Log entries */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Записи
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activityQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-secondary/30 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Нет записей</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((entry) => {
                const config = TYPE_CONFIG[entry.type as LogType] || TYPE_CONFIG.system;
                const Icon = config.icon;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
                      entry.isError ? "bg-destructive/5 border border-destructive/20" : "hover:bg-secondary/20"
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg ${config.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <Icon className={`w-3.5 h-3.5 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{entry.title}</span>
                        <Badge
                          variant="outline"
                          className={`text-xs ${entry.isError ? "border-destructive/50 text-destructive" : "border-border text-muted-foreground"}`}
                        >
                          {config.label}
                        </Badge>
                      </div>
                      {entry.message && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{entry.message}</p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0 font-mono">
                      {new Date(entry.createdAt).toLocaleString("ru", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
