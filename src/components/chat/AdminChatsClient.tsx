"use client";

import type { IMessage } from "@stomp/stompjs";
import { MessagesSquare, RefreshCw, Search } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  loadAdminChatMessages,
  loadAdminChatRooms,
} from "@/app/(admin)/admin/chats/actions";
import { mergeChatMessages, sortChatRooms } from "@/lib/chat";
import { ChatMessageApiSchema } from "@/lib/schemas/chat";
import type { ChatMessage, ChatRoom } from "@/types/chat";
import ChatComposer from "./ChatComposer";
import ChatMessageList from "./ChatMessageList";
import { useChatSocket } from "./useChatSocket";

const roomTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

const roomDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});
const SEND_CONFIRMATION_TIMEOUT_MS = 10_000;

type PendingSend = {
  roomId: number;
  content: string;
  knownMessageIds: Set<number>;
  resolve: (confirmed: boolean) => void;
  timeoutId: ReturnType<typeof setTimeout>;
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function isSameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function formatRoomDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  return isSameDay(date, today)
    ? roomTimeFormatter.format(date)
    : roomDateFormatter.format(date);
}

function getInitial(name: string): string {
  return (name.trim() || "П").charAt(0).toLocaleUpperCase("ru-RU");
}

type AdminChatsClientProps = {
  currentUserId: string;
};

