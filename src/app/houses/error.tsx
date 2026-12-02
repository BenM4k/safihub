"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as Sentry from "@sentry/nextjs";
import { AlertCircle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function HousesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tErrors = useTranslations("errors");

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <Card
        role="alert"
        className="w-full max-w-md rounded-3xl border-border shadow-xs text-center p-6 sm:p-8"
      >
        <CardHeader className="p-0 flex flex-col items-center">
          <div className="size-14 rounded-2xl bg-destructive-soft text-destructive border border-destructive/20 flex items-center justify-center mb-4">
            <AlertCircle className="size-7" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl font-black text-heading mb-1.5">
            {tErrors("generic")}
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-muted-foreground">
            {tErrors("serviceUnavailable")}
          </CardDescription>
        </CardHeader>
        {error.digest && (
          <CardContent className="p-0 mt-4">
            <div className="px-3 py-1.5 rounded-lg bg-muted border border-border text-[11px] font-mono text-muted-foreground">
              {tErrors("referenceCode")}: {error.digest}
            </div>
          </CardContent>
        )}
        <CardFooter className="p-0 mt-6 flex flex-col gap-2.5">
          <Button
            type="button"
            variant="primary"
            size="pill"
            onClick={() => reset()}
            className="w-full min-h-11 gap-2 press"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>{tErrors("retry")}</span>
          </Button>
          <Button variant="outline" size="pill" asChild className="w-full min-h-11 gap-2">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" />
              <span>{tErrors("backHome")}</span>
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
