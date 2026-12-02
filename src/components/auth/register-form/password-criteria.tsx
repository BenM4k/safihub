"use client";

import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";

export interface PasswordCriteriaChecks {
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  hasLength: boolean;
}

export function evaluateFiveRulePassword(value: string): PasswordCriteriaChecks {
  return {
    hasLower: /[a-z]/.test(value),
    hasUpper: /[A-Z]/.test(value),
    hasNumber: /[0-9]/.test(value),
    hasSpecial: /[^A-Za-z0-9]/.test(value),
    hasLength: value.length >= 8,
  };
}

export function isFiveRulePasswordValid(checks: PasswordCriteriaChecks): boolean {
  return (
    checks.hasLower &&
    checks.hasUpper &&
    checks.hasNumber &&
    checks.hasSpecial &&
    checks.hasLength
  );
}

const CRITERIA_KEYS = [
  "hasLower",
  "hasUpper",
  "hasNumber",
  "hasSpecial",
  "hasLength",
] as const;

interface PasswordCriteriaProps {
  checks: PasswordCriteriaChecks;
}

export function PasswordCriteria({ checks }: PasswordCriteriaProps) {
  const t = useTranslations("auth.passwordCriteria");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pt-1 pb-1">
      {CRITERIA_KEYS.map((key) => {
        const isMet = checks[key];
        return (
          <div
            key={key}
            className={`flex items-center gap-1.5 text-xs transition-colors ${
              isMet ? "text-success font-medium" : "text-muted-foreground"
            }`}
          >
            <CheckCircle2
              className={`size-3.5 shrink-0 transition-colors ${
                isMet
                  ? "text-success fill-success/15"
                  : "text-muted-foreground/40"
              }`}
              aria-hidden="true"
            />
            <span>{t(key)}</span>
          </div>
        );
      })}
    </div>
  );
}
