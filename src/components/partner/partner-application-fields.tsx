"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { PartnerApplicationInput } from "@/lib/validations/partner-application.schema";
import { PartnerApplicationIdentityFields } from "./partner-application-identity-fields";
import { PartnerApplicationOperationsFields } from "./partner-application-operations-fields";

interface PartnerApplicationFieldsProps {
  neighborhoods: { id: string; name: string }[];
  selectedNeighborhoodId: string;
  onSelectNeighborhoodId: (id: string) => void;
  register: UseFormRegister<PartnerApplicationInput>;
  errors: FieldErrors<PartnerApplicationInput>;
  disabled?: boolean;
  t: (key: string) => string;
}

export function PartnerApplicationFields({
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhoodId,
  register,
  errors,
  disabled,
  t,
}: PartnerApplicationFieldsProps) {
  return (
    <div className="flex flex-col gap-6">
      <PartnerApplicationIdentityFields
        register={register}
        errors={errors}
        disabled={disabled}
        t={t}
      />
      <PartnerApplicationOperationsFields
        neighborhoods={neighborhoods}
        selectedNeighborhoodId={selectedNeighborhoodId}
        onSelectNeighborhoodId={onSelectNeighborhoodId}
        register={register}
        errors={errors}
        disabled={disabled}
        t={t}
      />
    </div>
  );
}
