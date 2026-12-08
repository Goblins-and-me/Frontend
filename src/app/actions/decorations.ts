"use server";

import { DecorationInputSchema } from "@/lib/schemas/decoration";
import {
  createDecoration as createDecorationRequest,
  deleteDecoration as deleteDecorationRequest,
  fetchDecoration,
  fetchDecorations,
  updateDecoration as updateDecorationRequest,
} from "@/services/DecorationService";
import type { DecorationInput } from "@/types/catalogOption";

export async function loadDecorations() {
  return fetchDecorations();
}

export async function loadDecoration(id: string) {
  if (!id.trim()) {
    throw new Error("Не указано украшение.");
  }

  return fetchDecoration(id);
}

export async function createDecoration(input: DecorationInput) {
  const parsed = DecorationInputSchema.parse(input);
  return createDecorationRequest(parsed);
}

export async function updateDecoration(id: string, input: DecorationInput) {
  if (!id.trim()) {
    throw new Error("Не указано украшение.");
  }

  const parsed = DecorationInputSchema.parse(input);
  return updateDecorationRequest(id, parsed);
}

export async function deleteDecoration(id: string) {
  if (!id.trim()) {
    throw new Error("Не указано украшение.");
  }

  return deleteDecorationRequest(id);
}
