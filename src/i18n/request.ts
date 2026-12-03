import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isValidLocale, type AppLocale } from "./config";

export default getRequestConfig(async ({ locale: explicitLocale }) => {
  let locale: AppLocale;

  if (isValidLocale(explicitLocale)) {
    locale = explicitLocale;
  } else {
    const cookieStore = await cookies();
    const rawLocale = cookieStore.get("NEXT_LOCALE")?.value;
    locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  }

  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
  };
});
