import "server-only";
import { z } from "zod";
import {
  createCoverageRequest,
  getNeighborhoods,
  type CoverageRequestRecord,
  type NeighborhoodRecord,
} from "@/dal";
import { err, ok, type Result } from "@/lib/result";

export const coverageRequestSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .min(8, "INVALID_PHONE")
      .max(24, "INVALID_PHONE")
      .regex(/^[+\d\s().-]+$/, "INVALID_PHONE"),
    neighborhoodId: z
      .string()
      .trim()
      .uuid("INVALID_NEIGHBORHOOD")
      .optional()
      .nullable()
      .or(z.literal("")),
    neighborhoodText: z
      .string()
      .trim()
      .max(120, "INVALID_NEIGHBORHOOD")
      .optional()
      .nullable(),
    userId: z.string().trim().optional().nullable(),
  })
  .refine(
    (data) =>
      Boolean(data.neighborhoodId && data.neighborhoodId.length > 0) ||
      Boolean(data.neighborhoodText && data.neighborhoodText.length > 0),
    {
      message: "INVALID_NEIGHBORHOOD",
      path: ["neighborhoodId"],
    }
  );

export interface SubmitCoverageRequestInput {
  phone: string;
  neighborhoodId?: string | null;
  neighborhoodText?: string | null;
  userId?: string | null;
}

export async function submitCoverageRequest(
  input: SubmitCoverageRequestInput
): Promise<Result<CoverageRequestRecord>> {
  const parsed = coverageRequestSchema.safeParse({
    phone: input.phone,
    neighborhoodId: input.neighborhoodId || undefined,
    neighborhoodText: input.neighborhoodText || undefined,
    userId: input.userId || undefined,
  });

  if (!parsed.success) {
    const code = parsed.error.issues[0]?.message || "INVALID_INPUT";
    return err(code);
  }

  try {
    const record = await createCoverageRequest({
      phone: parsed.data.phone,
      neighborhoodId: parsed.data.neighborhoodId || null,
      neighborhoodText: parsed.data.neighborhoodText || null,
      userId: parsed.data.userId || null,
    });
    return ok(record);
  } catch (error) {
    console.error("[submitCoverageRequest] failed:", error);
    return err("SERVICE_UNAVAILABLE");
  }
}

export async function getCustomerNeighborhoods(): Promise<NeighborhoodRecord[]> {
  return await getNeighborhoods();
}
