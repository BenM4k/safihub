"use client";

import { AuthErrorCard } from "@/components/auth/auth-error-card";

export default function ChangePasswordError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <AuthErrorCard error={error} reset={reset} />
    </div>
  );
}
