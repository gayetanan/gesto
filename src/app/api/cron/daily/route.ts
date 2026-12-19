import { db } from "@/lib/db";
import { runRecurring, refreshOverdue, runDepreciation } from "@/lib/finance";
import { checkLowStock, notify } from "@/lib/notify";
import { postRevaluation, previousMonthEnd } from "@/lib/revaluation";
import { retryDeliveries } from "@/lib/webhooks";
import { syncSystemRoles } from "@/lib/rolesync";
import { sendDigest } from "@/lib/digest";
/** Daily job (Vercel Cron: Authorization: Bearer $CRON_SECRET). Recurring expenses, overdue debts, low stock, webhook retries, role sync, and — on the 1st — month-end revaluation + depreciation for businesses that enabled it. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const now = new Date(), monthEnd = now.getUTCDate() === 1 || new URL(req.url).searchParams.get("force") === "month-end", out: Record<string, unknown>[] = [];
  for (const business of await db.business.findMany({ select: { id: true, ownerId: true } })) {
    try {
      await syncSystemRoles(business.id);
      const auto = monthEnd ? await db.businessSetting.findUnique({ where: { businessId_key: { businessId: business.id, key: "auto_month_end" } } }) : null;
      out.push(await db.$transaction(async tx => {
        const warehouses = await tx.warehouse.findMany({ where: { businessId: business.id } }); let low = 0; for (const warehouse of warehouses) low += await checkLowStock(tx, business.id, warehouse.id);
        const summary: Record<string, unknown> = { business: business.id, recurring: await runRecurring(tx, business.id), overdue: await refreshOverdue(tx, business.id), lowStock: low };
        if (auto?.value === true) { const asOf = previousMonthEnd(now); summary.revaluation = await postRevaluation(tx, { businessId: business.id, asOf, userId: business.ownerId }); summary.depreciation = await runDepreciation(tx, { businessId: business.id, upTo: asOf, userId: business.ownerId });
          await notify(tx, { businessId: business.id, type: "MONTH_END", message: `Month-end: revaluation ${summary.revaluation} · depreciation ${summary.depreciation} (${asOf.toISOString().slice(0, 7)})` }); }
        return summary; }, { timeout: 120000 }));
      try { out.push({ business: business.id, digest: await sendDigest(db, business.id) }); } catch (error: any) { out.push({ business: business.id, digestError: String(error.message ?? error) }); }
    } catch (error: any) { out.push({ business: business.id, error: String(error.message ?? error) }); }
  }
  return Response.json({ results: out, webhookRetries: await retryDeliveries() });
}
