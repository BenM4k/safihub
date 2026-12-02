import { getTranslations } from "next-intl/server";
import { AuthLogo } from "@/components/auth/auth-logo";
import { AuthSidebar } from "@/components/auth/auth-sidebar";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getTranslations("auth");

  return (
    <div className="min-h-dvh w-full bg-background grid grid-cols-1 lg:grid-cols-2">
      {/* Left Column: Navigation, Form, Copyright */}
      <div className="flex flex-col justify-between min-h-dvh p-6 sm:p-10 lg:p-12 xl:p-14">
        <header className="w-full">
          <AuthLogo />
        </header>

        <main className="w-full flex-1 flex flex-col justify-center py-8">
          {children}
        </main>

        <footer className="w-full text-xs text-muted-foreground pt-4">
          <p>{t("footerCopyright")}</p>
        </footer>
      </div>

      {/* Right Column: Full-height route-specific editorial visual */}
      <AuthSidebar />
    </div>
  );
}
