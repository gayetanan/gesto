"use client";
import ErrorView from "@/components/error-view";

/** Kenbe erè paj dashboard yo (DB pa disponib, pa gen entènèt, bug...) san kraze meni an. */
export default function DashboardError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView {...props} />;
}
