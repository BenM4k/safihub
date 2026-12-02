"use client";

import { useTranslations } from "next-intl";
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import type { NeighborhoodRecord } from "@/dal";
import type { AddressCreateValues } from "@/lib/validations/account.schema";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AddressFormFieldsProps {
  neighborhoods: NeighborhoodRecord[];
  register: UseFormRegister<AddressCreateValues>;
  control: Control<AddressCreateValues>;
  errors: FieldErrors<AddressCreateValues>;
}

export function AddressFormFields({
  neighborhoods,
  register,
  control,
  errors,
}: AddressFormFieldsProps) {
  const t = useTranslations("account");
  const servedNeighborhoods = neighborhoods.filter((n) => n.status === "served");

  return (
    <>
      <div className="space-y-1.5">
        <Label
          htmlFor="address-label"
          className="text-xs font-semibold text-foreground"
        >
          {t("addressLabel")}
        </Label>
        <Input
          id="address-label"
          type="text"
          placeholder={t("addressLabelPlaceholder")}
          className="min-h-11 rounded-xl text-base sm:text-sm"
          {...register("label")}
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="address-neighborhood"
          className="text-xs font-semibold text-foreground"
        >
          {t("neighborhoodLabel")}
        </Label>
        <Controller
          control={control}
          name="neighborhoodId"
          render={({ field }) => (
            <Select
              value={field.value || undefined}
              onValueChange={field.onChange}
            >
              <SelectTrigger
                id="address-neighborhood"
                aria-invalid={Boolean(errors.neighborhoodId)}
                aria-describedby={
                  errors.neighborhoodId
                    ? "address-neighborhood-error"
                    : undefined
                }
                className="w-full min-h-11 rounded-xl text-base sm:text-sm"
              >
                <SelectValue placeholder={t("selectNeighborhood")} />
              </SelectTrigger>
              <SelectContent>
                {servedNeighborhoods.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    {t("noServedNeighborhoods")}
                  </div>
                ) : (
                  servedNeighborhoods.map((n) => (
                    <SelectItem key={n.id} value={n.id}>
                      {n.name} ({n.zoneName || "Bukavu"})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          )}
        />
        {errors.neighborhoodId && (
          <p
            id="address-neighborhood-error"
            className="text-xs text-destructive font-medium"
          >
            {errors.neighborhoodId.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="address-landmark"
          className="text-xs font-semibold text-foreground"
        >
          {t("addressLandmarkLabel")}
        </Label>
        <Input
          id="address-landmark"
          type="text"
          placeholder={t("addressLandmarkPlaceholder")}
          aria-invalid={Boolean(errors.landmark)}
          aria-describedby={
            errors.landmark ? "address-landmark-error" : undefined
          }
          className="min-h-11 rounded-xl text-base sm:text-sm"
          {...register("landmark")}
        />
        {errors.landmark && (
          <p
            id="address-landmark-error"
            className="text-xs text-destructive font-medium"
          >
            {errors.landmark.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="address-phone"
          className="text-xs font-semibold text-foreground"
        >
          {t("addressPhoneLabel")}
        </Label>
        <Input
          id="address-phone"
          type="tel"
          autoComplete="tel"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? "address-phone-error" : undefined}
          className="min-h-11 rounded-xl text-base sm:text-sm"
          {...register("phone")}
        />
        {errors.phone && (
          <p
            id="address-phone-error"
            className="text-xs text-destructive font-medium"
          >
            {errors.phone.message}
          </p>
        )}
      </div>

      <Controller
        control={control}
        name="isDefault"
        render={({ field }) => (
          <div className="flex items-center gap-3 pt-1 min-h-11">
            <Checkbox
              id="address-is-default"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
            <Label
              htmlFor="address-is-default"
              className="text-xs text-foreground font-medium cursor-pointer"
            >
              {t("setDefaultAddress")}
            </Label>
          </div>
        )}
      />
    </>
  );
}
