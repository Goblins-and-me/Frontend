"use client";

import { Send } from "lucide-react";
import {
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

const MAX_LENGTH = 2000;

type ChatComposerProps = {
  onSend: (content: string) => boolean | Promise<boolean>;
  disabled?: boolean;
  placeholder?: string;
};

export default function ChatComposer({
  onSend,
  disabled = false,
  placeholder = "Напишите сообщение…",
}: ChatComposerProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);

  const canSend = value.trim().length > 0 && !disabled && !isSending;

  async function submit() {
    const content = value.trim();
    if (!content || disabled || isSendingRef.current) return;

    isSendingRef.current = true;
    setIsSending(true);
    setError(null);

    try {
      if (!(await onSend(content))) {
        setError(
          "Сервер не подтвердил отправку. Текст сохранён — попробуйте ещё раз.",
        );
        return;
      }

      setValue("");
    } catch (sendError) {
      console.error("Не удалось отправить сообщение чата.", sendError);
      setError("Не удалось отправить сообщение. Текст сохранён — попробуйте ещё раз.");
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }

  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-brand-border bg-brand-surface p-3 sm:p-4"
    >
      <div className="flex items-end gap-2">
        <label className="sr-only" htmlFor="chat-message-input">
          Сообщение
        </label>
        <textarea
          id="chat-message-input"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
          }}
          onKeyDown={handleKeyDown}
          maxLength={MAX_LENGTH}
          rows={1}
          disabled={disabled || isSending}
          placeholder={
            isSending
              ? "Ожидаем подтверждение отправки…"
              : disabled
                ? "Подключение к чату…"
                : placeholder
          }
          className="max-h-32 min-h-11 w-full resize-none rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm leading-6 text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15 disabled:cursor-not-allowed disabled:bg-screen disabled:text-brand-quiet"
        />

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Отправить сообщение"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-accent text-white transition-colors hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send aria-hidden="true" size={18} />
        </button>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-3">
        {value.length > 0 && (
          <span className="text-[11px] text-brand-quiet">
            {value.length}/{MAX_LENGTH}
          </span>
        )}
        {isSending && (
          <span className="text-[11px] text-brand-quiet" role="status">
            Отправка…
          </span>
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-700" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
