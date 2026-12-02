import { z } from "zod";

export const DISPUTE_TYPES = ["loss", "damage", "payment", "other"] as const;
export type DisputeType = (typeof DISPUTE_TYPES)[number];

export type DisputeFormTranslator = (key: string) => string;

export const disputeFormSchema = z.object({
  type: z.enum(DISPUTE_TYPES).default("other"),
  description: z.string().trim().min(5).max(2000),
});

export function getDisputeFormSchema(t: DisputeFormTranslator) {
  return z.object({
    type: z.enum(DISPUTE_TYPES),
    description: z
      .string()
      .trim()
      .min(5, t("descriptionTooShort"))
      .max(2000, t("descriptionTooLong")),
  });
}

export type DisputeFormValues = {
  type: DisputeType;
  description: string;
};
