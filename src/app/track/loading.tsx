import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";

export default function TrackLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col items-center justify-center py-12 px-4">
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="w-full max-w-lg rounded-3xl border border-border bg-card p-8 sm:p-10 shadow-xs space-y-5"
        >
          <div className="size-16 rounded-3xl bg-muted mx-auto animate-shimmer" />
          <div className="h-7 w-56 rounded-lg bg-muted mx-auto animate-shimmer" />
          <div className="h-4 w-72 rounded bg-muted/60 mx-auto animate-shimmer" />
          <div className="h-12 w-full rounded-2xl bg-muted animate-shimmer" />
          <div className="h-12 w-full rounded-xl bg-primary/30 animate-shimmer" />
        </div>
      </main>
      <Footer />
    </div>
  );
}
