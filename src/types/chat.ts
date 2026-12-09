export type ChatMessage = {
  id: number;
  roomId: number;
  senderId: number;
  senderName: string;
  isAdmin: boolean;
  content: string;
  createdAt: string;
};

export type ChatRoom = {
  id: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadByAdmin: number;
};
