"use client";

import type { IMessage } from "@stomp/stompjs";
import { RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { loadMyChatMessages } from "@/app/(main)/messages/actions";
import { mergeChatMessages } from "@/lib/chat";
import { ChatMessageApiSchema } from "@/lib/schemas/chat";
import type { ChatMessage } from "@/types/chat";
import ChatComposer from "./ChatComposer";
import ChatMessageList from "./ChatMessageList";
import { useChatSocket } from "./useChatSocket";

const SEND_CONFIRMATION_TIMEOUT_MS = 10_000;

type PendingSend = {
  content: string;
  knownMessageIds: Set<number>;
  resolve: (confirmed: boolean) => void;
  timeoutId: ReturnType<typeof setTimeout>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Не удалось загрузить чат.";
}

type MessagesClientProps = {
  currentUserId: string;
  currentUserName: string;
};

export default function MessagesClient({
  currentUserId,
  currentUserName,
}: MessagesClientProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const pendingSendRef = useRef<PendingSend | null>(null);

  const handleSocketMessage = useCallback((frame: IMessage) => {
    try {
      const parsed = ChatMessageApiSchema.safeParse(JSON.parse(frame.body));
      if (!parsed.success) {
        console.error(
          "Получено сообщение чата в неверном формате.",
          parsed.error,
        );
        return;
      }

      const pendingSend = pendingSendRef.current;
      const message = parsed.data;
      if (
        pendingSend &&
        message.senderId === Number(currentUserId) &&
        !message.isAdmin &&
        message.content === pendingSend.content &&
        !pendingSend.knownMessageIds.has(message.id)
      ) {
        clearTimeout(pendingSend.timeoutId);
        pendingSendRef.current = null;
        pendingSend.resolve(true);
      }

      setMessages((current) => mergeChatMessages(current, [message]));
    } catch (error) {
      console.error("Получено некорректное сообщение чата.", error);
    }
  }, [currentUserId]);

  const { isConnected, connectionError, publish } = useChatSocket({
    destination: "/user/queue/messages",
    onMessage: handleSocketMessage,
  });

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const items = await loadMyChatMessages();
        if (!isCurrent) return;
        setMessages((current) => mergeChatMessages(current, items));
      } catch (error: unknown) {
        console.error("Не удалось загрузить сообщения чата.", error);
        if (isCurrent) setLoadError(getErrorMessage(error));
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [reloadKey]);

  const sendMessage = useCallback(
    (content: string) =>
      new Promise<boolean>((resolve, reject) => {
        let pendingSend: PendingSend | null = null;
        const timeoutId = setTimeout(() => {
          if (pendingSend && pendingSendRef.current === pendingSend) {
            pendingSendRef.current = null;
            resolve(false);
          }
        }, SEND_CONFIRMATION_TIMEOUT_MS);

        pendingSend = {
          content,
          knownMessageIds: new Set(messages.map((message) => message.id)),
          resolve,
          timeoutId,
        };
        pendingSendRef.current = pendingSend;

        try {
          if (!publish("/app/chat.send", { content })) {
            clearTimeout(pendingSend.timeoutId);
            pendingSendRef.current = null;
            resolve(false);
          }
        } catch (error) {
          clearTimeout(pendingSend.timeoutId);
          pendingSendRef.current = null;
          reject(error);
        }
      }),
    [messages, publish],
  );

  useEffect(
    () => () => {
      const pendingSend = pendingSendRef.current;
      if (!pendingSend) return;

      clearTimeout(pendingSend.timeoutId);
      pendingSendRef.current = null;
      pendingSend.resolve(false);
    },
    [],
  );

  return (
    <main className="min-h-page-below-header bg-screen px-5 py-8 text-brand-ink sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-brand-accent">
            Sweet Story
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Чат с кондитером
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-brand-subtle">
            Здравствуйте, {currentUserName || "друг"}! Задайте вопрос о заказе,
            начинке или декоре — ответ придёт сюда.
          </p>
        </header>

        <section className="flex h-[calc(100dvh-17rem)] min-h-104 max-h-184 flex-col overflow-hidden rounded-3xl border border-brand-border bg-brand-surface shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-brand-border bg-white px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-brand-accent">
                <Sparkles aria-hidden="true" size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">
                  Кондитер Sweet Story
                </p>
                <p className="text-xs text-brand-subtle">
                  Обычно отвечаем в течение дня
                </p>
              </div>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isConnected
                  ? "bg-emerald-50 text-calendar-free"
                  : "bg-brand-soft text-brand-quiet"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  isConnected ? "bg-calendar-free" : "bg-brand-quiet"
                }`}
              />
              {isConnected ? "На связи" : "Соединение…"}
            </span>
          </div>

          {loadError && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 sm:px-6"
              role="alert"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="inline-flex items-center gap-1.5 font-bold underline underline-offset-2"
              >
                <RefreshCw aria-hidden="true" size={13} />
                Повторить
              </button>
            </div>
          )}

          {connectionError && (
            <p
              className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 sm:px-6"
              role="alert"
            >
              {connectionError}
            </p>
          )}

          {isLoading && messages.length === 0 ? (
            <div className="grid flex-1 place-items-center px-6 py-12" role="status">
              <div className="text-center">
                <span
                  aria-hidden="true"
                  className="mx-auto block size-9 animate-spin rounded-full border-[3px] border-brand-outline/25 border-t-brand-accent"
                />
                <p className="mt-4 text-sm text-brand-subtle">
                  Загружаем переписку…
                </p>
              </div>
            </div>
          ) : (
            <ChatMessageList
              messages={messages}
              currentUserId={currentUserId}
              emptyText="Здесь пока пусто. Напишите первое сообщение — и кондитер ответит вам."
            />
          )}

          <ChatComposer
            onSend={sendMessage}
            disabled={!isConnected}
            placeholder="Напишите сообщение кондитеру…"
          />
        </section>
      </div>
    </main>
  );
}
