import "server-only";

import { getBackendContext } from "@/lib/backendAuth";
import {
  ChatMessagesApiSchema,
  ChatRoomsApiSchema,
} from "@/lib/schemas/chat";
import throwRequestError from "@/lib/throwError";
import type { ChatMessage, ChatRoom } from "@/types/chat";

async function parseMessages(
  response: Response,
  action: string,
): Promise<ChatMessage[]> {
  if (!response.ok) {
    throwRequestError(action, response);
  }

  const parsed = ChatMessagesApiSchema.safeParse(
    await response.json().catch(() => null),
  );

  if (!parsed.success) {
    throw new Error("Backend вернул сообщения чата в неверном формате.");
  }

  return parsed.data.messages;
}

export async function fetchMyChatMessages(): Promise<ChatMessage[]> {
  const { backendUrl, headers } = await getBackendContext();

  const response = await fetch(`${backendUrl}/api/chat/messages`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  return parseMessages(response, "Не удалось загрузить сообщения");
}

export async function fetchAdminChatRooms(): Promise<ChatRoom[]> {
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(`${backendUrl}/api/admin/chats`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось загрузить список чатов", response);
  }

  const parsed = ChatRoomsApiSchema.safeParse(
    await response.json().catch(() => null),
  );

  if (!parsed.success) {
    throw new Error("Backend вернул список чатов в неверном формате.");
  }

  return parsed.data.rooms;
}

export async function fetchAdminChatMessages(
  roomId: string,
): Promise<ChatMessage[]> {
  const id = roomId.trim();
  if (!id) {
    throw new Error("Не указан диалог.");
  }

  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/chats/${encodeURIComponent(id)}/messages`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );

  return parseMessages(response, "Не удалось загрузить сообщения диалога");
}
