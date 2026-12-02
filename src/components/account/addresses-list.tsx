"use client";

import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { MapPin, Phone, Plus, Star, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  deleteAddressAction,
  setDefaultAddressAction,
} from "@/actions/customer-account.actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";

const AddAddressDialog = dynamic(
  () => import("./add-address-dialog").then((m) => m.AddAddressDialog),
  { ssr: false }
);

const DeleteAddressDialog = dynamic(
  () => import("./delete-address-dialog").then((m) => m.DeleteAddressDialog),
  { ssr: false }
);

interface AddressesListProps {
  addresses: CustomerAddressRecord[];
  neighborhoods: NeighborhoodRecord[];
  defaultPhone?: string;
}

export function AddressesList({
  addresses,
  neighborhoods,
  defaultPhone = "",
}: AddressesListProps) {
  const t = useTranslations("account");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const handleSetDefault = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await setDefaultAddressAction(id);
      if (!res.success) {
        setError(res.error || t("addressDefaultError"));
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setError(null);
    setDeleteTarget(null);
    startTransition(async () => {
      const res = await deleteAddressAction(targetId);
      if (!res.success) {
        setError(res.error || t("addressDeleteError"));
      }
    });
  };

  return (
    <div className="p-6 bg-card rounded-2xl border border-border shadow-2xs space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <h2 className="text-base font-bold text-heading">
          {t("addressesTab")}
        </h2>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => setIsAddOpen(true)}
          className="min-h-11 px-3.5 font-bold gap-1.5 press"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{t("addAddress")}</span>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {addresses.length === 0 ? (
        <p className="text-xs text-muted-foreground py-6 text-center">
          {t("noAddresses")}
        </p>
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => {
            const displayLabel =
              addr.label || addr.neighborhoodName || t("addressFallback");

            return (
              <div
                key={addr.id}
                className={`p-4 rounded-xl border transition card-interactive ${
                  addr.isDefault
                    ? "border-primary/40 bg-primary-soft/40"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-heading">
                        {displayLabel}
                      </span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground">
                          {t("defaultBadge")}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-foreground flex items-center gap-1.5">
                      <MapPin
                        className="size-3.5 text-muted-foreground shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {addr.landmark}
                        {addr.neighborhoodName ? ` (${addr.neighborhoodName})` : ""}
                      </span>
                    </p>

                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Phone
                        className="size-3.5 text-muted-foreground shrink-0"
                        aria-hidden="true"
                      />
                      <span>{addr.phone}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!addr.isDefault && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleSetDefault(addr.id)}
                        aria-label={t("setDefaultAddress")}
                        title={t("setDefaultAddress")}
                        className="min-h-11 min-w-11 p-0 text-muted-foreground hover:text-warning hover:bg-muted press"
                      >
                        <Star className="size-4" aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        setDeleteTarget({ id: addr.id, label: displayLabel })
                      }
                      aria-label={t("deleteAddress")}
                      title={t("deleteAddress")}
                      className="min-h-11 min-w-11 p-0 text-muted-foreground hover:text-destructive hover:bg-muted press"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isAddOpen && (
        <AddAddressDialog
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          neighborhoods={neighborhoods}
          defaultPhone={defaultPhone}
        />
      )}

      {deleteTarget && (
        <DeleteAddressDialog
          addressLabel={deleteTarget.label}
          isPending={isPending}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
