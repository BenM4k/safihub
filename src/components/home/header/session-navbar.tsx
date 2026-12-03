import { Suspense } from "react";
import { getCurrentUser } from "@/services/auth";
import { Navbar } from "./navbar";
import { NavbarFallback } from "./navbar-fallback";
import type { AuthenticatedUser } from "@/services/auth/guards";

interface SessionNavbarProps {
  variant?: "transparent" | "solid";
  user?: AuthenticatedUser | null;
}

async function AuthenticatedNavbar({
  variant,
}: {
  variant: "transparent" | "solid";
}) {
  const user = await getCurrentUser();
  return <Navbar variant={variant} user={user} />;
}

/**
 * Renders the interactive guest Navbar fallback immediately during shell prerender/navigation,
 * then streams the user-authenticated Navbar inside a Suspense boundary
 * without blocking the surrounding page shell.
 */
export function SessionNavbar({
  variant = "transparent",
  user,
}: SessionNavbarProps = {}) {
  if (user !== undefined) {
    return (
      <Suspense fallback={<NavbarFallback variant={variant} />}>
        <Navbar variant={variant} user={user} />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<NavbarFallback variant={variant} />}>
      <AuthenticatedNavbar variant={variant} />
    </Suspense>
  );
}
