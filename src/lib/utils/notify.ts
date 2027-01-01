import { toast } from "sonner";
import { ApiError } from "#/lib/types/error-types";
import type {
  ErroResponseDTO,
} from "#/lib/api/generated/model";

const base = { duration: 3000, position: "bottom-center" } as const;

export function notifySuccess(message: string) {
  toast.success(message, {
    ...base,
    style: { color: "white", backgroundColor: "green", borderColor: "green" },
  });
}

export function notifyError(
  error: ApiError | ErroResponseDTO | undefined,
) {
  const message =
    error instanceof ApiError
      ? `Erro ${error.status}: ${error.message || "Erro desconhecido."}`
      : error
        ? `Erro ${error.statusCode}: ${error.message}`
        : "Erro desconhecido.";

  toast.error(message, {
    ...base,
    style: { color: "white", backgroundColor: "red", borderColor: "red" },
  });
}
