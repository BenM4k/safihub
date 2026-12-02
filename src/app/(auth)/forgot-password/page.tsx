import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form/forgot-password-form";
import { AuthRedirectGate } from "@/components/auth/auth-redirect-gate";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta");
  return constructMetadata({
    title: t("forgotTitle"),
    description: t("forgotDesc"),
    noIndex: true,
  });
}

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthRedirectGate />
      <ForgotPasswordForm />
    </>
  );
}
