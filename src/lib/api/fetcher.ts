import { ApiError } from "#/lib/types/error-types";

/**
 * O navegador chama o backend direto (precisa de CORS com credenciais).
 * `VITE_API_URL` é gravada no build; sem ela, usa a porta 8080 do mesmo host,
 * o que funciona em localhost e pelo IP da máquina na rede.
 */
const getApiBaseUrl = () => {
  const publicUrl = import.meta.env.VITE_API_URL?.trim();
  const origin =
    typeof window !== "undefined"
      ? publicUrl ||
        `${window.location.protocol}//${window.location.hostname}:8080`
      : // No SSR, `API_URL` permite um endereço interno.
        process.env.API_URL?.trim() || publicUrl || "http://localhost:8080";
  const baseUrl = origin.replace(/\/+$/, "");
  return baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;
};

const send = (url: string, options: RequestInit) =>
  fetch(`${getApiBaseUrl()}${url}`, { ...options, credentials: "include" });

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch (error) {
    // Um erro pode vir sem JSON (proxy, HTML); um sucesso inválido é falha.
    if (response.ok) throw error;
    return undefined;
  }
}

async function logout() {
  try {
    await send("/auth/sign-out", { method: "POST" });
    console.error("User logged out due to unauthorized access.");
  } catch (error) {
    console.error("Error signing out:", error);
  }
  if (typeof window !== "undefined" && window.location.pathname !== "/") {
    window.location.href = "/";
  }
}

/** Usado por todas as funções geradas pelo Orval. Respostas fora de 2xx lançam `ApiError`. */
export async function apiFetch<T>(
  url: string,
  options: RequestInit,
): Promise<T> {
  const response = await send(url, options);
  const body = await readBody(response);

  if (response.ok) return body as T;

  const error = body as { message?: string; logout?: boolean } | undefined;
  const isAuthRequest =
    url.startsWith("/auth/sign-in") || url.startsWith("/auth/sign-out");
  const unauthorized = response.status === 401 || response.status === 403;
  if (!isAuthRequest && (unauthorized || error?.logout === true)) {
    await logout();
  }

  // Sem mensagem do backend, quem chamou define o texto (ver `api-result.ts`).
  throw new ApiError(error?.message ?? "", response.status, error?.logout);
}
