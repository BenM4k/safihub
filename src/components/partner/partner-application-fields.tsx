"use client";

import { PartnerApplicationIdentityFields } from "./partner-application-identity-fields";
import { PartnerApplicationOperationsFields } from "./partner-application-operations-fields";

interface PartnerApplicationFieldsProps {
  neighborhoods: { id: string; name: string }[];
  selectedNeighborhoodId: string;
  onSelectNeighborhoodId: (id: string) => void;
  disabled?: boolean;
  t: (key: string) => string;
}

export function PartnerApplicationFields({
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhoodId,
  disabled,
  t,
}: PartnerApplicationFieldsProps) {
  return (
    <div className="flex flex-col gap-6">
      <PartnerApplicationIdentityFields disabled={disabled} t={t} />
      <PartnerApplicationOperationsFields
        neighborhoods={neighborhoods}
        selectedNeighborhoodId={selectedNeighborhoodId}
        onSelectNeighborhoodId={onSelectNeighborhoodId}
        disabled={disabled}
        t={t}
      />
    </div>
  );
}
