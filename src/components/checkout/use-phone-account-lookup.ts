"use client";

import { useEffect, useState } from "react";
import { lookupCheckoutPhoneAction } from "@/actions/customer-order.actions";
import { toDrcNationalDigits } from "@/lib/phone-utils";

export interface PhoneAccountMatchState {
  status: "idle" | "checking" | "matched" | "none";
  firstName: string | null;
}

interface LookupSnapshot {
  digits: string;
  status: "checking" | "matched" | "none";
  firstName: string | null;
}

/**
 * Debounced phone lookup for guest checkout to recognise existing customer accounts.
 */
export function usePhoneAccountLookup(
  phone: string,
  enabled: boolean
): PhoneAccountMatchState {
  const nationalDigits = enabled ? toDrcNationalDigits(phone) : null;
  const [snapshot, setSnapshot] = useState<LookupSnapshot | null>(null);

  useEffect(() => {
    if (!nationalDigits) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      setSnapshot({ digits: nationalDigits, status: "checking", firstName: null });

      lookupCheckoutPhoneAction(nationalDigits)
        .then((res) => {
          if (cancelled) return;
          if (res.success && res.match) {
            setSnapshot({
              digits: nationalDigits,
              status: "matched",
              firstName: res.match.firstName,
            });
          } else {
            setSnapshot({
              digits: nationalDigits,
              status: "none",
              firstName: null,
            });
          }
        })
        .catch(() => {
          if (cancelled) return;
          setSnapshot({
            digits: nationalDigits,
            status: "none",
            firstName: null,
          });
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [nationalDigits]);

  if (!nationalDigits || !snapshot || snapshot.digits !== nationalDigits) {
    return { status: "idle", firstName: null };
  }

  return {
    status: snapshot.status,
    firstName: snapshot.firstName,
  };
}
