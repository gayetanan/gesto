"use client";
import * as React from "react";
import { useLegacyTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, type LegacyColumnDef } from "@tanstack/react-table/legacy";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/shadcn/table";
import { Button } from "@/components/shadcn/button";
import { useTranslator } from "@/i18n/provider";
import { sortKey } from "@/lib/tablesort";

type Row = { cells: React.ReactNode[] };
/** TanStack Table (sorting by clicking a header, pagination over 25 rows) rendered with shadcn/ui table primitives. Same props as the old simple table, so every list gets it. */
export function DataTable({ head, rows, empty, pageSize = 25 }: { head: string[]; rows: React.ReactNode[][]; empty: string; pageSize?: number }) {
  const { translator: t } = useTranslator();
  const data = React.useMemo<Row[]>(() => rows.map(cells => ({ cells })), [rows]);
  const columns = React.useMemo<LegacyColumnDef<any, Row>[]>(() => head.map((header, i) => ({ id: String(i), header: header, accessorFn: (row: Row) => sortKey(row.cells[i]), cell: (cell: { row: { original: Row } }) => cell.row.original.cells[i], enableSorting: !!header, sortUndefined: "last" })) as never, [head]);
  const table = useLegacyTable({ data, columns, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(), initialState: { pagination: { pageIndex: 0, pageSize } } } as never) as any;
  const pages = table.getPageCount() as number;
  return (<div className="card p-0"><Table><TableHeader>{table.getHeaderGroups().map((headerGroup: any) => <tr key={headerGroup.id}>{headerGroup.headers.map((header: any) => { const sortDirection = header.column.getIsSorted();
      return <TableHead key={header.id} aria-sort={sortDirection === "asc" ? "ascending" : sortDirection === "desc" ? "descending" : undefined}>{header.column.getCanSort() ? <button type="button" className="inline-flex items-center gap-1 hover:underline" onClick={header.column.getToggleSortingHandler()}>{header.column.columnDef.header}<span className="text-xs text-sub">{sortDirection === "asc" ? "▲" : sortDirection === "desc" ? "▼" : ""}</span></button> : header.column.columnDef.header}</TableHead>; })}</tr>)}</TableHeader>
    <TableBody>{table.getRowModel().rows.map((row: any) => <TableRow key={row.id}>{row.getVisibleCells().map((cell: any) => <TableCell key={cell.id}>{cell.column.columnDef.cell(cell.getContext())}</TableCell>)}</TableRow>)}
      {data.length === 0 && <TableRow><TableCell colSpan={head.length} className="p-6 text-sub">{empty}</TableCell></TableRow>}</TableBody></Table>
    {pages > 1 && <div className="flex items-center justify-end gap-2 border-t border-border p-2 text-sm"><span className="text-sub">{table.getState().pagination.pageIndex + 1} / {pages} · {data.length}</span>
      <Button variant="outline" size="sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>{t("prev")}</Button><Button variant="outline" size="sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>{t("next")}</Button></div>}</div>);
}
