import { FormSkeleton } from "@/components/skeletons";

/** Skeleton nouvo fakti sèvis. */
export default function Loading() {
  return <FormSkeleton wide sections={2} fields={4} />;
}
