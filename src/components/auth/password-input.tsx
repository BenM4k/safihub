"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

export type PasswordInputProps = Omit<
  ComponentProps<typeof InputGroupInput>,
  "type"
>;

/**
 * Reusable password input with an accessible 44px show/hide visibility toggle
 * built on `@ui-sdk/react` InputGroup primitives.
 */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const t = useTranslations("auth");

  return (
    <InputGroup>
      <InputGroupInput
        type={visible ? "text" : "password"}
        className={cn("text-base sm:text-sm", className)}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={t(visible ? "hidePassword" : "showPassword")}
          className="min-h-11 min-w-11 shrink-0"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
