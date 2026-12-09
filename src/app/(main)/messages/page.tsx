import { redirect } from "next/navigation";

import { auth } from "@/auth";
import MessagesClient from "@/components/chat/MessagesClient";

export default async function MessagesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/messages");
  }

  return (
    <MessagesClient
      currentUserId={session.user.id}
      currentUserName={session.user.name ?? ""}
    />
  );
}
