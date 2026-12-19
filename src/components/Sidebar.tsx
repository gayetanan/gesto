import { Key } from "@/i18n/dict";
import Link from "next/link";
import NavLink from "./nav-link";
import { getTranslate } from "@/i18n/server";
import { getRequestContext } from "@/lib/context";
const links: [string, Key, string][] = [
  ["/dashboard", "nav_dashboard", ""],
  ["/dashboard/pos", "nav_pos", "pos_product:read"],
  ["/dashboard/services", "nav_services", "services:read"],
  ["/dashboard/inventory", "nav_inventory", "inventory:read"],
  ["/dashboard/warehouses", "nav_warehouses", "warehouses:read"],
  ["/dashboard/purchasing", "nav_purchasing", "purchasing:read"],
  ["/dashboard/requisitions", "nav_requisitions", "requisitions:read"],
  ["/dashboard/suppliers", "nav_suppliers", "suppliers:read"],
  ["/dashboard/customers", "nav_customers", "customers:read"],
  ["/dashboard/expenses", "nav_expenses", "expenses:read"],
  ["/dashboard/debts", "nav_debts", "debts:read"],
  ["/dashboard/transfers", "nav_transfers", "transfers:read"],
  ["/dashboard/assets", "nav_assets", "assets:read"],
  ["/dashboard/refunds", "nav_refunds", "refunds:read"],
  ["/dashboard/reports", "nav_reports", "reports:read"],
  ["/dashboard/branches", "nav_branches", "branches:read"],
  ["/dashboard/data", "nav_data", "data:read"],
  ["/dashboard/accounting", "nav_accounting", "users:read"],
  ["/dashboard/tax", "nav_tax", "users:read"],
  ["/dashboard/currency", "nav_currency", "users:read"],
  ["/dashboard/members", "nav_members", "users:read"],
  ["/dashboard/payroll", "nav_payroll", "users:read"],
  ["/dashboard/integrations", "nav_integrations", "users:read"],
  ["/dashboard/settings", "nav_settings", "users:read"],
  ["/dashboard/print-settings", "nav_printing", "users:read"],
  ["/dashboard/audit", "nav_audit", "users:read"],
  ["/dashboard/approvals", "nav_approvals", "users:read"],
  ["/dashboard/notifications", "nav_notifications", "users:read"],
];
interface Props {
  unread: number;
  approvals: number;
  mustChange: boolean;
  /** Fo si itilizatè a poko gen antrepriz: tout paj aksyon yo bezwen youn, kidonk nou montre sèlman Dashboard + "Kreye antrepriz". */
  hasBusiness: boolean;
  //   switcher: {
  //     businesses: { id: string; name: string }[];
  //     cur: string;
  //     branches: { id: string; name: string }[];
  //     branch: string;
  //     logo: boolean;
  //   } | null;
}

async function Sidebar({ unread, approvals, hasBusiness }: Props) {
  const context = await getRequestContext();
  const { translate } = await getTranslate();
  if (!hasBusiness)
    return (
      <nav className="flex gap-1 overflow-x-auto text-sm md:flex-col">
        <NavLink href="/dashboard" exact>
          {translate("nav_dashboard")}
        </NavLink>
        <Link
          href="/onboarding"
          className="whitespace-nowrap rounded-md bg-primary px-3 py-2 font-medium text-white hover:opacity-90"
        >
          {translate("nb_create")}
        </Link>
      </nav>
    );
  return (
    <nav className="flex gap-1 overflow-x-auto text-sm md:flex-col">
      {links.map(([href, key, permission]) => {
        if (href === "/dashboard")
          return (
            <NavLink key={href} href={href} exact={true}>
              {translate(key)}
            </NavLink>
          );
        if (
          href !== "/dashboard" &&
          permission &&
          context?.perms.has(permission)
        ) {
          return (
            <NavLink key={href} href={href} exact={href === "/dashboard"}>
              {translate(key)}
              {key === "nav_notifications" && unread > 0 && (
                <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-white">
                  {unread}
                </span>
              )}
              {key === "nav_approvals" && approvals > 0 && (
                <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs text-white">
                  {approvals}
                </span>
              )}
            </NavLink>
          );
        }
      })}
    </nav>
  );
}

export default Sidebar;
