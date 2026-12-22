import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import {
  sessionSchema,
  type SessionInfo,
} from "#/lib/client/session";
import type { AppTheme } from "#/lib/client/theme";

function readSessionInfo(): SessionInfo | undefined {
  const cookie = getCookie("auth-info");
  if (!cookie) {
    return undefined;
  }

  let session: unknown;
  try {
    session = JSON.parse(cookie);
  } catch (error) {
    console.warn("Unable to parse auth-info cookie from request", error);
    return undefined;
  }

  const result = sessionSchema.safeParse(session);
  if (!result.success) {
    console.warn("Invalid auth-info cookie payload from request", result.error);
    return undefined;
  }

  return result.data;
}

export const getServerRootContext = createServerFn().handler(() => {
  const theme: AppTheme = getCookie("app-theme") === "light" ? "light" : "dark";

  return {
    sessionInfo: readSessionInfo(),
    theme,
  };
});
