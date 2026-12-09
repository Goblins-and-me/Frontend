"use client";

import { Fragment, useEffect, useRef } from "react";
import { MessagesSquare } from "lucide-react";

import type { ChatMessage } from "@/types/chat";

const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

function parseDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function formatDayLabel(date: Date): string {
  const today = new Date();
  if (isSameDay(date, today)) return "Сегодня";

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (isSameDay(date, yesterday)) return "Вчера";

  return dayFormatter.format(date);
}

function formatTime(value: string): string {
  const date = parseDate(value);
  return date ? timeFormatter.format(date) : "";
}

type ChatMessageListProps = {
  messages: ChatMessage[];
  currentUserId: string;
  emptyText: string;
};

export default function ChatMessageList({
  messages,
  currentUserId,
  emptyText,
}: ChatMessageListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const distanceToBottom =
      list.scrollHeight - list.scrollTop - list.clientHeight;

    if (distanceToBottom < 160) {
      bottomRef.current?.scrollIntoView({
        block: "end",
        behavior: messages.length > 1 ? "smooth" : "auto",
      });
    }
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="grid flex-1 place-items-center px-6 py-12 text-center">
        <div>
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-card text-brand-accent">
            <MessagesSquare aria-hidden="true" size={24} />
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-brand-subtle">
            {emptyText}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6"
      role="log"
      aria-live="polite"
      aria-label="Сообщения чата"
    >
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const currentDate = parseDate(message.createdAt);
        const previousDate = previous ? parseDate(previous.createdAt) : null;
        const showDateSeparator =
          !currentDate ||
          !previousDate ||
          !isSameDay(currentDate, previousDate);

        const isOwn = String(message.senderId) === currentUserId;
        const senderName =
          message.senderName ||
          (message.isAdmin ? "Кондитер" : "Покупатель");

        return (
          <Fragment key={message.id}>
            {showDateSeparator && currentDate && (
              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-brand-border" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-quiet">
                  {formatDayLabel(currentDate)}
                </span>
                <span className="h-px flex-1 bg-brand-border" />
              </div>
            )}

            <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm sm:max-w-[75%] ${
                  isOwn
                    ? "rounded-br-md bg-brand-accent text-white"
                    : "rounded-bl-md border border-brand-border bg-white text-brand-ink"
                }`}
              >
                {!isOwn && (
                  <p className="mb-1 text-[11px] font-bold text-brand-highlight">
                    {senderName}
                    {message.isAdmin && (
                      <span className="font-medium text-brand-quiet">
                        {" "}
                        · кондитер
                      </span>
                    )}
                  </p>
                )}

                <p className="whitespace-pre-wrap warp-break-word text-sm leading-6">
                  {message.content}
                </p>

                <p
                  className={`mt-1 text-right text-[10px] ${
                    isOwn ? "text-white/70" : "text-brand-quiet"
                  }`}
                >
                  {formatTime(message.createdAt)}
                </p>
              </div>
            </div>
          </Fragment>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
}
