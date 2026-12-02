import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form/login-form";
import { AuthRedirectGate } from "@/components/auth/auth-redirect-gate";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta");
  return constructMetadata({
    title: t("loginTitle"),
    description: t("loginDesc"),
    noIndex: true,
  });
}

export default function LoginPage() {
  return (
    <>
      <AuthRedirectGate />
      <LoginForm />
    </>
  );
}
