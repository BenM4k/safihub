"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { err, type Result } from "@/lib/result";
import type { NearbyHouseDistance } from "@/dal";
import { findNearbyHousesService } from "@/services/house";
import { rateLimitNearbySearch } from "@/services/abuse";
import { extractClientIp } from "@/lib/http/client-ip";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
import { DEFAULT_NEARBY_RADIUS_KM } from "@/lib/validations/location";

const nearbySearchSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  radiusKm: z
    .number()
    .finite()
    .positive()
    .max(50)
    .default(DEFAULT_NEARBY_RADIUS_KM),
});

export async function findNearbyHousesAction(input: {
  lat: number;
  lng: number;
  radiusKm?: number;
}): Promise<Result<NearbyHouseDistance[]>> {
  const tErrors = await getTranslations("errors");
  const reqHeaders = await headers();
  const clientIp = extractClientIp(reqHeaders) ?? "unknown";

  const limit = await rateLimitNearbySearch(clientIp);
  if (!limit.allowed) {
    return err(tErrors("rateLimited"));
  }

  const parsed = nearbySearchSchema.safeParse(input);
  if (!parsed.success) {
    return err(tErrors("invalidInput"));
  }

  const res = await findNearbyHousesService(parsed.data);
  if (!res.ok) {
    const key = resolvePublicErrorKey(res.error, "serviceUnavailable");
    return err(tErrors(key));
  }

  return res;
}
