import type { Metadata } from "next";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { NotFoundContent } from "@/components/common/not-found-content";
import { constructMetadata } from "@/lib/seo";

export const metadata: Metadata = constructMetadata({
  title: "Page Introuvable (404)",
  description: "La page que vous recherchez n'existe pas ou a été déplacée.",
  noIndex: true,
});

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary-soft selection:text-primary">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex items-center justify-center py-16 sm:py-24 px-4 sm:px-6">
        <NotFoundContent />
      </main>
      <Footer />
    </div>
  );
}
