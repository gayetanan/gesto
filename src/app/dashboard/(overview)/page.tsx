import { isAppError } from "@/lib/app-error";
import Link from "next/link";
import { redirect } from "next/navigation";
import { dashboardData } from "@/actions/dashboard";
import { getTranslate } from "@/i18n/server";
import MonthlyChart from "@/components/monthly-chart";
import NoBusiness from "@/components/no-business";
import NoAccess from "@/components/no-access";

/** Tablodbò prensipal: chif kle (lavant, depans, lajan disponib, alèt stock). */
export default async function Dashboard() {
  const { translate, money } = await getTranslate();
  let data: Awaited<ReturnType<typeof dashboardData>>;

  try {
    data = await dashboardData();
  } catch (error) {
    if (isAppError(error, "UNAUTHENTICATED")) redirect("/login");

    if (isAppError(error, "TWOFA_REQUIRED"))
      redirect("/dashboard/profile?need2fa=1");

    if (isAppError(error, "NO_BUSINESS")) return <NoBusiness />;
    return <NoAccess e={error} />;
  }
  const KpiCard = ({
    l: label,
    v: value,
  }: {
    l: string;
    v: string | number;
  }) => (
    <div className="card">
      <p className="text-sm text-sub">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </div>
  );
  const Section = ({
    id,
    title,
    children,
  }: {
    id: string;
    title?: string;
    children: React.ReactNode;
  }) =>
    data.groups.includes(id) ? (
      <section className="space-y-3">
        {title && <h2 className="font-semibold">{title}</h2>}
        {children}
      </section>
    ) : null;
  const grid = "grid grid-cols-2 gap-4 md:grid-cols-4";
  return (
    <main className="space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">
        {data.business}{" "}
        <span className="text-sm font-normal text-sub">· {data.role}</span>
      </h1>
      {data.setup?.some((source: any) => !source.done) && (
        <section className="card space-y-2">
          <h2 className="font-semibold">{translate("setupChecklist")}</h2>
          <ul className="space-y-1 text-sm">
            {data.setup.map((source: any) => (
              <li key={source.key}>
                {source.done ? "✅" : "⬜"}{" "}
                {source.done ? (
                  <span className="text-sub line-through">
                    {translate("setup_" + source.key)}
                  </span>
                ) : (
                  <Link className="underline" href={source.href}>
                    {translate("setup_" + source.key)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Section id="finance">
        <div className={grid}>
          <KpiCard
            l={translate("kpi_revenue")}
            v={money(data.kpi?.revenue, data.currency)}
          />
          <KpiCard
            l={translate("kpi_expenses")}
            v={money(data.kpi?.expenses)}
          />
          <KpiCard
            l={translate("kpi_net")}
            v={money(data.kpi?.revenue - data.kpi?.expenses)}
          />
          <KpiCard l={translate("kpi_customers")} v={data.counts?.customers} />
          <KpiCard l={translate("dash_assets")} v={money(data.kpi?.assets)} />
          <KpiCard
            l={translate("dash_liabilities")}
            v={money(data.kpi?.liabilities)}
          />
          <KpiCard l={translate("nav_inventory")} v={data.counts?.products} />
          <KpiCard l={translate("nav_services")} v={data.counts?.services} />
        </div>
        <div className="card">
          <p className="mb-2 text-sm font-medium">
            {translate("dash_monthly")}
          </p>
          <MonthlyChart data={data.chart} />
        </div>
      </Section>
      <Section id="cash" title={translate("dash_cash")}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {data.cash?.map((action: any) => (
            <KpiCard
              key={action.name}
              l={action.name}
              v={money(action.balance, action.currency)}
            />
          ))}
        </div>
      </Section>
      <Section id="arap">
        <div className={grid}>
          <KpiCard
            l={translate("dash_ap")}
            v={money(data.arap?.ap, data.currency)}
          />
          <KpiCard l={translate("dash_ar")} v={money(data.arap?.ar)} />
          <KpiCard l={translate("dash_overdue")} v={data.arap?.overdue} />
        </div>
      </Section>
      <Section id="purchasing" title={translate("nav_purchasing")}>
        <div className={grid}>
          <KpiCard
            l={translate("dash_purchases")}
            v={money(data.purchasing?.total, data.currency)}
          />
          <KpiCard
            l={translate("dash_pending_orders")}
            v={data.purchasing?.pending}
          />
          <KpiCard
            l={translate("dash_low_stock")}
            v={data.purchasing?.lowStock}
          />
          <KpiCard
            l={translate("dash_supplier_balances")}
            v={money(data.purchasing?.supplierBalance)}
          />
        </div>
        <ul className="card divide-y divide-border p-0 text-sm">
          {data.purchasing?.recent.map((row: any) => (
            <li key={row.id} className="flex justify-between p-3">
              <Link
                className="underline"
                href={`/dashboard/purchasing/${row.id}`}
              >
                {row.number} · {row.supplier}
              </Link>
              <span>
                {money(row.total, row.currency)} ·{" "}
                {translate("st_" + row.status)}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="cashier" title={translate("nav_pos")}>
        <div className={grid}>
          <KpiCard
            l={translate("dash_today_sales")}
            v={money(data.cashier?.salesToday, data.currency)}
          />
          <KpiCard l={translate("dash_my_tx")} v={data.cashier?.ordersToday} />
          <KpiCard
            l={translate("dash_pending_payments")}
            v={data.cashier?.pendingPayments}
          />
        </div>
        <p className="text-sm font-medium">
          {translate("dash_recent_receipts")}
        </p>
        <ul className="card divide-y divide-border p-0 text-sm">
          {data.cashier?.recent.map((row: any) => (
            <li key={row.id} className="flex justify-between p-3">
              <Link
                className="underline"
                href={`/dashboard/pos/receipt/${row.id}`}
              >
                {row.number}
              </Link>
              <span>
                {money(row.total)} · {translate("st_" + row.status)}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="service" title={translate("nav_services")}>
        <div className={grid}>
          <KpiCard
            l={translate("dash_service_revenue")}
            v={money(data.service?.revenueToday, data.currency)}
          />
          <KpiCard
            l={translate("dash_pending_services")}
            v={data.service?.pending}
          />
          <KpiCard
            l={translate("dash_inprogress")}
            v={data.service?.inProgress}
          />
          <KpiCard
            l={translate("dash_completed")}
            v={data.service?.completed}
          />
          <KpiCard
            l={translate("dash_materials")}
            v={data.service?.materials}
          />
          <KpiCard
            l={translate("dash_pending_payments")}
            v={data.service?.pendingPayments}
          />
        </div>
      </Section>
      <Section id="branch" title={translate("dash_branch")}>
        <div className={grid}>
          <KpiCard
            l={translate("branchRevenue")}
            v={money(data.branch?.revenue, data.currency)}
          />
          <KpiCard
            l={translate("branchExpenses")}
            v={money(data.branch?.expenses)}
          />
          <KpiCard l={translate("netProfit")} v={money(data.branch?.net)} />
          <KpiCard
            l={translate("inventoryValue")}
            v={money(data.branch?.inventory)}
          />
        </div>
        <p className="text-sm font-medium">{translate("dash_cashiers")}</p>
        <ul className="card divide-y divide-border p-0 text-sm">
          {data.branch?.cashiers?.map((cashier: any) => (
            <li key={cashier.cashier} className="flex justify-between p-3">
              <span>{cashier.cashier}</span>
              <span>
                {cashier.orders} · {money(cashier.total)}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="finance" title={translate("dash_recent_tx")}>
        <ul className="card divide-y divide-border p-0 text-sm">
          {data.recent?.map((row: any) => (
            <li key={row.id} className="flex justify-between p-3">
              <span>
                {row.number} · {row.date}
              </span>
              <span>
                {money(row.total)} · {translate("st_" + row.status)}
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}
