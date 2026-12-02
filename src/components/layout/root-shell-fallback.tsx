/**
 * Provider-independent loading shell rendered while RootProviders resolves
 * locale, messages, and root UI providers on request streaming boundaries.
 */
export function RootShellFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <div className="sticky top-0 z-30 h-18 border-b border-border bg-card/85 px-4 sm:px-6 flex items-center justify-between">
        <div className="h-7 w-28 rounded-lg bg-muted animate-shimmer" />
        <div className="h-9 w-24 rounded-xl bg-muted animate-shimmer" />
      </div>
      <div className="h-0.5 w-full bg-primary/20 animate-pulse" />
      <div className="flex-1 container-page py-12 space-y-6">
        <div className="h-8 w-56 rounded-xl bg-muted animate-shimmer" />
        <div className="h-24 w-full max-w-2xl rounded-2xl bg-muted animate-shimmer" />
      </div>
    </div>
  );
}
