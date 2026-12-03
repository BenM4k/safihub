"use client";

import { useTranslations } from "next-intl";

export function AuthFooterCopyright() {
  const t = useTranslations("auth");
  return <p>{t("footerCopyright")}</p>;
}
