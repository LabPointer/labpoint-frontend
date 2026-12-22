import z from "zod";
import { UserRole } from "@/lib/service";

const sessionCookieName = "auth-info";

export const sessionSchema = z.object({
  username: z.string(),
  registration: z.string(),
  roles: z.array(z.union([UserRole, z.literal("")])),
});

export type SessionInfo = z.infer<typeof sessionSchema>;

function stripCookieQuotes(value: string) {
  const trimmed = value.trim();
  return trimmed.startsWith('"') && trimmed.endsWith('"')
    ? trimmed.slice(1, -1)
    : trimmed;
}

export function getClientSession(): SessionInfo | undefined {
  const sessionCookie = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${sessionCookieName}=`));

  if (!sessionCookie) {
    return undefined;
  }

  const encodedSession = sessionCookie.slice(sessionCookieName.length + 1);
  let session: unknown;
  try {
    session = JSON.parse(
      decodeURIComponent(stripCookieQuotes(encodedSession)),
    );
  } catch (error) {
    console.warn("Unable to parse auth-info cookie JSON", error);
    return undefined;
  }

  const result = sessionSchema.safeParse(session);
  if (!result.success) {
    console.warn("Invalid auth-info cookie payload", result.error);
    return undefined;
  }

  return result.data;
}
