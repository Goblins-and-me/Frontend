import "server-only";

import { cookies } from "next/headers";
import { auth } from "@/auth";

export class AuthError extends Error {
  constructor(message = "Сессия истекла. Войдите в аккаунт ещё раз.") {
    super(message);
    this.name = "AuthError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Недостаточно прав.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function requireUser() {
  const session = await auth();

  if (!session?.user?.id) {
    throw new AuthError();
  }

  return session.user;
}

export async function requireAdmin() {
  const user = await requireUser();

  if (!user.is_admin) {
    throw new ForbiddenError("Недостаточно прав для выполнения действия.");
  }

  return user;
}

type BackendContextOptions = {
  role?: "user" | "admin";
  json?: boolean;
};

export function getBackendUrl(): string {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new Error("Не задан адрес backend-сервера (BACKEND_URL).");
  }

  return backendUrl;
}

/**
 * Единственная точка, где проверяется сессия/роль и собираются заголовки для бэкенда.
 * Вызывать внутри каждой Server Action, а не полагаться на layout/proxy.
 */
export async function getBackendContext({
  role = "user",
  json = false,
}: BackendContextOptions = {}) {
  const user = role === "admin" ? await requireAdmin() : await requireUser();
  const backendUrl = getBackendUrl();

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    throw new AuthError();
  }

  const refreshToken = cookieStore.get("refresh_token")?.value;
  const cookie = [
    `access_token=${accessToken}`,
    refreshToken ? `refresh_token=${refreshToken}` : null,
  ]
    .filter(Boolean)
    .join("; ");

  return {
    user,
    backendUrl,
    headers: {
      Accept: "application/json",
      ...(json ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${accessToken}`,
      Cookie: cookie,
    },
  };
}
