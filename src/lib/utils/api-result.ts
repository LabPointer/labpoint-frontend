import { ApiError } from "#/lib/types/error-types";

/** Usa `fallback` quando o backend não mandou mensagem. */
function withFallback(error: unknown, fallback: string) {
  if (error instanceof ApiError) error.message ||= fallback;
  return error;
}

/** Aguarda uma função gerada pelo Orval e garante que veio um corpo. */
export async function unwrap<T>(
  request: Promise<T>,
  fallback = "Erro desconhecido.",
): Promise<NonNullable<T>> {
  try {
    const data = await request;
    if (data === undefined || data === null) {
      throw new ApiError(fallback, 200);
    }
    return data;
  } catch (error) {
    throw withFallback(error, fallback);
  }
}

/** Listagens: o backend responde 404 quando não há itens, o que não é uma falha. */
export async function unwrapList<T>(
  request: Promise<T[]>,
  fallback = "Erro ao carregar dados.",
): Promise<T[]> {
  try {
    return await unwrap(request, fallback);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

/** Respostas sem corpo (204): apenas garante que deu certo. */
export async function assertOk(
  request: Promise<unknown>,
  fallback = "Erro desconhecido.",
): Promise<void> {
  try {
    await request;
  } catch (error) {
    throw withFallback(error, fallback);
  }
}

/** Converte uma promise (ex.: `mutateAsync`) em boolean, sem deixar a rejeição vazar para o chamador. */
export const succeeded = (promise: Promise<unknown>) =>
  promise.then(
    () => true,
    () => false,
  );
