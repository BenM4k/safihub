"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle, Camera, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { openDisputeAction } from "@/actions/customer-order.actions";

interface DisputeFormProps {
  orderId: string;
  orderCode: string;
}

type DisputeType = "loss" | "damage" | "payment" | "other";

export function DisputeForm({ orderId, orderCode }: DisputeFormProps) {
  const t = useTranslations("disputes");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const [disputeType, setDisputeType] = useState<DisputeType>("loss");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.set("type", disputeType);
    formData.set("description", description.trim());

    try {
      const res = await openDisputeAction(orderId, formData);
      if (!res.success) {
        setError(res.error || t("submitError"));
        setLoading(false);
        return;
      }

      setSuccess(true);
      router.push(`/orders/${orderId}`);
    } catch {
      setError(tErrors("networkError"));
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-success/10 rounded-3xl border border-success/30 p-8 text-center space-y-4 animate-enter">
        <div className="size-16 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto">
          <CheckCircle2 className="size-8" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-black text-heading">
          {t("disputeOpenedTitle")}
        </h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          {t("disputeOpenedSuccess")}
        </p>
      </div>
    );
  }

  const reasons: Array<{ id: DisputeType; label: string }> = [
    { id: "loss", label: t("reasonLoss") },
    { id: "damage", label: t("reasonDamage") },
    { id: "payment", label: t("reasonPayment") },
    { id: "other", label: t("reasonOther") },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xs space-y-6"
    >
      <div className="border-b border-border pb-4">
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
          {t("orderReference", { code: orderCode })}
        </span>
        <h1 className="text-xl font-black text-heading mt-1">{t("title")}</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          {t("subtitle")}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-3">
        <Label className="text-xs font-bold text-foreground block uppercase tracking-wider">
          {t("reasonLabel")}
        </Label>
        <RadioGroup
          value={disputeType}
          onValueChange={(val) => setDisputeType(val as DisputeType)}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {reasons.map((item) => {
            const active = disputeType === item.id;
            return (
              <Label
                key={item.id}
                htmlFor={`dispute-reason-${item.id}`}
                className={`min-h-11 flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer card-interactive ${
                  active
                    ? "border-primary bg-primary/10 text-heading"
                    : "border-border bg-muted/30 text-foreground hover:border-border-strong"
                }`}
              >
                <RadioGroupItem
                  id={`dispute-reason-${item.id}`}
                  value={item.id}
                />
                <span className="text-xs sm:text-sm font-semibold">
                  {item.label}
                </span>
              </Label>
            );
          })}
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <Label
          htmlFor="dispute-description"
          className="text-xs font-bold text-foreground block uppercase tracking-wider"
        >
          {t("descriptionLabel")}
        </Label>
        <Textarea
          id="dispute-description"
          name="description"
          required
          minLength={5}
          maxLength={2000}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("descriptionPlaceholder")}
          className="rounded-2xl text-base sm:text-sm"
        />
      </div>

      <div className="p-4 rounded-2xl bg-muted/50 border border-border flex items-start gap-3 text-muted-foreground text-xs">
        <Camera className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">{t("photosNote")}</p>
      </div>

      <Button
        type="submit"
        variant="destructive"
        disabled={loading}
        className="w-full min-h-12 font-bold rounded-2xl shadow-md text-sm gap-2 press"
      >
        {loading ? (
          <>
            <Spinner className="size-4" aria-label={t("submitting")} />
            <span>{t("submitting")}</span>
          </>
        ) : (
          <>
            <AlertTriangle className="size-4" aria-hidden="true" />
            <span>{t("submit")}</span>
          </>
        )}
      </Button>
    </form>
  );
}
