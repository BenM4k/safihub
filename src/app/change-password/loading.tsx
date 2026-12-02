import { Skeleton } from "@/components/ui/skeleton";

export default function ChangePasswordLoading() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-md mx-auto flex items-center justify-between">
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-6 w-28 rounded-full" />
      </div>

      <div className="w-full max-w-md mx-auto my-auto bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>

      <div className="w-full max-w-md mx-auto flex justify-center pt-4">
        <Skeleton className="h-4 w-44 rounded" />
      </div>
    </div>
  );
}
