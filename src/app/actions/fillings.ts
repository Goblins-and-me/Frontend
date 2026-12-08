"use server";

import { FillingInputSchema } from "@/lib/schemas/filling";
import {
  createFilling as createFillingRequest,
  deleteFilling as deleteFillingRequest,
  fetchFilling,
  fetchFillings,
  updateFilling as updateFillingRequest,
} from "@/services/FillingService";
import type { FillingInput } from "@/types/catalogOption";

export async function loadFillings() {
  return fetchFillings();
}

export async function loadFilling(id: string) {
  if (!id.trim()) {
    throw new Error("Не указана начинка.");
  }

  return fetchFilling(id);
}

export async function createFilling(input: FillingInput) {
  const parsed = FillingInputSchema.parse(input);
  return createFillingRequest(parsed);
}

export async function updateFilling(id: string, input: FillingInput) {
  if (!id.trim()) {
    throw new Error("Не указана начинка.");
  }

  const parsed = FillingInputSchema.parse(input);
  return updateFillingRequest(id, parsed);
}

export async function deleteFilling(id: string) {
  if (!id.trim()) {
    throw new Error("Не указана начинка.");
  }

  return deleteFillingRequest(id);
}