export default function AdminChatsClient({
  currentUserId,
}: AdminChatsClientProps) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [reloadRoomsKey, setReloadRoomsKey] = useState(0);
  const [reloadMessagesKey, setReloadMessagesKey] = useState(0);

  const selectedRoomIdRef = useRef<number | null>(null);
  const knownRoomIdsRef = useRef<Set<number>>(new Set());
  const pendingSendRef = useRef<PendingSend | null>(null);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
  }, [selectedRoomId]);

  useEffect(() => {
    knownRoomIdsRef.current = new Set(rooms.map((room) => room.id));
  }, [rooms]);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      setIsLoadingRooms(true);
      setRoomsError(null);

      try {
        const items = await loadAdminChatRooms();
        if (!isCurrent) return;

        const sorted = sortChatRooms(items);
        setRooms(sorted);
        setSelectedRoomId((current) =>
          current !== null && sorted.some((room) => room.id === current)
            ? current
            : sorted[0]?.id ?? null,
        );
      } catch (error: unknown) {
        console.error("Не удалось загрузить список чатов.", error);
        if (isCurrent) {
          setRoomsError(getErrorMessage(error, "Не удалось загрузить чаты."));
        }
      } finally {
        if (isCurrent) setIsLoadingRooms(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [reloadRoomsKey]);

  useEffect(() => {
    if (selectedRoomId === null) return;

    let isCurrent = true;
    const roomId = selectedRoomId;

    void (async () => {
      setIsLoadingMessages(true);
      setMessagesError(null);
      setMessages([]);

      try {
        const items = await loadAdminChatMessages(String(roomId));
        if (!isCurrent) return;
        setMessages((current) => mergeChatMessages(current, items));
      } catch (error: unknown) {
        console.error("Не удалось загрузить сообщения диалога.", error);
        if (isCurrent) {
          setMessagesError(
            getErrorMessage(error, "Не удалось загрузить сообщения."),
          );
        }
      } finally {
        if (isCurrent) setIsLoadingMessages(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [selectedRoomId, reloadMessagesKey]);

  const handleSocketMessage = useCallback((frame: IMessage) => {
    let parsed;

    try {
      parsed = ChatMessageApiSchema.safeParse(JSON.parse(frame.body));
    } catch (error) {
      console.error("Получено некорректное сообщение чата.", error);
      return;
    }

    if (!parsed.success) {
      console.error(
        "Получено сообщение чата в неверном формате.",
        parsed.error,
      );
      return;
    }

    const message = parsed.data;
    const pendingSend = pendingSendRef.current;
    if (
      pendingSend &&
      message.roomId === pendingSend.roomId &&
      message.senderId === Number(currentUserId) &&
      message.isAdmin &&
      message.content === pendingSend.content &&
      !pendingSend.knownMessageIds.has(message.id)
    ) {
      clearTimeout(pendingSend.timeoutId);
      pendingSendRef.current = null;
      pendingSend.resolve(true);
    }

    const isSelected = selectedRoomIdRef.current === message.roomId;

    if (!knownRoomIdsRef.current.has(message.roomId)) {
      knownRoomIdsRef.current.add(message.roomId);
      setReloadRoomsKey((key) => key + 1);
    }

    setRooms((current) => {
      return sortChatRooms(
        current.map((room) =>
          room.id === message.roomId
            ? {
                ...room,
                lastMessage: message.content,
                lastMessageAt: message.createdAt,
                unreadByAdmin: isSelected
                  ? 0
                  : message.isAdmin
                    ? room.unreadByAdmin
                    : room.unreadByAdmin + 1,
              }
            : room,
        ),
      );
    });

    if (isSelected) {
      setMessages((current) => mergeChatMessages(current, [message]));
    }
  }, [currentUserId]);

  const { isConnected, connectionError, publish } = useChatSocket({
    destination: "/topic/admin.chats",
    onMessage: handleSocketMessage,
  });

  const visibleRooms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru-RU");
    if (!query) return rooms;

    return rooms.filter((room) =>
      [room.customerName, room.customerEmail, room.lastMessage ?? ""].some(
        (value) => value.toLocaleLowerCase("ru-RU").includes(query),
      ),
    );
  }, [rooms, search]);

  const selectedRoom =
    rooms.find((room) => room.id === selectedRoomId) ?? null;

  function selectRoom(roomId: number) {
    selectedRoomIdRef.current = roomId;
    setSelectedRoomId(roomId);
    setRooms((current) =>
      current.map((room) =>
        room.id === roomId ? { ...room, unreadByAdmin: 0 } : room,
      ),
    );
  }

  const sendMessage = useCallback(
    (content: string) => {
      if (selectedRoomId === null) return false;

      return new Promise<boolean>((resolve, reject) => {
        let pendingSend: PendingSend | null = null;
        const timeoutId = setTimeout(() => {
          if (pendingSend && pendingSendRef.current === pendingSend) {
            pendingSendRef.current = null;
            resolve(false);
          }
        }, SEND_CONFIRMATION_TIMEOUT_MS);

        pendingSend = {
          roomId: selectedRoomId,
          content,
          knownMessageIds: new Set(messages.map((message) => message.id)),
          resolve,
          timeoutId,
        };
        pendingSendRef.current = pendingSend;

        try {
          if (
            !publish("/app/admin.chat.reply", {
              roomId: selectedRoomId,
              content,
            })
          ) {
            clearTimeout(timeoutId);
            pendingSendRef.current = null;
            resolve(false);
          }
        } catch (error) {
          clearTimeout(timeoutId);
          pendingSendRef.current = null;
          reject(error);
        }
      });
    },
    [messages, publish, selectedRoomId],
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
    <section className="flex h-[calc(100dvh-4rem)] w-full overflow-hidden bg-screen">
      <aside className="flex w-80 shrink-0 flex-col border-r border-border bg-brand-surface max-compact:w-64">
        <div className="border-b border-border px-4 py-4">
          <h1 className="text-xl font-extrabold text-brand-ink">Чаты</h1>
          <p className="mt-1 text-xs text-brand-muted">
            Диалоги покупателей с кондитером
          </p>

          <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-brand-muted transition-colors focus-within:border-brand-outline focus-within:ring-4 focus-within:ring-brand-outline/15">
            <Search aria-hidden="true" size={15} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск по имени или тексту"
              aria-label="Поиск по чатам"
              className="w-full min-w-0 border-0 bg-transparent text-xs text-brand-ink outline-none placeholder:text-brand-quiet"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoadingRooms ? (
            <p className="px-4 py-5 text-sm text-brand-muted" role="status">
              Загружаем чаты…
            </p>
          ) : roomsError ? (
            <div className="px-4 py-5 text-sm text-rose-800" role="alert">
              <p>{roomsError}</p>
              <button
                type="button"
                onClick={() => setReloadRoomsKey((key) => key + 1)}
                className="mt-2 inline-flex items-center gap-1.5 font-bold underline underline-offset-2"
              >
                <RefreshCw aria-hidden="true" size={13} />
                Повторить
              </button>
            </div>
          ) : visibleRooms.length === 0 ? (
            <p className="px-4 py-5 text-sm text-brand-muted">
              {search ? "Ничего не найдено." : "Диалогов пока нет."}
            </p>
          ) : (
            <ul>
              {visibleRooms.map((room) => {
                const isActive = room.id === selectedRoomId;

                return (
                  <li key={room.id}>
                    <button
                      type="button"
                      onClick={() => selectRoom(room.id)}
                      aria-current={isActive ? "true" : undefined}
                      className={`w-full border-b border-border/70 px-3 py-3 text-left transition-colors hover:bg-screen ${
                        isActive ? "bg-card/60" : "bg-transparent"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-sm font-extrabold text-brand-accent">
                          {getInitial(room.customerName)}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-brand-ink">
                              {room.customerName}
                            </span>
                            <span className="shrink-0 text-[10px] text-brand-quiet">
                              {formatRoomDate(room.lastMessageAt)}
                            </span>
                          </span>

                          <span className="mt-0.5 block truncate text-xs text-brand-muted">
                            {room.lastMessage || "Нет сообщений"}
                          </span>

                          {room.unreadByAdmin > 0 && (
                            <span className="mt-1.5 inline-flex min-w-5 justify-center rounded-full bg-brand-accent px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {room.unreadByAdmin}
                            </span>
                          )}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {selectedRoom ? (
          <>
            <header className="flex items-center justify-between gap-3 border-b border-border bg-white px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-brand-ink">
                  {selectedRoom.customerName}
                </p>
                <p className="truncate text-xs text-brand-muted">
                  {selectedRoom.customerEmail || "Email не указан"}
                </p>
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
            </header>

            {messagesError && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
                role="alert"
              >
                <span>{messagesError}</span>
                <button
                  type="button"
                  onClick={() => setReloadMessagesKey((key) => key + 1)}
                  className="inline-flex items-center gap-1.5 font-bold underline underline-offset-2"
                >
                  <RefreshCw aria-hidden="true" size={13} />
                  Повторить
                </button>
              </div>
            )}

            {connectionError && (
              <p
                className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800"
                role="alert"
              >
                {connectionError}
              </p>
            )}

            {isLoadingMessages && messages.length === 0 ? (
              <div
                className="grid flex-1 place-items-center px-6 py-12"
                role="status"
              >
                <div className="text-center">
                  <span
                    aria-hidden="true"
                    className="mx-auto block size-9 animate-spin rounded-full border-[3px] border-brand-outline/25 border-t-brand-accent"
                  />
                  <p className="mt-4 text-sm text-brand-subtle">
                    Загружаем сообщения…
                  </p>
                </div>
              </div>
            ) : (
              <ChatMessageList
                messages={messages}
                currentUserId={currentUserId}
                emptyText={`Напишите первое сообщение покупателю ${selectedRoom.customerName}.`}
              />
            )}

            <ChatComposer
              onSend={sendMessage}
              disabled={!isConnected}
              placeholder={`Ответить ${selectedRoom.customerName}…`}
            />
          </>
        ) : (
          <div className="grid flex-1 place-items-center px-6 py-12 text-center">
            <div>
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-card text-brand-accent">
                <MessagesSquare aria-hidden="true" size={24} />
              </div>
              <p className="mt-4 text-sm text-brand-subtle">
                Выберите диалог слева, чтобы ответить покупателю.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
