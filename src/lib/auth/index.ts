import { useAppSession } from "@/lib/auth/session";
import { createServerFn } from "@tanstack/react-start";
export const getCurrentUserFn = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await useAppSession();
    const userId = session.data.userId;

    if (!userId) {
      return null;
    }

    const { getUserById } = await import("@/lib/server/user");
    const user = await getUserById(userId);
    if (!user) return null;
    return { id: user.id, email: user.email, displayName: user.displayName };
  }
);
