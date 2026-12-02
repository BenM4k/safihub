/**
 * Skeleton placeholder matching the CheckoutForm layout (slot picker, address picker, order summary).
 */
export function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-6xl mx-auto w-full space-y-6"
    >
      {/* Title */}
      <div className="space-y-2 border-b border-border pb-4">
        <div className="h-8 w-64 bg-muted rounded-lg animate-shimmer" />
        <div className="h-4 w-80 bg-muted/60 rounded animate-shimmer" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Steps */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Step 1: Slot Picker Card */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="h-5 w-44 bg-muted rounded animate-shimmer" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-muted/60 border border-border animate-shimmer"
                />
              ))}
            </div>
          </div>

          {/* Step 2: Address Card */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="h-5 w-48 bg-muted rounded animate-shimmer" />
            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <div className="h-3.5 w-20 bg-muted/60 rounded animate-shimmer" />
                <div className="h-11 w-full bg-muted/50 border border-border rounded-xl animate-shimmer" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3.5 w-24 bg-muted/60 rounded animate-shimmer" />
                <div className="h-11 w-full bg-muted/50 border border-border rounded-xl animate-shimmer" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3.5 w-28 bg-muted/60 rounded animate-shimmer" />
                <div className="h-11 w-full bg-muted/50 border border-border rounded-xl animate-shimmer" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary Card */}
        <div className="lg:col-span-5 xl:col-span-4 rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5 lg:sticky lg:top-24">
          <div className="h-5 w-32 bg-muted rounded animate-shimmer" />
          <div className="space-y-3 pt-1">
            <div className="flex justify-between">
              <div className="h-4 w-24 bg-muted/60 rounded animate-shimmer" />
              <div className="h-4 w-24 bg-muted rounded animate-shimmer" />
            </div>
            <div className="flex justify-between">
              <div className="h-4 w-28 bg-muted/60 rounded animate-shimmer" />
              <div className="h-4 w-20 bg-muted rounded animate-shimmer" />
            </div>
            <div className="pt-3 border-t border-border flex justify-between items-center">
              <div className="h-5 w-24 bg-muted rounded animate-shimmer" />
              <div className="h-6 w-32 bg-primary/30 rounded-lg animate-shimmer" />
            </div>
          </div>
          <div className="h-12 w-full bg-primary/30 rounded-2xl mt-4 animate-shimmer" />
        </div>
      </div>
    </div>
  );
}
