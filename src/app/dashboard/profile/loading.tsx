import { FormSkeleton } from "@/components/skeletons";

/** Skeleton pwofil (enfo, modpas, 2FA). */
export default function Loading() {
  return <FormSkeleton sections={3} fields={2} />;
}
