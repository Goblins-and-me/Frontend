import { z } from "zod";

const apiId = z
  .union([z.number(), z.string().trim().min(1)])
  .transform(Number)
  .pipe(z.number().int().nonnegative());

const apiBoolean = z
  .union([
    z.boolean(),
    z.literal("true"),
    z.literal("false"),
    z.literal(1),
    z.literal(0),
  ])
  .transform((value) => value === true || value === "true" || value === 1);

export const ChatMessageApiSchema = z.object({
  id: apiId,
  roomId: apiId,
  senderId: apiId,
  senderName: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ""),
  isAdmin: apiBoolean,
  content: z.string(),
  createdAt: z.string().trim().min(1),
});

export const ChatMessagesApiSchema = z.object({
  messages: z.array(ChatMessageApiSchema),
});

export const ChatRoomApiSchema = z.object({
  id: apiId,
  customerId: apiId,
  customerName: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? "Покупатель"),
  customerEmail: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ""),
  lastMessage: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
  lastMessageAt: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
  unreadByAdmin: z
    .union([z.number(), z.string().trim().min(1)])
    .transform(Number)
    .pipe(z.number().int().nonnegative()),
});

export const ChatRoomsApiSchema = z.object({
  rooms: z.array(ChatRoomApiSchema),
});

export type ChatMessageApi = z.infer<typeof ChatMessageApiSchema>;
export type ChatRoomApi = z.infer<typeof ChatRoomApiSchema>;
