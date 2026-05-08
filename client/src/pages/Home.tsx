import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { Bot, Zap, TrendingUp, BookOpen, Activity, Shield } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Home() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const features = [
    { icon: Bot, title: "Golden Key авторизация", desc: "Безопасное подключение к FunPay через ваш персональный ключ" },
    { icon: TrendingUp, title: "Авто-поднятие лотов", desc: "Настройте расписание и лоты всегда будут в топе поиска" },
    { icon: BookOpen, title: "Библиотека 50+ товаров", desc: "Готовые лоты: промпты ChatGPT, Midjourney, Claude, AI-гайды" },
    { icon: Zap, title: "Массовая публикация", desc: "Публикуйте сотни лотов с рандомными ценами в один клик" },
    { icon: Bot, title: "LLM-генерация описаний", desc: "Уникальные описания для каждого лота чтобы избежать дублей" },
    { icon: Activity, title: "Лог активности", desc: "Полная история всех действий с временными метками" },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-grid opacity-30" />
      
      {/* Gradient orbs */}
      <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />

      <div className="relative z-10">
        {/* Header */}
        <header className="flex items-center justify-between px-8 py-5 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary" />
            </div>
            <div>
              <span className="font-bold text-foreground">FunPay</span>
              <span className="font-bold text-primary ml-1">Automator</span>
            </div>
          </div>
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            Войти
          </Button>
        </header>

        {/* Hero */}
        <section className="flex flex-col items-center text-center px-8 py-24 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium mb-8">
            <Zap className="w-3.5 h-3.5" />
            Автоматизация FunPay нового поколения
          </div>
          
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6 leading-tight">
            <span className="text-foreground">Продавай на FunPay</span>
            <br />
            <span className="gradient-text">на автопилоте</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mb-10">
            Авто-поднятие лотов, массовая публикация цифровых товаров с рандомными ценами, 
            библиотека 50+ готовых AI-продуктов и LLM-генерация уникальных описаний.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              size="lg"
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-base font-semibold"
            >
              <Bot className="w-5 h-5 mr-2" />
              Начать бесплатно
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => (window.location.href = getLoginUrl())}
              className="border-border text-foreground hover:bg-secondary px-8 py-6 text-base"
            >
              Посмотреть демо
            </Button>
          </div>
        </section>

        {/* Features */}
        <section className="px-8 py-16 max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-foreground mb-12">
            Всё что нужно для успешных продаж
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <div
                key={i}
                className="p-5 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-primary/5 transition-all duration-200 group"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/25 transition-colors">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="px-8 py-16 text-center">
          <div className="max-w-2xl mx-auto p-8 rounded-2xl border border-primary/30 bg-primary/5">
            <Shield className="w-10 h-10 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-3">Безопасно и надёжно</h2>
            <p className="text-muted-foreground mb-6">
              Ваш Golden Key хранится только у вас. Мы не передаём данные третьим лицам.
            </p>
            <Button
              size="lg"
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Начать работу
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
