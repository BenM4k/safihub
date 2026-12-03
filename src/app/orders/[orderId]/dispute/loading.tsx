import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { DisputeSkeleton } from "@/components/disputes/dispute-skeleton";

export default function OrderDisputeLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12">
        <DisputeSkeleton />
      </main>
      <Footer />
    </div>
  );
}
