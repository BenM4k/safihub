"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthenticatedUser } from "@/services/auth/guards";

const MobileNavDrawer = dynamic(
  () => import("./mobile-nav-drawer").then((m) => m.MobileNavDrawer),
  { ssr: false }
);

export function MobileNav({ user }: { user?: AuthenticatedUser | null } = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const tNav = useTranslations("nav");

  const toggle = () => setIsOpen((prev) => !prev);
  const close = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggle}
        aria-label={isOpen ? tNav("closeMenu") : tNav("openMenu")}
        aria-expanded={isOpen}
        className="min-h-11 min-w-11 text-heading press"
      >
        {isOpen ? (
          <X className="size-6" aria-hidden="true" />
        ) : (
          <Menu className="size-6" aria-hidden="true" />
        )}
      </Button>

      {isOpen && (
        <MobileNavDrawer isOpen={isOpen} onClose={close} user={user} />
      )}
    </div>
  );
}
