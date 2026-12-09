import { redirect } from "next/navigation";

import { auth } from "@/auth";
import AdminChatsClient from "@/components/chat/AdminChatsClient";

export default async function AdminChatsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin/chats");
  }

  return <AdminChatsClient currentUserId={session.user.id} />;
}
