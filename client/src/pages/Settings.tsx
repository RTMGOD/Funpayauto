import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Key, Plus, Trash2, TrendingUp, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function Settings() {
  const [goldenKey, setGoldenKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [newCategoryId, setNewCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newInterval, setNewInterval] = useState("60");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const accountQuery = trpc.account.get.useQuery();
  const schedulesQuery = trpc.raiser.schedules.useQuery();
  const categoriesQuery = trpc.categories.list.useQuery();
  const saveKeyMutation = trpc.account.saveKey.useMutation();
  const testMutation = trpc.account.testConnection.useMutation();
  const upsertScheduleMutation = trpc.raiser.upsertSchedule.useMutation();
  const deleteScheduleMutation = trpc.raiser.deleteSchedule.useMutation();
  const utils = trpc.useUtils();

  const account = accountQuery.data;
  const schedules = schedulesQuery.data || [];
  const categories = categoriesQuery.data || [];

  const handleSaveKey = async () => {
    if (!goldenKey.trim()) return;
    setSaving(true);
    try {
      const result = await saveKeyMutation.mutateAsync({ goldenKey: goldenKey.trim() });
      toast.success(`Подключено: ${result.username} · ${result.balance}`);
      setGoldenKey("");
      await utils.account.get.invalidate();
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка подключения");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const result = await testMutation.mutateAsync();
      toast.success(`Соединение активно: ${result.username}`);
      await utils.account.get.invalidate();
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка соединения");
    } finally {
      setTesting(false);
    }
  };

  const handleAddSchedule = async () => {
    if (!newCategoryId) {
      toast.error("Выберите категорию");
      return;
    }
    try {
      const cat = categories.find((c) => c.id === newCategoryId);
      await upsertScheduleMutation.mutateAsync({
        categoryId: newCategoryId,
        categoryName: cat?.name || newCategoryName,
        intervalMinutes: parseInt(newInterval, 10) || 60,
        isEnabled: true,
      });
      toast.success("Расписание добавлено");
      setNewCategoryId("");
      setNewCategoryName("");
      await utils.raiser.schedules.invalidate();
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка");
    }
  };

  const handleToggleSchedule = async (schedule: typeof schedules[0]) => {
    try {
      await upsertScheduleMutation.mutateAsync({
        categoryId: schedule.categoryId,
        categoryName: schedule.categoryName || undefined,
        intervalMinutes: schedule.intervalMinutes,
        isEnabled: !schedule.isEnabled,
      });
      await utils.raiser.schedules.invalidate();
    } catch {
      toast.error("Ошибка");
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    try {
      await deleteScheduleMutation.mutateAsync({ id });
      toast.success("Расписание удалено");
      await utils.raiser.schedules.invalidate();
    } catch {
      toast.error("Ошибка");
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Настройки</h1>
        <p className="text-muted-foreground text-sm mt-1">Подключение к FunPay и расписание авто-поднятия</p>
      </div>

      {/* Golden Key */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Key className="w-4 h-4 text-primary" />
            FunPay Golden Key
          </CardTitle>
          <CardDescription>
            Ваш персональный ключ для авторизации в FunPay. Найти его можно в настройках аккаунта FunPay.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current account status */}
          {account && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/10 border border-accent/30">
              <CheckCircle2 className="w-5 h-5 text-accent flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{account.username}</p>
                <p className="text-xs text-muted-foreground">
                  Баланс: {account.balance} · ID: {account.funpayUserId}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={handleTest} disabled={testing} className="text-xs">
                {testing ? "Проверка..." : "Проверить"}
              </Button>
            </div>
          )}

          {!account && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-foreground">Аккаунт не подключён</p>
            </div>
          )}

          {/* Key input */}
          <div className="space-y-2">
            <Label className="text-sm text-foreground">
              {account ? "Обновить Golden Key" : "Введите Golden Key"}
            </Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  type={showKey ? "text" : "password"}
                  value={goldenKey}
                  onChange={(e) => setGoldenKey(e.target.value)}
                  placeholder="Вставьте ваш golden_key..."
                  className="bg-input border-border text-foreground pr-10 font-mono text-sm"
                  onKeyDown={(e) => e.key === "Enter" && handleSaveKey()}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <Button
                onClick={handleSaveKey}
                disabled={!goldenKey.trim() || saving}
                className="bg-primary hover:bg-primary/90"
              >
                {saving ? "Подключение..." : "Подключить"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Golden Key хранится в зашифрованном виде и используется только для запросов к FunPay.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Raise schedules */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Авто-поднятие лотов
          </CardTitle>
          <CardDescription>
            Настройте расписание автоматического поднятия лотов в топ поиска.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add new schedule */}
          <div className="p-4 rounded-lg border border-dashed border-border bg-secondary/20 space-y-3">
            <p className="text-sm font-medium text-foreground">Добавить расписание</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Категория FunPay</Label>
                <Select value={newCategoryId} onValueChange={setNewCategoryId}>
                  <SelectTrigger className="bg-input border-border text-foreground text-sm">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id} className="text-foreground">
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Интервал (минуты)</Label>
                <Select value={newInterval} onValueChange={setNewInterval}>
                  <SelectTrigger className="bg-input border-border text-foreground text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {[15, 30, 60, 120, 180, 360, 720, 1440].map((m) => (
                      <SelectItem key={m} value={String(m)} className="text-foreground">
                        {m < 60 ? `${m} мин` : `${m / 60} ч`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button
              size="sm"
              onClick={handleAddSchedule}
              disabled={!newCategoryId || upsertScheduleMutation.isPending}
              className="bg-primary hover:bg-primary/90"
            >
              <Plus className="w-4 h-4 mr-1" />
              Добавить
            </Button>
          </div>

          {/* Existing schedules */}
          {schedules.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Нет активных расписаний</p>
            </div>
          ) : (
            <div className="space-y-2">
              {schedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/20"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {schedule.categoryName || schedule.categoryId}
                      </span>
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
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Каждые {schedule.intervalMinutes} мин
                      {schedule.lastRaisedAt && (
                        <> · Последнее: {new Date(schedule.lastRaisedAt).toLocaleString("ru")}</>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={schedule.isEnabled ?? false}
                      onCheckedChange={() => handleToggleSchedule(schedule)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteSchedule(schedule.id)}
                      className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
