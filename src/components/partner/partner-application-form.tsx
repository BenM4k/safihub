"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  AlertCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  submitPartnerApplicationAction,
  type PartnerApplicationActionState,
} from "@/actions/partner-application.actions";
import {
  getPartnerApplicationSchema,
  type PartnerApplicationInput,
} from "@/lib/validations/partner-application.schema";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { PartnerApplicationFields } from "./partner-application-fields";

interface PartnerApplicationFormProps {
  neighborhoods: { id: string; name: string }[];
}

const initialState: PartnerApplicationActionState = {
  success: false,
};

export function PartnerApplicationForm({
  neighborhoods,
}: PartnerApplicationFormProps) {
  const t = useTranslations("partnerApply");
  const tErrors = useTranslations("errors");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const schema = getPartnerApplicationSchema((key) =>
    t(key as Parameters<typeof t>[0]),
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PartnerApplicationInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      houseName: "",
      contactName: "",
      phone: "",
      email: "",
      neighborhoodId: "",
      neighborhoodText: "",
      addressNote: "",
      servicesNote: "",
      hoursNote: "",
      message: "",
    },
  });

  const selectedNeighborhoodId = watch("neighborhoodId") ?? "";

  const onValidSubmit = (values: PartnerApplicationInput) => {
    if (isPending) return;
    setError(null);

    const formData = new FormData();
    formData.set("houseName", values.houseName);
    formData.set("contactName", values.contactName);
    formData.set("phone", values.phone);
    formData.set("email", values.email);
    formData.set("neighborhoodId", values.neighborhoodId ?? "");
    formData.set("neighborhoodText", values.neighborhoodText ?? "");
    formData.set("addressNote", values.addressNote ?? "");
    formData.set("servicesNote", values.servicesNote ?? "");
    formData.set("hoursNote", values.hoursNote ?? "");
    formData.set("message", values.message ?? "");
    if (captchaToken) {
      formData.set("cf-turnstile-response", captchaToken);
    }

    startTransition(async () => {
      try {
        const res = await submitPartnerApplicationAction(
          initialState,
          formData,
        );
        if (res.success) {
          setSuccessMessage(res.message || t("successMessage"));
          setIsSuccess(true);
        } else {
          setCaptchaToken("");
          setCaptchaResetKey((k) => k + 1);
          setError(res.error || t("createFailed"));
        }
      } catch {
        setCaptchaToken("");
        setCaptchaResetKey((k) => k + 1);
        setError(tErrors("networkError"));
      }
    });
  };

  if (isSuccess) {
    return (
      <div className="bg-card rounded-2xl border border-success/30 p-8 sm:p-10 shadow-xs text-center flex flex-col items-center gap-4 animate-enter">
        <div className="size-16 rounded-2xl bg-success/10 text-success flex items-center justify-center shadow-xs">
          <CheckCircle2 className="size-9" aria-hidden="true" />
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-heading">
          {t("successTitle")}
        </h3>
        <p className="text-sm sm:text-base text-muted-foreground max-w-md leading-relaxed">
          {successMessage || t("successMessage")}
        </p>
        <div className="pt-4">
          <Button
            variant="primary"
            size="pill"
            asChild
            className="min-h-11 press"
          >
            <Link href="/">{t("backHome")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit)}
      noValidate
      className="bg-card rounded-2xl border border-border p-6 sm:p-8 shadow-xs flex flex-col gap-7 animate-enter"
    >
      <div className="flex items-center justify-between pb-2 border-b border-border/70">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-heading">
              {t("formCardTitle")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t("formCardSubtitle")}
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
          {t("locationBadge")}
        </span>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <PartnerApplicationFields
        neighborhoods={neighborhoods}
        selectedNeighborhoodId={selectedNeighborhoodId}
        onSelectNeighborhoodId={(id) =>
          setValue("neighborhoodId", id, { shouldValidate: true })
        }
        register={register}
        errors={errors}
        disabled={isPending}
        t={(k) => t(k as Parameters<typeof t>[0])}
      />

      <TurnstileWidget
        action="partner-apply"
        onToken={setCaptchaToken}
        resetKey={captchaResetKey}
      />

      <div className="pt-2 flex flex-col gap-3.5 border-t border-border/70">
        <Button
          type="submit"
          variant="primary"
          disabled={isPending}
          className="w-full min-h-12 font-semibold rounded-xl text-base shadow-xs flex items-center justify-center gap-2 press"
        >
          {isPending ? (
            <>
              <Spinner className="size-4" aria-label={t("submitting")} />
              <span>{t("submitting")}</span>
            </>
          ) : (
            <>
              <Send className="size-4" aria-hidden="true" />
              <span>{t("submitButton")}</span>
            </>
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1.5">
          <ShieldCheck
            className="size-4 text-success shrink-0"
            aria-hidden="true"
          />
          <span>{t("trustFootnote")}</span>
        </p>
      </div>
    </form>
  );
}
