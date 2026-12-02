"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowLeft, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  submitCoverageRequestAction,
  type CoverageActionState,
} from "@/actions/customer-coverage.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { NeighborhoodRecord } from "@/dal";

interface CoverageRequestFormProps {
  neighborhoods: NeighborhoodRecord[];
  initialNeighborhoodId?: string;
  defaultPhone?: string;
}

const initialState: CoverageActionState = {
  success: false,
};

export function CoverageRequestForm({
  neighborhoods,
  initialNeighborhoodId = "",
  defaultPhone = "",
}: CoverageRequestFormProps) {
  const t = useTranslations("coverage");
  const tErrors = useTranslations("errors");
  const [selectedValue, setSelectedValue] = useState<string>(
    initialNeighborhoodId
  );
  const [neighborhoodText, setNeighborhoodText] = useState("");
  const [phone, setPhone] = useState(defaultPhone);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isOther = selectedValue === "__other__";
  const effectiveNeighborhoodId = isOther ? "" : selectedValue;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isPending) return;
    setError(null);

    const fd = new FormData();
    fd.set("neighborhoodId", effectiveNeighborhoodId);
    if (isOther) {
      fd.set("neighborhoodText", neighborhoodText);
    }
    fd.set("phone", phone);
    if (captchaToken) {
      fd.set("cf-turnstile-response", captchaToken);
    }

    startTransition(async () => {
      try {
        const res = await submitCoverageRequestAction(initialState, fd);
        if (res.success) {
          setIsSuccess(true);
        } else {
          setCaptchaToken("");
          setCaptchaResetKey((k) => k + 1);
          setError(res.error || tErrors("generic"));
        }
      } catch {
        setCaptchaToken("");
        setCaptchaResetKey((k) => k + 1);
        setError(tErrors("networkError"));
      }
    });
  }

  if (isSuccess) {
    return (
      <div className="p-8 sm:p-10 text-center bg-card rounded-3xl border border-border shadow-xs max-w-lg mx-auto w-full flex flex-col items-center animate-enter">
        <div className="size-16 sm:size-20 rounded-3xl bg-success/10 text-success flex items-center justify-center mb-5 shadow-2xs">
          <CheckCircle2 className="size-8 sm:size-10" aria-hidden="true" />
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-heading mb-2">
          {t("successTitle")}
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed max-w-xs">
          {t("successDesc")}
        </p>
        <Button variant="primary" size="pill" asChild className="min-h-11 gap-2 press">
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{t("backHome")}</span>
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 sm:p-8 bg-card rounded-3xl border border-border shadow-xs max-w-lg mx-auto space-y-5 animate-enter"
    >
      <div>
        <h1 className="text-2xl font-black text-heading tracking-tight">
          {t("title")}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          {t("subtitle")}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label
          htmlFor="coverage-neighborhood-select"
          className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
        >
          {t("selectNeighborhood")}
        </Label>
        <Select
          value={selectedValue}
          onValueChange={setSelectedValue}
          disabled={isPending}
        >
          <SelectTrigger
            id="coverage-neighborhood-select"
            className="w-full min-h-11 text-base sm:text-sm"
          >
            <SelectValue placeholder={t("selectNeighborhood")} />
          </SelectTrigger>
          <SelectContent>
            {neighborhoods.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.name} ({n.zoneName || "Bukavu"})
              </SelectItem>
            ))}
            <SelectItem value="__other__">{t("otherNeighborhood")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isOther && (
        <div className="space-y-1.5 animate-enter">
          <Label
            htmlFor="coverage-neighborhood-text"
            className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
          >
            {t("otherNeighborhood")}
          </Label>
          <Input
            id="coverage-neighborhood-text"
            type="text"
            value={neighborhoodText}
            onChange={(e) => setNeighborhoodText(e.target.value)}
            required={isOther}
            maxLength={120}
            disabled={isPending}
            placeholder={t("otherPlaceholder")}
            className="text-base sm:text-sm"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label
          htmlFor="coverage-phone"
          className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
        >
          {t("phoneLabel")}
        </Label>
        <Input
          id="coverage-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          maxLength={24}
          disabled={isPending}
          placeholder={t("phonePlaceholder")}
          className="text-base sm:text-sm"
        />
      </div>

      <TurnstileWidget
        action="coverage-request"
        onToken={setCaptchaToken}
        resetKey={captchaResetKey}
      />

      <div className="pt-2">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isPending}
          className="w-full min-h-11 font-bold gap-2 press cursor-pointer"
        >
          {isPending ? (
            <Spinner className="size-4" aria-label={t("submitting")} />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          <span>{isPending ? t("submitting") : t("submit")}</span>
        </Button>
      </div>
    </form>
  );
}
