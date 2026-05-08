import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { MessageSquare, Send, RefreshCw } from "lucide-react";
import { useState } from "react";

export default function Chats() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const chatsQuery = trpc.chats.list.useQuery();
  const messagesQuery = trpc.chats.messages.useQuery(
    { chatId: selectedChatId! },
    { enabled: !!selectedChatId }
  );
  const sendMutation = trpc.chats.send.useMutation();
  const utils = trpc.useUtils();

  const chats = chatsQuery.data || [];
  const messages = messagesQuery.data || [];
  const selectedChat = chats.find((c) => c.id === selectedChatId);

  const handleSend = async () => {
    if (!message.trim() || !selectedChatId) return;
    setSending(true);
    try {
      await sendMutation.mutateAsync({ chatId: selectedChatId, text: message.trim() });
      setMessage("");
      await utils.chats.messages.invalidate({ chatId: selectedChatId });
      toast.success("Сообщение отправлено");
    } catch (e: unknown) {
      toast.error((e as Error).message || "Ошибка отправки");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Чаты с покупателями</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {chats.length} диалогов
            {chats.reduce((sum, c) => sum + c.unread, 0) > 0 && (
              <span className="text-primary ml-2">
                · {chats.reduce((sum, c) => sum + c.unread, 0)} непрочитанных
              </span>
            )}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => utils.chats.list.invalidate()}
          className="border-border hover:border-primary/50"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Обновить
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-200px)] min-h-96">
        {/* Chat list */}
        <Card className="border-border bg-card overflow-hidden flex flex-col">
          <div className="p-3 border-b border-border">
            <p className="text-sm font-medium text-foreground">Диалоги</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {chatsQuery.isLoading ? (
              <div className="p-3 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-lg bg-secondary/30 animate-pulse" />
                ))}
              </div>
            ) : chats.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6">
                <MessageSquare className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm text-center">Нет диалогов. Убедитесь что Golden Key настроен.</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {chats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`w-full text-left p-3 rounded-lg transition-all ${
                      selectedChatId === chat.id
                        ? "bg-primary/15 border border-primary/30"
                        : "hover:bg-secondary/30 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground truncate">{chat.name}</span>
                      {chat.unread > 0 && (
                        <Badge className="bg-primary text-primary-foreground text-xs px-1.5 py-0 ml-2 flex-shrink-0">
                          {chat.unread}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{chat.lastMessage || "Нет сообщений"}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Messages */}
        <Card className="border-border bg-card overflow-hidden flex flex-col lg:col-span-2">
          {!selectedChatId ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <MessageSquare className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Выберите диалог</p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="p-3 border-b border-border flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{selectedChat?.name}</p>
                  <p className="text-xs text-muted-foreground">FunPay покупатель</p>
                </div>
              </div>

              {/* Messages list */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messagesQuery.isLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
                        <div className="h-10 w-48 rounded-xl bg-secondary/30 animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <p className="text-sm">Нет сообщений</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.isOwn ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-xs px-3 py-2 rounded-xl text-sm ${
                          msg.isOwn
                            ? "bg-primary/20 text-foreground border border-primary/30"
                            : "bg-secondary text-foreground border border-border"
                        }`}
                      >
                        {!msg.isOwn && (
                          <p className="text-xs text-muted-foreground mb-1 font-medium">{msg.author}</p>
                        )}
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Message input */}
              <div className="p-3 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Написать сообщение..."
                    className="flex-1 bg-input border-border text-foreground"
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!message.trim() || sending}
                    className="bg-primary hover:bg-primary/90"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
