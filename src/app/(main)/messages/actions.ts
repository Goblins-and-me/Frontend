"use server";

import { fetchMyChatMessages } from "@/services/ChatService";

export async function loadMyChatMessages() {
  return fetchMyChatMessages();
}
