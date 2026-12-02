"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { updateProfileAction } from "@/actions/customer-account.actions";
import {
  getProfileUpdateSchema,
  type ProfileUpdateValues,
} from "@/lib/validations/account.schema";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

interface ProfileFormProps {
  user: {
    id: string;
    name: string;
    email: string;
    contactPhone: string | null;
  };
}

export function ProfileForm({ user }: ProfileFormProps) {
  const t = useTranslations("account");
  const tErrors = useTranslations("errors");
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState(false);

  const schema = getProfileUpdateSchema((key) =>
    t(key as Parameters<typeof t>[0])
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user.name,
      contactPhone: user.contactPhone || "",
    },
  });

  const onValidSubmit = async (values: ProfileUpdateValues) => {
    setServerError(null);
    setServerSuccess(false);

    const formData = new FormData();
    formData.set("name", values.name.trim());
    formData.set("contactPhone", values.contactPhone.trim());

    try {
      const res = await updateProfileAction({ success: false }, formData);
      if (!res.success) {
        setServerError(res.error || t("profileUpdateError"));
        return;
      }
      setServerSuccess(true);
    } catch {
      setServerError(tErrors("networkError"));
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit)}
      noValidate
      className="p-6 bg-card rounded-2xl border border-border shadow-2xs space-y-4"
    >
      <h2 className="text-base font-bold text-heading border-b border-border pb-3">
        {t("profileTab")}
      </h2>

      {serverError && (
        <Alert variant="destructive">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      {serverSuccess && (
        <Alert variant="success">
          <AlertDescription>{t("profileSuccess")}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label
          htmlFor="profile-name"
          className="text-xs font-semibold text-foreground"
        >
          {t("nameLabel")}
        </Label>
        <Input
          id="profile-name"
          type="text"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "profile-name-error" : undefined}
          className="min-h-11 rounded-xl text-base sm:text-sm"
          {...register("name")}
        />
        {errors.name && (
          <p
            id="profile-name-error"
            className="text-xs text-destructive font-medium"
          >
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="profile-email"
          className="text-xs font-semibold text-foreground"
        >
          {t("emailLabel")}
        </Label>
        <Input
          id="profile-email"
          type="email"
          disabled
          value={user.email}
          className="min-h-11 rounded-xl bg-muted text-muted-foreground text-base sm:text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="profile-phone"
          className="text-xs font-semibold text-foreground"
        >
          {t("phoneLabel")}
        </Label>
        <Input
          id="profile-phone"
          type="tel"
          autoComplete="tel"
          placeholder="0991234567"
          aria-invalid={Boolean(errors.contactPhone)}
          aria-describedby={
            errors.contactPhone ? "profile-phone-error" : undefined
          }
          className="min-h-11 rounded-xl text-base sm:text-sm"
          {...register("contactPhone")}
        />
        {errors.contactPhone && (
          <p
            id="profile-phone-error"
            className="text-xs text-destructive font-medium"
          >
            {errors.contactPhone.message}
          </p>
        )}
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          variant="primary"
          size="default"
          disabled={isSubmitting}
          className="min-h-11 font-bold gap-2 press"
        >
          {isSubmitting ? (
            <>
              <Spinner className="size-4" aria-label={t("saving")} />
              <span>{t("saving")}</span>
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden="true" />
              <span>{t("saveProfile")}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
