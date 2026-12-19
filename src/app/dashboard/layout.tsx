import Link from "next/link";
import { signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRequestContext } from "@/lib/context";
import { getTranslate } from "@/i18n/server";
import LangSwitch from "@/components/lang-switch";
import Switchers from "@/components/switchers";
import { Toaster } from "@/components/shadcn/toast";
import { pendingApprovalsCount } from "@/actions/approvals";
import { syncSystemRoles } from "@/lib/rolesync";
import Sidebar from "@/components/Sidebar";
import { isAppError } from "@/lib/app-error";

interface Props {
  children: React.ReactNode;
}
/** Layout tablodbò a: meni, chanje antrepriz/filyal, badj notifikasyon ak apwobasyon. */
export default async function DashLayout({ children }: Props) {
  const { translate } = await getTranslate();
  let unread = 0,
    approvals = 0,
    mustChange = false,
    hasBusiness = true,

    switcher: {
      businesses: { id: string; name: string }[];
      cur: string;
      branches: { id: string; name: string }[];
      branch: string;
      logo: boolean;
    } | null = null;

  try {
    const context = await getRequestContext();

    await syncSystemRoles(context.businessId);

    const businessMembers = await db.businessMember.findMany({
        where: { userId: context.userId, active: true },
        include: { business: true },
      }),
      branches = context.member.branchId
        ? []
        : await db.branch.findMany({
            where: { businessId: context.businessId },
            orderBy: { name: "asc" },
          });
    switcher = {
      businesses: businessMembers.map((membership) => ({
        id: membership.businessId,
        name: membership.business.name,
      })),

      cur: context.businessId,
      branches: branches.map((branch) => ({
        id: branch.id,
        name: branch.name,
      })),
      
      branch: context.branchId,
      logo: !!context.business.logo,
    };
    mustChange = !!(
      await db.user.findUnique({
        where: { id: context.userId },
        select: { mustChangePassword: true },
      })
    )?.mustChangePassword;
    approvals = await pendingApprovalsCount();
    unread = await db.notification.count({
      where: {
        businessId: context.businessId,
        read: false,
        OR: [{ userId: null }, { userId: context.userId }],
      },
    });
  } catch (error) {
    // Erè atann (pa konekte, pa gen antrepriz, 2FA...): paj la jere yo. Log sèlman sa ki pa nòmal.
    if (isAppError(error, "NO_BUSINESS")) hasBusiness = false;
    else if (!isAppError(error)) console.error("[dashboard-layout]", error);
  }
  async function out() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }
  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print shrink-0 border-b border-border bg-muted p-4 md:w-60 md:border-b-0 md:border-r">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-lg font-bold">ABC</p>
          <LangSwitch />
        </div>
        {switcher && (
          <Switchers
            businesses={switcher.businesses}
            currentBusiness={switcher.cur}
            branches={switcher.branches}
            currentBranch={switcher.branch}
            logo={switcher.logo}
          />
        )}
        <Sidebar
          unread={unread}
          approvals={approvals}
          mustChange={mustChange}
          hasBusiness={hasBusiness}
        />
        <Link
          href="/dashboard/profile"
          className="mt-3 block text-sm underline"
        >
          {translate("nav_profile")}
        </Link>
        <form action={out} className="mt-2">
          <button className="text-sm text-sub underline">
            {translate("logout")}
          </button>
        </form>
      </aside>
      <Toaster />
      <div className="min-w-0 flex-1">
        {mustChange && (
          <Link
            href="/dashboard/profile"
            className="no-print block bg-amber-100 px-4 py-2 text-sm text-amber-900"
          >
            {translate("mustChangeBanner")}
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}
