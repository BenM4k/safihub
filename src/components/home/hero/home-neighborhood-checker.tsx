import { getCachedNeighborhoods } from "@/lib/cached-data";
import { NeighborhoodChecker } from "./neighborhood-checker";

export async function HomeNeighborhoodChecker() {
  const neighborhoods = await getCachedNeighborhoods();
  if (!neighborhoods || neighborhoods.length === 0) {
    return null;
  }
  return <NeighborhoodChecker neighborhoods={neighborhoods} />;
}
