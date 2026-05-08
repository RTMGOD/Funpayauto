import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Zap, BookOpen, DollarSign, Clock, Hash, CheckCircle2, AlertCircle, Shuffle } from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation, useSearch } from "wouter";

export default function Publish() {
  const [, navigate] = useLocation();
  const searchStr = useSearch();
  const preselectedIds = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const ids = params.get("ids");
    return ids ? ids.split(",").map(Number).filter(Boolean) : [];
  }, [searchStr]);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set(preselectedIds));
  const [categoryId, setCategoryId] = useState("");
  const [minPrice, setMinPrice] = useState("0.5");
  const [maxPrice, setMaxPrice] = useState("3.0");
  const [quantity, setQuantity] = useState("10");
  const [delaySeconds, setDelaySeconds] = useState("5");
  const [useUnique, setUseUnique] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [step, setStep] = useState<"select" | "configure" | "confirm">("select");

  const libraryQuery = trpc.library.list.useQuery();
  const categoriesQuery = trpc.categories.list.useQuery();
  const jobsQuery = trpc.publish.jobs.useQuery();
  const previewQuery = trpc.publish.previewPrices.useQuery(
    { minPrice: parseFloat(minPrice) || 0.5, maxPrice: parseFloat(maxPrice) || 3, count: parseInt(quantity) || 10 },
    { enabled: step === "confirm" }
  );
  const bulkPublishMutation = trpc.publish.bulkPublish.useMutation();
  const utils = trpc.useUtils();

  const items = libraryQuery.data || [];
  const categories = categoriesQuery.data || [];
  const jobs = jobsQuery.data || [];

  const selectedItems = items.filter((i) => selectedIds.has(i.id));
  const selectedCategory = categories.find((c) => c.id === categoryId);

  const toggleItem = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePublish = async () => {
    if (selectedIds.size === 0) { toast.error("Выберите товары"); return; }
    if (!categoryId) { toast.error("Выберите категорию"); return; }
    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);
    if (isNaN(min) || isNaN(max) || min >= max) { toast.error("Проверьте диапазон цен"); return; }

    setPublishing(true);
    try {
      const result = await bulkPublishMutation.mutateAsync({
        libraryItemIds: Array.from(selectedIds),
        categoryId,
        categoryName: selectedCategory?.name,
        minPrice: min,
        maxPrice: max,
        quantity: parseInt(quantity) || 10,
        delaySeconds: parseInt(delaySeconds) || 5,
        useUniqueDescriptions: useUnique,
      });
      toast.success(`Опубликовано ${result.published} лотов!`);
      await utils.publish.jobs.invalidate();
      await utils.activity.list.invalidate();
      setStep("select");
      setSelectedIds(new Set());
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка публикации");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Массовая публикация</h1>
        <p className="text-muted-foreground text-sm mt-1">Публикуйте лоты из библиотеки с рандомными ценами</p>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-4">
        {[
          { id: "select", label: "1. Выбор товаров" },
          { id: "configure", label: "2. Настройки" },
          { id: "confirm", label: "3. Подтверждение" },
        ].map((s) => (
          <div key={s.id} className="flex items-center gap-2">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step === s.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {s.id === "select" ? "1" : s.id === "configure" ? "2" : "3"}
            </div>
            <span className={`text-sm ${step === s.id ? "text-foreground font-medium" : "text-muted-foreground"}`}>
              {s.label}
            </span>
            {s.id !== "confirm" && <div className="w-8 h-px bg-border" />}
          </div>
        ))}
      </div>

      {/* Step 1: Select items */}
      {step === "select" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Выберите товары для публикации</p>
            <Button
              size="sm"
              onClick={() => { if (selectedIds.size > 0) setStep("configure"); else toast.error("Выберите хотя бы один товар"); }}
              className="bg-primary hover:bg-primary/90"
              disabled={selectedIds.size === 0}
            >
              Далее ({selectedIds.size})
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {items.map((item) => {
              const isSelected = selectedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected ? "border-primary/60 bg-primary/5" : "border-border bg-card hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${isSelected ? "bg-primary border-primary" : "border-border"}`}>
                      {isSelected && <div className="w-2 h-2 bg-white rounded-sm" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground line-clamp-1">{item.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs border-border text-muted-foreground">{item.category}</Badge>
                        <span className="text-xs text-accent">{item.defaultMinPrice}–{item.defaultMaxPrice} ₽</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Configure */}
      {step === "configure" && (
        <div className="space-y-4 max-w-xl">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => setStep("select")} className="text-muted-foreground">← Назад</Button>
            <Button size="sm" onClick={() => setStep("confirm")} className="bg-primary hover:bg-primary/90">Далее →</Button>
          </div>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2"><BookOpen className="w-4 h-4 text-primary" />Выбрано товаров: {selectedIds.size}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-sm text-foreground flex items-center gap-1.5"><Hash className="w-3.5 h-3.5" />Категория FunPay</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="bg-input border-border text-foreground">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id} className="text-foreground">{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm text-foreground flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" />Мин. цена (₽)</Label>
                  <Input value={minPrice} onChange={(e) => setMinPrice(e.target.value)} type="number" step="0.1" min="0" className="bg-input border-border text-foreground" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm text-foreground flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" />Макс. цена (₽)</Label>
                  <Input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} type="number" step="0.1" min="0" className="bg-input border-border text-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm text-foreground flex items-center gap-1.5"><Zap className="w-3.5 h-3.5" />Кол-во лотов</Label>
                  <Input value={quantity} onChange={(e) => setQuantity(e.target.value)} type="number" min="1" max="100" className="bg-input border-border text-foreground" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm text-foreground flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />Задержка (сек)</Label>
                  <Input value={delaySeconds} onChange={(e) => setDelaySeconds(e.target.value)} type="number" min="1" max="60" className="bg-input border-border text-foreground" />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Уникальные описания (LLM)</p>
                  <p className="text-xs text-muted-foreground">Генерировать уникальный текст для каждого лота</p>
                </div>
                <Switch checked={useUnique} onCheckedChange={setUseUnique} />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === "confirm" && (
        <div className="space-y-4 max-w-xl">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => setStep("configure")} className="text-muted-foreground">← Назад</Button>
          </div>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Подтверждение публикации</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Товаров выбрано", value: selectedIds.size },
                { label: "Категория", value: selectedCategory?.name || categoryId },
                { label: "Диапазон цен", value: `${minPrice} – ${maxPrice} ₽` },
                { label: "Кол-во лотов", value: quantity },
                { label: "Задержка", value: `${delaySeconds} сек` },
                { label: "Уникальные описания", value: useUnique ? "Да" : "Нет" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <span className="text-sm font-medium text-foreground">{row.value}</span>
                </div>
              ))}

              {previewQuery.data && (
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Shuffle className="w-3 h-3" />Предпросмотр рандомных цен:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewQuery.data.prices.slice(0, 15).map((price, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 rounded bg-secondary text-accent font-mono">{price} ₽</span>
                    ))}
                  </div>
                </div>
              )}

              <Button
                onClick={handlePublish}
                disabled={publishing}
                className="w-full mt-4 bg-primary hover:bg-primary/90 font-semibold"
                size="lg"
              >
                <Zap className="w-5 h-5 mr-2" />
                {publishing ? "Публикация..." : `Опубликовать ${quantity} лотов`}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent jobs */}
      {jobs.length > 0 && (
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">История публикаций</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {jobs.slice(0, 5).map((job) => (
              <div key={job.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/20 border border-border">
                <div>
                  <div className="flex items-center gap-2">
                    {job.status === "completed" ? (
                      <CheckCircle2 className="w-4 h-4 text-accent" />
                    ) : job.status === "failed" ? (
                      <AlertCircle className="w-4 h-4 text-destructive" />
                    ) : (
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    )}
                    <span className="text-sm font-medium text-foreground">{job.categoryName || job.categoryId}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {job.publishedLots}/{job.totalLots} лотов · {job.minPrice}–{job.maxPrice} ₽
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className={`text-xs ${job.status === "completed" ? "border-accent/50 text-accent" : job.status === "failed" ? "border-destructive/50 text-destructive" : "border-primary/50 text-primary"}`}>
                    {job.status === "completed" ? "Завершено" : job.status === "failed" ? "Ошибка" : "В процессе"}
                  </Badge>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(job.createdAt).toLocaleString("ru")}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
