"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import type { AuthenticatedUser } from "@/services/auth/guards";

const MobileNavDrawer = dynamic(
  () => import("./mobile-nav-drawer").then((m) => m.MobileNavDrawer),
  { ssr: false }
);

interface MobileNavContextValue {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
  setUser: (user: AuthenticatedUser | null) => void;
}

const MobileNavContext = createContext<MobileNavContextValue | null>(null);

export function useMobileNavContext(): MobileNavContextValue | null {
  return useContext(MobileNavContext);
}

interface MobileNavProviderProps {
  initialUser?: AuthenticatedUser | null;
  children: ReactNode;
}

function isSameNavUser(
  a: AuthenticatedUser | null,
  b: AuthenticatedUser | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.role === b.role &&
    a.isGuest === b.isGuest &&
    a.status === b.status
  );
}

/**
 * Owns interactive MobileNav drawer state outside SessionNavbar's Suspense
 * boundary so streaming auth resolution updates user links in place without
 * unmounting or closing an already-open drawer.
 */
export function MobileNavProvider({
  initialUser = null,
  children,
}: MobileNavProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUserState] = useState<AuthenticatedUser | null>(initialUser);

  const toggle = () => setIsOpen((prev) => !prev);
  const close = () => setIsOpen(false);
  const setUser = (nextUser: AuthenticatedUser | null) => {
    setUserState((prev) => (isSameNavUser(prev, nextUser) ? prev : nextUser));
  };

  return (
    <MobileNavContext.Provider value={{ isOpen, toggle, close, setUser }}>
      {children}
      {isOpen && (
        <MobileNavDrawer isOpen={isOpen} onClose={close} user={user} />
      )}
    </MobileNavContext.Provider>
  );
}
