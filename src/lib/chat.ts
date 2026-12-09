import type { ChatMessage, ChatRoom } from "@/types/chat";

function timestamp(value: string | null | undefined): number {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export function mergeChatMessages(
  current: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  const byId = new Map<number, ChatMessage>();
  for (const message of [...current, ...incoming]) {
    byId.set(message.id, message);
  }

  return [...byId.values()].sort(
    (left, right) => timestamp(left.createdAt) - timestamp(right.createdAt),
  );
}

export function sortChatRooms(rooms: ChatRoom[]): ChatRoom[] {
  return [...rooms].sort(
    (left, right) => timestamp(right.lastMessageAt) - timestamp(left.lastMessageAt),
  );
}
