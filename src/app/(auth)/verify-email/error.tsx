"use client";

import { AuthErrorCard } from "@/components/auth/auth-error-card";

export default function VerifyEmailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <AuthErrorCard error={error} reset={reset} />;
}
