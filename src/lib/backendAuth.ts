import "server-only";

import { cookies } from "next/headers";
import { auth } from "@/auth";
import { getBackendUrl } from "@/lib/backendUrl";

export { getBackendUrl };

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

/**
 * Заголовки для публичных (или необязательно авторизованных) запросов к бэкенду.
 * Если пользователь вошёл — токен прикладывается, но сессия не требуется.
 */
export async function getBackendRequestContext({
  json = false,
}: Omit<BackendContextOptions, "role"> = {}) {
  const backendUrl = getBackendUrl();
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const refreshToken = cookieStore.get("refresh_token")?.value;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(json ? { "Content-Type": "application/json" } : {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    headers.Cookie = [
      `access_token=${accessToken}`,
      refreshToken ? `refresh_token=${refreshToken}` : null,
    ]
      .filter(Boolean)
      .join("; ");
  }

  return { backendUrl, headers };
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
  const { backendUrl, headers } = await getBackendRequestContext({ json });

  if (!headers.Authorization) {
    throw new AuthError();
  }

  return {
    user,
    backendUrl,
    headers,
  };
}
