"use client";
import ErrorView from "@/components/error-view";

/** Kenbe erè paj ki deyò dashboard la (login, register, onboarding...). */
export default function RootError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-muted p-4">
      <ErrorView {...props} />
    </main>
  );
}
