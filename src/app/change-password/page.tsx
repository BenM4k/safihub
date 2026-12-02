import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { getCurrentUser, resolvePostAuthRedirectForUser } from "@/services/auth";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { AuthLogo } from "@/components/auth/auth-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta");
  return constructMetadata({
    title: t("changePasswordTitle"),
    description: t("changePasswordDesc"),
    noIndex: true,
  });
}

async function ChangePasswordGate() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!user.mustChangePassword) {
    const dest = await resolvePostAuthRedirectForUser(user.id, user.role);
    redirect(dest);
  }

  return <ChangePasswordForm />;
}

export default async function ChangePasswordPage() {
  const t = await getTranslations("auth");

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between p-4 sm:p-6 lg:p-10 font-sans">
      <header className="w-full max-w-md mx-auto flex items-center justify-between">
        <AuthLogo />
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          <span>{t("changePassword.securityBadge")}</span>
        </span>
      </header>

      <main className="w-full max-w-md mx-auto my-auto bg-card border border-border shadow-xs rounded-3xl p-6 sm:p-8 space-y-6 animate-enter">
        <div className="space-y-1.5 text-left">
          <h1 className="text-xl sm:text-2xl font-black text-heading tracking-tight">
            {t("changePassword.heading")}
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("changePassword.subtitle")}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="space-y-4">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          }
        >
          <ChangePasswordGate />
        </Suspense>
      </main>

      <footer className="w-full max-w-md mx-auto text-center text-xs text-muted-foreground pt-4">
        <p>{t("footerCopyright")}</p>
      </footer>
    </div>
  );
}
