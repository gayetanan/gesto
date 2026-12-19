import { Skeleton } from "@/components/shadcn/skeleton";

/**
 * Skeleton chajman pou chak fòm paj (itilize nan loading.tsx yo). Yo swiv menm layout ak client yo
 * (padding, lajè max, griy) pou paj la pa "sote" lè done yo rive.
 */

const Busy = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <main className={className} aria-busy="true" aria-live="polite">
    {children}
  </main>
);

/** Antèt paj: tit + (opsyonèl) rechèch + bouton "Nouvo". */
function PageHeader({ search = true, action = true }: { search?: boolean; action?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Skeleton className="h-8 w-48" />
      {search && <Skeleton className="h-10 w-full max-w-xs" />}
      {action && <Skeleton className="ml-auto h-10 w-28" />}
    </div>
  );
}

/** Tablo (menm kad ak DataTable: card p-0, antèt + liy). */
function TableBlock({ rows = 8, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="card overflow-hidden p-0">
      <div className="flex gap-4 border-b border-border p-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b border-border p-3 last:border-b-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className={"h-4 flex-1 " + (c === 0 ? "max-w-24" : "")} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Kat KPI (dashboard). */
const KpiCard = () => (
  <div className="card space-y-2">
    <Skeleton className="h-4 w-24" />
    <Skeleton className="h-7 w-32" />
  </div>
);

/** Paj lis/tablo: depans, dèt, kliyan, founisè, acha, manm… (fòm ki pi komen an). */
export function TableSkeleton({ rows = 8, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <Busy className="space-y-4 p-4 md:p-8">
      <PageHeader />
      <TableBlock rows={rows} cols={cols} />
    </Busy>
  );
}

/** Tablodbò prensipal: tit, kat KPI, graf, dènye tranzaksyon. */
export function DashboardSkeleton() {
  return (
    <Busy className="space-y-6 p-4 md:p-8">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <KpiCard key={i} />
        ))}
      </div>
      <div className="card space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-56 w-full" />
      </div>
      <TableBlock rows={5} cols={3} />
    </Busy>
  );
}

/** POS: rechèch, kategori, griy pwodui + panye sou kote. */
export function PosSkeleton() {
  return (
    <Busy className="grid gap-4 p-3 md:p-6 lg:grid-cols-[1fr_380px]">
      <section className="min-w-0 space-y-3">
        <Skeleton className="h-10 w-full" />
        <div className="flex gap-2 overflow-hidden pb-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="card min-h-24 space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </section>
      <aside className="card h-fit space-y-3">
        <Skeleton className="h-5 w-32" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-9 flex-1" />
            <Skeleton className="size-9" />
            <Skeleton className="size-9" />
          </div>
        ))}
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-12 w-full" />
      </aside>
    </Busy>
  );
}

/** Fòm / paramèt: tit + seksyon ak chan (label + input). `wide` pou paj ki pi laj (fakti sèvis). */
export function FormSkeleton({ sections = 2, fields = 4, wide = false }: { sections?: number; fields?: number; wide?: boolean }) {
  return (
    <Busy className={"space-y-5 p-4 md:p-8 " + (wide ? "max-w-4xl" : "max-w-3xl")}>
      <Skeleton className="h-8 w-56" />
      {Array.from({ length: sections }).map((_, s) => (
        <div key={s} className="card space-y-3">
          <Skeleton className="h-5 w-40" />
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: fields }).map((_, f) => (
              <div key={f} className="space-y-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-10 w-28" />
        </div>
      ))}
    </Busy>
  );
}

/** Detay / dokiman (PO, kòmand sèvis, pewòl, fakti): antèt + enfo + liy + total. */
export function DetailSkeleton() {
  return (
    <Busy className="max-w-5xl space-y-5 p-4 md:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <div className="ml-auto flex gap-2">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
      </div>
      <div className="card grid gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-1">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-32" />
          </div>
        ))}
      </div>
      <TableBlock rows={5} cols={5} />
      <div className="ml-auto w-full max-w-xs space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-6 w-full" />
      </div>
    </Busy>
  );
}
