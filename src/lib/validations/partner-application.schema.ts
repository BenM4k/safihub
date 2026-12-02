import { z } from "zod";

export type PartnerApplyTranslator = (key: string) => string;

const optionalBoundedString = (max: number) =>
  z.string().trim().max(max).optional().nullable();

const optionalUuidString = z
  .string()
  .trim()
  .uuid("NEIGHBORHOOD_REQUIRED")
  .optional()
  .nullable()
  .or(z.literal(""));

export function getPartnerApplicationSchema(t: PartnerApplyTranslator) {
  return z
    .object({
      houseName: z.string().trim().min(2, t("houseNameRequired")).max(120),
      contactName: z.string().trim().min(2, t("contactNameRequired")).max(120),
      phone: z
        .string()
        .trim()
        .min(6, t("phoneRequired"))
        .max(24)
        .regex(/^[+\d\s().-]+$/, t("phoneRequired")),
      email: z
        .string()
        .trim()
        .min(1, t("emailRequired"))
        .max(160)
        .email(t("emailInvalid")),
      neighborhoodId: z
        .string()
        .trim()
        .uuid(t("neighborhoodRequired"))
        .optional()
        .nullable()
        .or(z.literal("")),
      neighborhoodText: optionalBoundedString(120),
      addressNote: optionalBoundedString(240),
      servicesNote: optionalBoundedString(300),
      hoursNote: optionalBoundedString(200),
      message: optionalBoundedString(1000),
    })
    .refine(
      (data) =>
        Boolean(data.neighborhoodId && data.neighborhoodId.length > 0) ||
        Boolean(data.neighborhoodText && data.neighborhoodText.length > 0),
      {
        message: t("neighborhoodRequired"),
        path: ["neighborhoodId"],
      }
    );
}

export const partnerApplicationSchema = z
  .object({
    houseName: z.string().trim().min(2, "HOUSE_NAME_REQUIRED").max(120),
    contactName: z.string().trim().min(2, "CONTACT_NAME_REQUIRED").max(120),
    phone: z
      .string()
      .trim()
      .min(6, "PHONE_REQUIRED")
      .max(24)
      .regex(/^[+\d\s().-]+$/, "PHONE_REQUIRED"),
    email: z
      .string()
      .trim()
      .min(1, "EMAIL_REQUIRED")
      .max(160)
      .email("EMAIL_INVALID"),
    neighborhoodId: optionalUuidString,
    neighborhoodText: optionalBoundedString(120),
    addressNote: optionalBoundedString(240),
    servicesNote: optionalBoundedString(300),
    hoursNote: optionalBoundedString(200),
    message: optionalBoundedString(1000),
  })
  .refine(
    (data) =>
      Boolean(data.neighborhoodId && data.neighborhoodId.length > 0) ||
      Boolean(data.neighborhoodText && data.neighborhoodText.length > 0),
    {
      message: "NEIGHBORHOOD_REQUIRED",
      path: ["neighborhoodId"],
    }
  );

export type PartnerApplicationInput = z.infer<typeof partnerApplicationSchema>;
