import {
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Features shared by every admin table (TanStack Table v9): client-side sorting. */
export const tableFeatureSet = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, datetime: sortFn_datetime, text: sortFn_text },
});
export type AdminColumn<T extends RowData> = ColumnDef<typeof tableFeatureSet, T>;

/** Generic table used by every admin list screen (T0.14): sortable headers, empty state, responsive scroll. */
export function DataTable<T extends RowData>({ data, columns, caption }: { data: T[]; columns: AdminColumn<T>[]; caption: string }) {
  const { t } = useTranslation();
  const table = useTable({ features: tableFeatureSet, columns, data });

  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card shadow-card focus-visible:outline-2 focus-visible:outline-ring" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full min-w-[40rem] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted/60">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                return (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                    className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    {h.isPlaceholder ? null : h.column.getCanSort() ? (
                      <button type="button" onClick={h.column.getToggleSortingHandler()} className="inline-flex items-center gap-1 hover:text-foreground">
                        <table.FlexRender header={h} />
                        {sorted === "asc" ? (
                          <ArrowUp className="size-3.5" aria-label={t("table.sortAsc")} />
                        ) : sorted === "desc" ? (
                          <ArrowDown className="size-3.5" aria-label={t("table.sortDesc")} />
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      <table.FlexRender header={h} />
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-border">
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-muted-foreground">
                {t("table.empty")}
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-accent/40">
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 text-foreground">
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
