"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { switchBusiness, switchBranch } from "@/actions/settings";
/** Seleksyon antrepriz ak filyal aktif nan meni an. */
export default function Switchers({ businesses, currentBusiness, branches, currentBranch, logo }: { businesses: { id: string; name: string }[]; currentBusiness: string; branches: { id: string; name: string }[]; currentBranch: string; logo: boolean }) {
  const { translator: t } = useTranslator(); const router = useRouter();
  return (<div className="mb-3 space-y-2">
    {logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/business-logo/${currentBusiness}`} alt="" className="h-10 max-w-full object-contain" />}
    <select aria-label={t("business")} className="input py-1 text-sm" value={currentBusiness} onChange={async event => { await switchBusiness(event.target.value); router.push("/dashboard"); router.refresh(); }}>{businesses.map(business => <option key={business.id} value={business.id}>{business.name}</option>)}</select>
    {branches.length > 1 && <select aria-label={t("branch")} className="input py-1 text-sm" value={currentBranch} onChange={async event => { await switchBranch(event.target.value); router.refresh(); }}>{branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select>}
    <Link href="/onboarding" className="block text-xs text-sub underline">{t("newBusiness")}</Link></div>);
}
