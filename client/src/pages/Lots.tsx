import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Package, RefreshCw, Search, Edit2, Check, X } from "lucide-react";
import { useState } from "react";

export default function Lots() {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [syncing, setSyncing] = useState(false);

  const lotsQuery = trpc.lots.list.useQuery();
  const syncMutation = trpc.lots.sync.useMutation();
  const toggleMutation = trpc.lots.toggleActive.useMutation();
  const updatePriceMutation = trpc.lots.updatePrice.useMutation();
  const utils = trpc.useUtils();

  const lots = lotsQuery.data || [];
  const filtered = lots.filter(
    (l) => !search || l.title?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await syncMutation.mutateAsync();
      toast.success(`Синхронизировано ${result.synced} лотов`);
      await utils.lots.list.invalidate();
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка синхронизации");
    } finally {
      setSyncing(false);
    }
  };

  const handleToggle = async (id: number, isActive: boolean) => {
    try {
      await toggleMutation.mutateAsync({ id, isActive: !isActive });
      await utils.lots.list.invalidate();
      toast.success(isActive ? "Лот деактивирован" : "Лот активирован");
    } catch {
      toast.error("Ошибка");
    }
  };

  const handleSavePrice = async (id: number) => {
    const price = parseFloat(editPrice);
    if (isNaN(price) || price < 0) { toast.error("Неверная цена"); return; }
    try {
      await updatePriceMutation.mutateAsync({ id, price });
      toast.success("Цена обновлена");
      setEditingId(null);
      await utils.lots.list.invalidate();
    } catch {
      toast.error("Ошибка");
    }
  };

  const activeLots = lots.filter((l) => l.isActive).length;
  const totalLots = lots.length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Мои лоты</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {activeLots} активных из {totalLots}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={syncing}
          className="border-border hover:border-primary/50"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? "animate-spin" : ""}`} />
          Синхронизировать
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Всего лотов", value: totalLots, color: "text-foreground" },
          { label: "Активных", value: activeLots, color: "text-accent" },
          { label: "Неактивных", value: totalLots - activeLots, color: "text-muted-foreground" },
        ].map((stat) => (
          <Card key={stat.label} className="border-border bg-card">
            <CardContent className="py-4 px-5 text-center">
              <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по названию..."
          className="pl-9 bg-input border-border text-foreground"
        />
      </div>

      {/* Lots table */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            Список лотов
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lotsQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 rounded-lg bg-secondary/30 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">
                {lots.length === 0
                  ? "Нет лотов. Нажмите «Синхронизировать» чтобы загрузить лоты с FunPay."
                  : "Лоты не найдены"}
              </p>
              {lots.length === 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={handleSync}
                  disabled={syncing}
                >
                  Синхронизировать
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((lot) => (
                <div
                  key={lot.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/20 hover:bg-secondary/30 transition-colors"
                >
                  {/* Status */}
                  <Switch
                    checked={lot.isActive ?? false}
                    onCheckedChange={() => handleToggle(lot.id, lot.isActive ?? false)}
                    className="flex-shrink-0"
                  />

                  {/* Title */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {lot.title || `Лот #${lot.funpayLotId}`}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {lot.categoryName && (
                        <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                          {lot.categoryName}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">ID: {lot.funpayLotId}</span>
                    </div>
                  </div>

                  {/* Price edit */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {editingId === lot.id ? (
                      <div className="flex items-center gap-1">
                        <Input
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-20 h-7 text-xs bg-input border-border text-foreground"
                          type="number"
                          step="0.1"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSavePrice(lot.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-accent hover:bg-accent/10"
                          onClick={() => handleSavePrice(lot.id)}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-muted-foreground hover:bg-secondary"
                          onClick={() => setEditingId(null)}
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingId(lot.id);
                          setEditPrice(String(lot.price || 0));
                        }}
                        className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-secondary/50 transition-colors group"
                      >
                        <span className="text-sm font-medium text-accent">
                          {lot.price ? `${lot.price} ₽` : "—"}
                        </span>
                        <Edit2 className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    )}
                  </div>

                  {/* Active badge */}
                  <Badge
                    variant="outline"
                    className={`text-xs flex-shrink-0 ${
                      lot.isActive
                        ? "border-accent/50 text-accent"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {lot.isActive ? "Активен" : "Неактивен"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
