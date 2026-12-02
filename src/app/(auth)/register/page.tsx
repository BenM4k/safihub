import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/components/auth/register-form/register-form";
import { AuthRedirectGate } from "@/components/auth/auth-redirect-gate";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta");
  return constructMetadata({
    title: t("registerTitle"),
    description: t("registerDesc"),
    noIndex: true,
  });
}

export default function RegisterPage() {
  return (
    <>
      <AuthRedirectGate />
      <RegisterForm />
    </>
  );
}
