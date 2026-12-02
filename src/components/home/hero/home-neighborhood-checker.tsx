import { Suspense } from "react";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { NeighborhoodChecker } from "./neighborhood-checker";

async function CachedNeighborhoodCheckerInner() {
  const neighborhoods = await getCachedNeighborhoods();
  if (!neighborhoods || neighborhoods.length === 0) {
    return null;
  }
  return <NeighborhoodChecker neighborhoods={neighborhoods} />;
}

export function HomeNeighborhoodChecker() {
  return (
    <Suspense fallback={null}>
      <CachedNeighborhoodCheckerInner />
    </Suspense>
  );
}
