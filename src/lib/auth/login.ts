import { useAppSession } from "@/lib/auth/session";
import { emailSchema, passwordSchema } from "@/lib/auth/validation";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const loginInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  rememberMe: z.boolean().optional(),
});

type LoginInput = z.infer<typeof loginInputSchema>;

export const loginFn = createServerFn({ method: "POST" })
  .inputValidator((data: LoginInput) => loginInputSchema.parse(data))
  .handler(async ({ data }) => {

    try {
      const user = await authenticateUser(data.email, data.password);

      if (!user) {
        throw new Error("Invalid Credentials");
      }

      // Create session
      const session = await useAppSession(data.rememberMe);
      await session.update({ userId: user.id, email: user.email });

      return {
        success: true,
        user: { id: user.id, email: user.email },
      };
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  });

// Logout server function
export const logoutFn = createServerFn({ method: "POST" }).handler(async () => {
  try {
    const { useAppSession } = await import("@/lib/auth/session");
    const session = await useAppSession();
    await session.clear();
    return { success: true };
  } catch (error) {
    console.error("Logout error:", error);
    throw new Error("Failed to log out");
  }
});

async function authenticateUser(email: string, password: string) {
  const { getUserByEmail } = await import("@/lib/server/user");
  const { default: bcrypt } = await import("bcryptjs");
  const user = await getUserByEmail(email);
  if (!user) {
    throw new Error("User with this email does not exist");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  return isPasswordValid ? user : null;
}
