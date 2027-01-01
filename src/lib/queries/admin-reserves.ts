import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getSpaceReserveAdmin,
  patchSpaceReserveAdminEditReserveId,
} from "#/lib/api/generated/endpoints";
import type {
  AdminSpaceReserveEditRequestDTO,
  AdminSpaceReserveResponseDTO,
} from "#/lib/api/generated/model";
import { assertOk, unwrapList } from "#/lib/utils/api-result";
import { notifyError, notifySuccess } from "#/lib/utils/notify";
import {
  invalidateReservations,
  RESERVE_STATUS,
  reserveKeys,
} from "./reserves";

export type AdminReserve =
  AdminSpaceReserveResponseDTO;

export type AdminReserveParams = {
  /** só reservas desses espaços (vazio = todos) */
  spaceIds?: number[];
  /** yyyy-MM-dd (obrigatório no backend) */
  startAt: string;
  /** yyyy-MM-dd (obrigatório no backend) */
  endAt: string;
  scheduleIds?: number[];
  accountIds?: string[];
  status?: number;
};

export const adminReserveKeys = {
  list: (params: AdminReserveParams) =>
    [...reserveKeys.all, "admin", "list", params] as const,
};

export function useAdminReserves(params: AdminReserveParams) {
  const { spaceIds, startAt, endAt, scheduleIds, accountIds, status } = params;

  return useQuery({
    queryKey: adminReserveKeys.list({
      spaceIds: spaceIds?.length ? spaceIds : undefined,
      startAt,
      endAt,
      scheduleIds,
      accountIds,
      status,
    }),
    queryFn: async ({ signal }) =>
      unwrapList(
        getSpaceReserveAdmin({
              SpaceIds: spaceIds?.length ? spaceIds : undefined,
              StartAt: startAt,
              EndAt: endAt,
              ScheduleIds: scheduleIds?.length ? scheduleIds : undefined,
              AccountIds: accountIds?.length ? accountIds : undefined,
              Status: status,
            }, { signal }),
        "Erro ao buscar reservas.",
      ),
    placeholderData: keepPreviousData,
  });
}

type AdminEditBody = AdminSpaceReserveEditRequestDTO;

/** Campos `null` não são alterados pelo backend. */
export function useEditAdminReserve() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reserveId,
      body,
    }: {
      reserveId: number;
      body: AdminEditBody;
    }) =>
      assertOk(
        patchSpaceReserveAdminEditReserveId(reserveId, body),
      ),
    onSuccess: () => {
      notifySuccess("Reserva atualizada com sucesso!");
      return invalidateReservations(queryClient);
    },
    onError: notifyError,
  });
}

/** Não existe endpoint de cancelamento para admin: cancelar é editar o status para "Canceled". */
export function useCancelAdminReserve() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reserveId: number) =>
      assertOk(
        patchSpaceReserveAdminEditReserveId(reserveId, {
            status: RESERVE_STATUS.CANCELED,
            startAt: null,
            endAt: null,
            scheduleIds: null,
          }),
      ),
    onSuccess: () => {
      notifySuccess("Reserva cancelada com sucesso!");
      return invalidateReservations(queryClient);
    },
    onError: notifyError,
  });
}
