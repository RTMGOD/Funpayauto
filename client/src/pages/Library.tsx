import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { BookOpen, Plus, Search, Sparkles, Tag, Trash2, Zap } from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";

const CATEGORY_COLORS: Record<string, string> = {
  "ChatGPT": "border-green-500/40 text-green-400",
  "Midjourney": "border-purple-500/40 text-purple-400",
  "Claude": "border-orange-500/40 text-orange-400",
  "AI Гайды": "border-blue-500/40 text-blue-400",
  "AI Паки": "border-yellow-500/40 text-yellow-400",
  "Контент-паки": "border-pink-500/40 text-pink-400",
  "Бизнес-паки": "border-cyan-500/40 text-cyan-400",
  "Кодинг-паки": "border-red-500/40 text-red-400",
};

export default function Library() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [genDialogOpen, setGenDialogOpen] = useState(false);
  const [genItem, setGenItem] = useState<{ id: number; title: string; category: string } | null>(null);
  const [generatedDescs, setGeneratedDescs] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  const libraryQuery = trpc.library.list.useQuery();
  const deleteMutation = trpc.library.delete.useMutation();
  const generateMutation = trpc.library.generateDescription.useMutation();
  const utils = trpc.useUtils();

  const items = libraryQuery.data || [];

  const categories = useMemo(() => {
    const cats = new Set(items.map((i) => i.category));
    return ["all", ...Array.from(cats)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !search ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase()) ||
        (item.tags || "").toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, selectedCategory]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((i) => i.id)));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ id });
      toast.success("Удалено");
      await utils.library.list.invalidate();
    } catch {
      toast.error("Ошибка удаления");
    }
  };

  const handleGenerate = async () => {
    if (!genItem) return;
    setGenerating(true);
    try {
      const result = await generateMutation.mutateAsync({
        title: genItem.title,
        category: genItem.category,
        count: 3,
      });
      setGeneratedDescs(result.descriptions);
    } catch {
      toast.error("Ошибка генерации");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublishSelected = () => {
    if (selectedIds.size === 0) {
      toast.error("Выберите товары для публикации");
      return;
    }
    const ids = Array.from(selectedIds).join(",");
    navigate(`/publish?ids=${ids}`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Библиотека товаров</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {items.length} товаров · {selectedIds.size > 0 && `${selectedIds.size} выбрано`}
          </p>
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <Button
              onClick={handlePublishSelected}
              className="bg-primary hover:bg-primary/90"
            >
              <Zap className="w-4 h-4 mr-2" />
              Опубликовать ({selectedIds.size})
            </Button>
          )}
          <Button variant="outline" className="border-border" onClick={() => toast.info("Функция добавления в разработке")}>
            <Plus className="w-4 h-4 mr-2" />
            Добавить
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию, описанию, тегам..."
            className="pl-9 bg-input border-border text-foreground"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                selectedCategory === cat
                  ? "bg-primary/20 border-primary/50 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {cat === "all" ? "Все" : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Select all */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-3">
          <button
            onClick={selectAll}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {selectedIds.size === filtered.length ? "Снять выделение" : `Выбрать все (${filtered.length})`}
          </button>
        </div>
      )}

      {/* Items grid */}
      {libraryQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-xl bg-secondary/30 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Товары не найдены</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isSelected = selectedIds.has(item.id);
            const colorClass = CATEGORY_COLORS[item.category] || "border-border text-muted-foreground";
            return (
              <Card
                key={item.id}
                className={`border bg-card cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? "border-primary/60 bg-primary/5 shadow-lg shadow-primary/10"
                    : "border-border hover:border-primary/30 hover:bg-secondary/20"
                }`}
                onClick={() => toggleSelect(item.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-2">
                        {item.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <div
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                          isSelected ? "bg-primary border-primary" : "border-border"
                        }`}
                      >
                        {isSelected && <div className="w-2 h-2 bg-white rounded-sm" />}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-3 mb-3 leading-relaxed">
                    {item.description.substring(0, 120)}...
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`text-xs ${colorClass}`}>
                        {item.category}
                      </Badge>
                      {item.isBuiltIn && (
                        <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                          Встроенный
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-accent font-medium">
                        {item.defaultMinPrice}–{item.defaultMaxPrice} ₽
                      </span>
                    </div>
                  </div>

                  {item.tags && (
                    <div className="flex items-center gap-1 mt-2 flex-wrap">
                      <Tag className="w-3 h-3 text-muted-foreground" />
                      {item.tags.split(",").slice(0, 3).map((tag) => (
                        <span key={tag} className="text-xs text-muted-foreground">
                          #{tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="flex-1 h-7 text-xs text-primary hover:bg-primary/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGenItem({ id: item.id, title: item.title, category: item.category });
                        setGeneratedDescs([]);
                        setGenDialogOpen(true);
                      }}
                    >
                      <Sparkles className="w-3 h-3 mr-1" />
                      Генерировать
                    </Button>
                    {!item.isBuiltIn && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item.id);
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Generate description dialog */}
      <Dialog open={genDialogOpen} onOpenChange={setGenDialogOpen}>
        <DialogContent className="bg-card border-border max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <Sparkles className="w-5 h-5 text-primary" />
              Генерация уникальных описаний
            </DialogTitle>
          </DialogHeader>
          {genItem && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                <p className="text-xs text-muted-foreground">Товар:</p>
                <p className="text-sm font-medium text-foreground">{genItem.title}</p>
              </div>
              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="w-full bg-primary hover:bg-primary/90"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {generating ? "Генерация..." : "Сгенерировать 3 варианта"}
              </Button>
              {generatedDescs.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-sm text-foreground">Сгенерированные варианты:</Label>
                  {generatedDescs.map((desc, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Вариант {i + 1}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 text-xs text-primary"
                          onClick={() => {
                            navigator.clipboard.writeText(desc);
                            toast.success("Скопировано!");
                          }}
                        >
                          Копировать
                        </Button>
                      </div>
                      <Textarea
                        value={desc}
                        readOnly
                        className="text-xs bg-input border-border text-foreground resize-none h-28"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenDialogOpen(false)} className="border-border">
              Закрыть
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
