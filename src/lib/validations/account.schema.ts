import { z } from "zod";

export const PHONE_REGEX = /^[+\d\s().-]+$/;

export const uuidIdSchema = z.string().uuid();

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contactPhone: z.string().trim().min(6).max(30).regex(PHONE_REGEX),
});

export const addressCreateSchema = z.object({
  label: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .transform((v) => v || null),
  neighborhoodId: z.string().uuid(),
  landmark: z.string().trim().min(2).max(300),
  phone: z.string().trim().min(6).max(30).regex(PHONE_REGEX),
  isDefault: z.boolean().default(false),
});

export const addressUpdateSchema = z.object({
  addressId: z.string().uuid(),
  label: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v || null)),
  neighborhoodId: z.string().uuid().optional(),
  landmark: z.string().trim().min(2).max(300).optional(),
  phone: z.string().trim().min(6).max(30).regex(PHONE_REGEX).optional(),
  isDefault: z.boolean().optional(),
});

export type AccountTranslator = (key: string) => string;

export function getProfileUpdateSchema(t: AccountTranslator) {
  return z.object({
    name: z.string().trim().min(2, t("nameRequired")).max(120, t("nameRequired")),
    contactPhone: z
      .string()
      .trim()
      .min(6, t("phoneRequired"))
      .max(30, t("phoneRequired"))
      .regex(PHONE_REGEX, t("phoneRequired")),
  });
}

export function getAddressCreateSchema(t: AccountTranslator) {
  return z.object({
    label: z.string().trim().max(60),
    neighborhoodId: z.string().uuid(t("neighborhoodRequired")),
    landmark: z
      .string()
      .trim()
      .min(2, t("landmarkRequired"))
      .max(300, t("landmarkRequired")),
    phone: z
      .string()
      .trim()
      .min(6, t("addressPhoneRequired"))
      .max(30, t("addressPhoneRequired"))
      .regex(PHONE_REGEX, t("addressPhoneRequired")),
    isDefault: z.boolean(),
  });
}

export interface ProfileUpdateValues {
  name: string;
  contactPhone: string;
}

export interface AddressCreateValues {
  label: string;
  neighborhoodId: string;
  landmark: string;
  phone: string;
  isDefault: boolean;
}
