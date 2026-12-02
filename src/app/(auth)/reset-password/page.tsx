import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/reset-password-form/reset-password-form";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta");
  return constructMetadata({
    title: t("resetTitle"),
    description: t("resetDesc"),
    noIndex: true,
  });
}

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
