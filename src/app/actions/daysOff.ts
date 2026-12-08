"use server";

import { DayOffInputSchema, DayOffRangeSchema } from "@/lib/schemas/daysOff";
import {
  addDayOff as addDayOffRequest,
  fetchDaysOff,
  removeDayOffByDate as removeDayOffByDateRequest,
  removeDayOffById as removeDayOffByIdRequest,
} from "@/services/DayOffService";
import type { DayOffInput, DayOffRange } from "@/types/daysOff";

export async function loadDaysOff(range: DayOffRange = {}) {
  const parsed = DayOffRangeSchema.parse(range);
  return fetchDaysOff(parsed);
}

export async function createDayOff(input: DayOffInput) {
  const parsed = DayOffInputSchema.parse(input);
  return addDayOffRequest(parsed);
}

export async function deleteDayOffById(id: string) {
  if (!id.trim()) {
    throw new Error("Не указан выходной день.");
  }

  return removeDayOffByIdRequest(id);
}

export async function deleteDayOffByDate(date: string) {
  if (!date.trim()) {
    throw new Error("Не указана дата выходного дня.");
  }

  return removeDayOffByDateRequest(date);
}
