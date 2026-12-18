import createClient, { type Middleware } from "openapi-fetch";
import type { components, paths } from "./api";

type ApiPaths = {
  [Path in keyof paths as Path extends `/api${infer Route}` ? Route : never]: paths[Path];
};

/**
 * Endereço da API.
 * - Navegador: usa /api no próprio domínio do front; o Vite ou a Vercel repassa para o backend.
 * - Servidor (SSR): VITE_API_URL (URL do backend, com ou sem /api) ou localhost:8080.
 */
const getBaseUrl = () => {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  const runtimeEnv = typeof process !== "undefined" ? process.env : undefined;
  const configuredApiUrl = (
    runtimeEnv?.VITE_API_URL?.trim() ||
    runtimeEnv?.API_URL?.trim() ||
    import.meta.env.VITE_API_URL?.trim() ||
    ""
  ).replace(/\/+$/, "");

  return configuredApiUrl || "http://localhost:8080";
};

const getApiBaseUrl = () => {
  const baseUrl = getBaseUrl().replace(/\/+$/, "");
  return baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;
};

const client = createClient<ApiPaths>({
  baseUrl: getApiBaseUrl(),
  credentials: "include"
});

const authMiddleware: Middleware = {
  async onResponse({ response, request }) {
    const isAuthRequest =
      request.url.includes("/auth/sign-in") ||
      request.url.includes("/auth/sign-out");
    let shouldLogout = (response.status === 401 || response.status === 403) && !isAuthRequest;

    if (!shouldLogout && response.status >= 400) {
      try {
        const error = (await response.clone().json()) as Partial<
          components["schemas"]["ErroResponseDTO"]
        >;
        shouldLogout = error.logout === true;
      } catch {
        // The response may not contain a JSON error body.
      }
    }

    if (shouldLogout && !isAuthRequest) {
      try {
        await client.POST("/auth/sign-out");
        console.error("User logged out due to unauthorized access.");
      } catch (err) {
        console.error("Error signing out:", err);
      }
      if (typeof window !== "undefined" && window.location.pathname !== "/") {
        window.location.href = "/";
      }
    }
    return response;
  },
};
client.use(authMiddleware);

/** Cliente tipado (singleton). Prefira importar `api` direto: não é um hook. */
export const api = client;

/** @deprecated mantido por compatibilidade; use `api`. */
export const useApi = () => client;
