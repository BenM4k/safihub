"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createAddressAction } from "@/actions/customer-account.actions";
import {
  getAddressCreateSchema,
  type AddressCreateValues,
} from "@/lib/validations/account.schema";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { NeighborhoodRecord } from "@/dal";
import { AddressFormFields } from "./address-form-fields";

interface AddAddressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  neighborhoods: NeighborhoodRecord[];
  defaultPhone?: string;
}

export function AddAddressDialog({
  open,
  onOpenChange,
  neighborhoods,
  defaultPhone = "",
}: AddAddressDialogProps) {
  const t = useTranslations("account");
  const tErrors = useTranslations("errors");
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = getAddressCreateSchema((key) =>
    t(key as Parameters<typeof t>[0])
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressCreateValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      label: "",
      neighborhoodId: "",
      landmark: "",
      phone: defaultPhone,
      isDefault: false,
    },
  });

  const onValidSubmit = async (values: AddressCreateValues) => {
    setServerError(null);

    const formData = new FormData();
    formData.set("label", values.label.trim());
    formData.set("neighborhoodId", values.neighborhoodId);
    formData.set("landmark", values.landmark.trim());
    formData.set("phone", values.phone.trim());
    if (values.isDefault) {
      formData.set("isDefault", "true");
    }

    try {
      const res = await createAddressAction({ success: false }, formData);
      if (!res.success) {
        setServerError(res.error || t("addressSaveError"));
        return;
      }
      reset({
        label: "",
        neighborhoodId: "",
        landmark: "",
        phone: defaultPhone,
        isDefault: false,
      });
      onOpenChange(false);
    } catch {
      setServerError(tErrors("networkError"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="bg-card rounded-3xl p-6 sm:p-7 max-w-md w-full border border-border shadow-2xl"
      >
        <div className="flex items-center gap-2 text-heading font-bold text-lg">
          <MapPin className="size-5 text-primary" aria-hidden="true" />
          <DialogTitle className="text-heading font-bold text-lg">
            {t("addAddress")}
          </DialogTitle>
        </div>

        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onValidSubmit)} noValidate className="space-y-4">
          <AddressFormFields
            neighborhoods={neighborhoods}
            register={register}
            control={control}
            errors={errors}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 px-4 press"
              >
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="min-h-11 px-4 font-bold gap-2 press"
            >
              {isSubmitting ? (
                <>
                  <Spinner className="size-4" aria-label={t("saving")} />
                  <span>{t("saving")}</span>
                </>
              ) : (
                t("saveAddress")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
