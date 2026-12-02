import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { constructMetadata } from "@/lib/seo";
import { toSafeRelativePath } from "@/lib/safe-redirect";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta");
  return constructMetadata({
    title: t("verifyEmailTitle"),
    description: t("verifyEmailDesc"),
    noIndex: true,
  });
}

interface VerifyEmailPageProps {
  searchParams: Promise<{
    token?: string;
    callbackURL?: string;
    error?: string;
  }>;
}

async function VerifyEmailRedirect({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;

  if (params.error) {
    redirect(`/login?error=${encodeURIComponent(params.error)}`);
  }

  if (!params.token) {
    redirect("/login?error=invalid_token");
  }

  const targetCallback = toSafeRelativePath(
    params.callbackURL,
    "/login?verified=true"
  );
  const authEndpoint = `/api/auth/verify-email?token=${encodeURIComponent(
    params.token
  )}&callbackURL=${encodeURIComponent(targetCallback)}`;

  redirect(authEndpoint);
  return null;
}

export default function VerifyEmailPage(props: VerifyEmailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-sm sm:max-w-md mx-auto space-y-4">
          <Skeleton className="h-8 w-48 rounded-lg" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      }
    >
      <VerifyEmailRedirect searchParams={props.searchParams} />
    </Suspense>
  );
}
