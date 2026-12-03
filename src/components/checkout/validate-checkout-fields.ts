import type { TimeSlot } from "@/services/availability";

export type CheckoutFieldErrorKey =
  | "selectSlotError"
  | "selectNeighborhoodError"
  | "landmarkError"
  | "phoneError";

export interface CheckoutFieldValidationInput {
  selectedSlot: TimeSlot | null;
  neighborhoodId: string | null;
  landmark: string;
  phone: string;
}

/**
 * Validates required checkout fields before opening the order review modal.
 * Returns the i18n error key for the first missing field, or null when valid.
 */
export function validateCheckoutFields(
  input: CheckoutFieldValidationInput
): CheckoutFieldErrorKey | null {
  if (!input.selectedSlot) return "selectSlotError";
  if (!input.neighborhoodId) return "selectNeighborhoodError";
  if (!input.landmark.trim()) return "landmarkError";
  if (!input.phone.trim()) return "phoneError";
  return null;
}
