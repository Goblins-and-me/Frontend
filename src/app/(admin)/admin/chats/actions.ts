"use server";

import {
  fetchAdminChatMessages,
  fetchAdminChatRooms,
} from "@/services/ChatService";

export async function loadAdminChatRooms() {
  return fetchAdminChatRooms();
}

export async function loadAdminChatMessages(roomId: string) {
  return fetchAdminChatMessages(roomId);
}
