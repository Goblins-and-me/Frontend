"use server";

import { signOut } from "@/auth";
import {
  AuthError,
  ForbiddenError,
  getBackendContext,
} from "@/lib/backendAuth";

export interface DeleteAccountResponse {
  status: "success";
  message: string;
}

export interface DeleteAccountErrorResponse {
  status: "error";
  error: string;
}

export async function deleteUserAccount(): Promise<
  DeleteAccountResponse | DeleteAccountErrorResponse
> {
  try {
    const { backendUrl, headers } = await getBackendContext();

    const response = await fetch(`${backendUrl}/api/users/me`, {
      method: "DELETE",
      headers,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        status: "error",
        error: "Не удалось удалить аккаунт. Попробуйте ещё раз.",
      };
    }

    await signOut({ redirectTo: "/login" });

    return {
      status: "success",
      message: "Аккаунт успешно удалён",
    };
  } catch (error) {
    if (error instanceof AuthError || error instanceof ForbiddenError) {
      return { status: "error", error: error.message };
    }

    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) {
      throw error;
    }

    return {
      status: "error",
      error: "Сервер временно недоступен. Попробуйте ещё раз.",
    };
  }
}
