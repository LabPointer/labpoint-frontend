import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useFormDialog } from "#/hooks/use-form-dialog";
import { usePagination } from "#/hooks/use-pagination";
import {
  type AdminReserve,
  useAdminReserves,
  useCancelAdminReserve,
  useEditAdminReserve,
} from "#/lib/queries/admin-reserves";
import { toApiDate } from "#/lib/queries/reserves";
import { succeeded } from "#/lib/utils/api-result";
import { paginateLocal } from "#/lib/utils/pagination";
import { CancelReserveDialog } from "@/components/history/CancelReserveDialog";
import {
  activeAdminLinkedResources,
  type ManageReserveEditData,
  ManageReserveEditDialog,
} from "@/components/manage-reserves/ManageReserveEditDialog";
import {
  initialReserveFilters,
  ManageReserveSearchBar,
  type ReserveFilters,
} from "@/components/manage-reserves/ManageReserveSearchBar";
import {
  ManageReserveTable,
  reserveColumns,
} from "@/components/manage-reserves/ManageReserveTable";
import { sameResources } from "@/components/reserve/ReserveResourcesField";
import { ColumnChooser } from "@/components/shared/data-table/ColumnChooser";
import { SelectionExportButton } from "@/components/shared/data-table/SelectionExportButton";
import { useColumnPreferences } from "@/components/shared/data-table/use-column-preferences";
import { useRowSelection } from "@/components/shared/data-table/use-row-selection";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { QueryBoundary } from "@/components/shared/QueryBoundary";
import { ResultsHeader } from "@/components/shared/ResultsHeader";
import { exportReservesUsagePdf } from "@/components/usage/export-usage-reports";

export const Route = createFileRoute("/_private/admin/manage-space-reserves")({
  component: RouteComponent,
});

const reserveKey = (reserve: { id: number | string }) => Number(reserve.id);

const formatDay = (date: string) => date.split("-").reverse().join("/");

function RouteComponent() {
  const selection = useRowSelection<AdminReserve>(reserveKey);
  const clearSelection = selection.clear;
  const [isExporting, setIsExporting] = useState(false);
  const columns = useColumnPreferences("manage-space-reserves", reserveColumns);
  const [filters, setFilters] = useState<ReserveFilters>(initialReserveFilters);
  const pagination = usePagination(filters);

  // Filtros novos = outra lista: a seleção anterior não vale mais.
  useEffect(() => {
    void filters;
    clearSelection();
  }, [filters, clearSelection]);

  async function handleExportSelected() {
    setIsExporting(true);
    await exportReservesUsagePdf(
      "space",
      selection.rows.map((r) => ({
        id: Number(r.id),
        title: r.spaces.name,
        subtitle: `${r.account.username} (${r.account.registration}) · ${
          r.dateFrom === r.dateTo
            ? formatDay(r.dateFrom)
            : `${formatDay(r.dateFrom)} a ${formatDay(r.dateTo)}`
        }`,
      })),
    );
    setIsExporting(false);
  }
  const reserves = useAdminReserves({
    spaceIds: filters.spaceIds,
    startAt: filters.startAt,
    endAt: filters.endAt,
    scheduleIds: filters.scheduleIds,
    accountIds: filters.accountIds,
    status: filters.status,
  });
  // GET /space-reserve/admin não tem Limit/Offset: o backend devolve tudo e a página é recortada aqui.
  const { items, hasNext } = paginateLocal(reserves.data, pagination);
  const editReserve = useEditAdminReserve();
  const cancelReserve = useCancelAdminReserve();
  const editDialog = useFormDialog<AdminReserve>();
  const cancelDialog = useFormDialog<AdminReserve>();

  async function handleEdit(data: ManageReserveEditData) {
    const reserve = editDialog.target;
    if (!reserve || !data.range.from) return;

    const startAt = toApiDate(data.range.from);
    const endAt = toApiDate(data.range.to ?? data.range.from);
    const scheduleIds = data.schedules
      .map((schedule) => schedule.id)
      .sort((a, b) => a - b);
    const currentScheduleIds = reserve.schedules
      .map((schedule) => Number(schedule.id))
      .sort((a, b) => a - b);

    const datesChanged =
      startAt !== reserve.dateFrom || endAt !== reserve.dateTo;
    const schedulesChanged =
      scheduleIds.join(",") !== currentScheduleIds.join(",");
    const statusChanged = data.status !== Number(reserve.status);
    const resourcesChanged = !sameResources(
      data.resources,
      activeAdminLinkedResources(reserve),
    );

    // sem alterações: não há o que enviar (o backend recusa PATCH vazio)
    if (
      !datesChanged &&
      !schedulesChanged &&
      !statusChanged &&
      !resourcesChanged
    ) {
      editDialog.close();
      return;
    }

    // campos `null` não são alterados pelo backend: enviamos só o que mudou
    const ok = await succeeded(
      editReserve.mutateAsync({
        reserveId: Number(reserve.id),
        body: {
          status: statusChanged ? data.status : null,
          startAt: datesChanged ? startAt : null,
          endAt: datesChanged ? endAt : null,
          scheduleIds: schedulesChanged ? scheduleIds : null,
          resources: resourcesChanged
            ? data.resources.map((resource) => ({
                resourceId: resource.id,
                quantity: resource.quantity,
              }))
            : null,
        },
      }),
    );
    if (ok) editDialog.close();
  }

  async function handleConfirmCancel() {
    const reserve = cancelDialog.target;
    if (!reserve) return;

    if (await succeeded(cancelReserve.mutateAsync(Number(reserve.id))))
      cancelDialog.close();
  }

  return (
    <>
      {editDialog.target && (
        <ManageReserveEditDialog
          key={editDialog.session}
          reserve={editDialog.target}
          open={editDialog.isOpen}
          onClose={editDialog.close}
          onSubmit={handleEdit}
        />
      )}
      {cancelDialog.target && (
        <CancelReserveDialog
          open={cancelDialog.isOpen}
          spaceName={cancelDialog.target.spaces.name}
          userName={cancelDialog.target.account.username}
          note={
            cancelDialog.target.resources.length
              ? "Os recursos reservados junto com esta sala também serão cancelados."
              : undefined
          }
          isPending={cancelReserve.isPending}
          onClose={cancelDialog.close}
          onConfirm={handleConfirmCancel}
        />
      )}

      <section className="container mb-8">
        <ManageReserveSearchBar onSearch={setFilters} />
      </section>

      <section className="container">
        <ResultsHeader
          title="Reservas"
          count={items.length}
          actions={
            <>
              <SelectionExportButton
                count={selection.count}
                isPending={isExporting}
                onExport={handleExportSelected}
                onClear={selection.clear}
              />
              <ColumnChooser columns={reserveColumns} state={columns} />
            </>
          }
        />
        <QueryBoundary
          isPending={reserves.isPending}
          isFetching={reserves.isFetching}
          isError={reserves.isError}
          error={reserves.error}
          isEmpty={items.length === 0}
          loadingText="Carregando reservas..."
          emptyText="Nenhuma reserva encontrada."
        >
          <ManageReserveTable
            reserves={items}
            columns={columns.visibleColumns}
            selection={selection}
            onEdit={editDialog.open}
            onCancel={cancelDialog.open}
          />
        </QueryBoundary>
        <PaginationControls
          page={pagination.page}
          hasNext={hasNext}
          isFetching={reserves.isFetching}
          onPageChange={pagination.setPage}
        />
      </section>
    </>
  );
}
