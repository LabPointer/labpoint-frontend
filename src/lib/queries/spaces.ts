import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { components } from "#/lib/utils/api";
import { assertOk, unwrapList } from "#/lib/utils/api-result";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import { api } from "#/lib/utils/restapi";

export type Space = components["schemas"]["SpaceResponseDTO"];
export type SpaceParams = {
  search?: string;
  subjects?: number[];
  resources?: number[];
  /** `true` = bloqueado (inativo), `false` = liberado (ativo), `undefined` = todos */
  locked?: boolean;
  /** capacidade mínima */
  capacity?: number;
  /** janela de disponibilidade, formato yyyy-MM-dd */
  startAt?: string;
  endAt?: string;
  schedules?: number[];
  limit?: number;
  offset?: number;
};

export const spaceKeys = {
  all: ["spaces"] as const,
  list: (params: SpaceParams) => [...spaceKeys.all, "list", params] as const,
};

export function useSpaces(
  params: SpaceParams = {},
  options: { enabled?: boolean } = {},
) {
  const {
    search,
    subjects,
    resources,
    locked,
    capacity,
    startAt,
    endAt,
    schedules,
    limit = 30,
    offset = 0,
  } = params;

  return useQuery({
    queryKey: spaceKeys.list({
      search: search || undefined,
      subjects,
      resources,
      locked,
      capacity,
      startAt,
      endAt,
      schedules,
      limit,
      offset,
    }),
    queryFn: async ({ signal }) =>
      unwrapList(
        await api.GET("/space", {
          params: {
            query: {
              SearchQuery: search || undefined,
              Subjects: subjects?.length ? subjects : undefined,
              Resources: resources?.length ? resources : undefined,
              Locked: locked,
              Capacity: capacity,
              StartAt: startAt,
              EndAt: endAt,
              Schedules: schedules?.length ? schedules : undefined,
              Limit: limit,
              Offset: offset,
            },
          },
          signal,
        }),
        "Erro ao buscar espaços.",
      ),
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
  });
}

export function useCreateSpace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: components["schemas"]["SpaceCreateRequestDTO"]) =>
      assertOk(await api.POST("/space/admin/create", { body })),
    onSuccess: () => {
      notifySuccess("Espaço criado com sucesso!");
      return queryClient.invalidateQueries({ queryKey: spaceKeys.all });
    },
    onError: notifyError,
  });
}

export function useEditSpace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: components["schemas"]["SpaceEditRequestDTO"]) =>
      assertOk(await api.PATCH("/space/admin/edit", { body })),
    onSuccess: () => {
      notifySuccess("Espaço editado com sucesso!");
      return queryClient.invalidateQueries({ queryKey: spaceKeys.all });
    },
    onError: notifyError,
  });
}

/**
 * Exclusão permanente (a coordenação digita o nome para confirmar). Apaga em cascata reservas e históricos
 * ligados ao item, então todas as consultas são invalidadas.
 */
export function useDeleteSpace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: components["schemas"]["AdminDeleteRequestDTO"]) =>
      assertOk(await api.DELETE("/space/admin/delete", { body })),
    onSuccess: () => {
      notifySuccess("Espaço excluído permanentemente.");
      return queryClient.invalidateQueries();
    },
    onError: notifyError,
  });
}
