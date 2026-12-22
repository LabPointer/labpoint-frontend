import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useFormDialog } from "#/hooks/use-form-dialog";
import { usePagination } from "#/hooks/use-pagination";
import {
  type Resource,
  useCreateResource,
  useDeleteResource,
  useEditResource,
  useResources,
} from "#/lib/queries/resources";
import { succeeded } from "#/lib/utils/api-result";
import { DEFAULT_PAGE_LIMIT, toPaged } from "#/lib/utils/pagination";
import {
  ManageResourceDialog,
  type ResourceFormData,
} from "@/components/manage-resources/ManageResourceDialog";
import {
  ManageResourceSearchBar,
  type ResourceFilters,
} from "@/components/manage-resources/ManageResourceSearchBar";
import {
  ManageResourceTable,
  resourceColumns,
} from "@/components/manage-resources/ManageResourceTable";
import { DeleteConfirmDialog } from "@/components/shared/DeleteConfirmDialog";
import { ColumnChooser } from "@/components/shared/data-table/ColumnChooser";
import { useColumnPreferences } from "@/components/shared/data-table/use-column-preferences";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { QueryBoundary } from "@/components/shared/QueryBoundary";
import { ResultsHeader } from "@/components/shared/ResultsHeader";

export const Route = createFileRoute("/_private/admin/manage-resources")({
  component: RouteComponent,
});

const initialFilters: ResourceFilters = {
  search: "",
  enabled: undefined,
  reservable: undefined,
  limit: DEFAULT_PAGE_LIMIT,
};

function RouteComponent() {
  const [filters, setFilters] = useState<ResourceFilters>(initialFilters);
  const pagination = usePagination(filters);
  const resources = useResources({
    search: filters.search,
    enabled: filters.enabled,
    reservable: filters.reservable,
    ...pagination.request,
  });
  const { items, hasNext } = toPaged(resources.data, pagination.limit);
  const createResource = useCreateResource();
  const editResource = useEditResource();
  const createDialog = useFormDialog();
  const editDialog = useFormDialog<Resource>();
  const deleteResource = useDeleteResource();
  const deleteDialog = useFormDialog<Resource>();
  const columns = useColumnPreferences("manage-resources", resourceColumns);

  async function handleDelete() {
    const resource = deleteDialog.target;
    if (!resource) return;
    const ok = await succeeded(
      deleteResource.mutateAsync({
        id: resource.id,
        confirmName: resource.name,
      }),
    );
    if (ok) deleteDialog.close();
  }

  async function handleCreate(data: ResourceFormData) {
    const ok = await succeeded(
      createResource.mutateAsync({
        name: data.name,
        description: data.description || null,
        enabled: data.enabled,
        reservable: data.reservable,
        quantity: data.reservable ? data.quantity : null,
      }),
    );
    if (ok) createDialog.close();
  }

  async function handleEdit(data: ResourceFormData) {
    const resource = editDialog.target;
    if (!resource) return;

    const currentQuantity =
      resource.quantity == null ? null : Number(resource.quantity);
    const ok = await succeeded(
      editResource.mutateAsync({
        id: resource.id,
        name: data.name.length > 0 ? data.name : null,
        enabled: data.enabled,
        // "" remove a descrição; `null` mantém a atual
        description:
          data.description === (resource.description ?? "")
            ? null
            : data.description,
        reservable:
          data.reservable === resource.reservable ? null : data.reservable,
        quantity:
          data.reservable && data.quantity !== currentQuantity
            ? data.quantity
            : null,
      }),
    );
    if (ok) editDialog.close();
  }

  return (
    <>
      {createDialog.mounted && (
        <ManageResourceDialog
          key={createDialog.session}
          mode="create"
          open={createDialog.isOpen}
          onClose={createDialog.close}
          onSubmit={handleCreate}
        />
      )}
      {editDialog.target && (
        <ManageResourceDialog
          key={editDialog.session}
          mode="edit"
          resource={editDialog.target}
          open={editDialog.isOpen}
          onClose={editDialog.close}
          onSubmit={handleEdit}
        />
      )}

      {deleteDialog.target && (
        <DeleteConfirmDialog
          key={deleteDialog.session}
          open={deleteDialog.isOpen}
          entityLabel="recurso"
          itemName={deleteDialog.target.name}
          consequences="As reservas deste recurso e o histórico de uso delas também serão excluídos, e ele sai dos espaços onde estava associado."
          isPending={deleteResource.isPending}
          onClose={deleteDialog.close}
          onConfirm={handleDelete}
        />
      )}

      <section className="container mb-8">
        <ManageResourceSearchBar
          onSearch={setFilters}
          onAddNewResource={() => createDialog.open()}
        />
      </section>

      <section className="container">
        <ResultsHeader
          title="Recursos"
          count={items.length}
          actions={<ColumnChooser columns={resourceColumns} state={columns} />}
        />
        <QueryBoundary
          isPending={resources.isPending}
          isFetching={resources.isFetching}
          isError={resources.isError}
          error={resources.error}
          isEmpty={items.length === 0}
          loadingText="Carregando recursos..."
          emptyText="Nenhum recurso encontrado."
        >
          <ManageResourceTable
            resources={items}
            columns={columns.visibleColumns}
            onEdit={editDialog.open}
            onDelete={deleteDialog.open}
          />
        </QueryBoundary>
        <PaginationControls
          page={pagination.page}
          hasNext={hasNext}
          isFetching={resources.isFetching}
          onPageChange={pagination.setPage}
        />
      </section>
    </>
  );
}
