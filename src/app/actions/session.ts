"use server";

import { auth } from "@/auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
};

/** Текущий пользователь для клиентских компонентов (без SessionProvider). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();

  if (!session?.user?.id) return null;

  return {
    id: session.user.id,
    name: session.user.name ?? "",
    email: session.user.email ?? "",
    isAdmin: Boolean(session.user.is_admin),
  };
}
