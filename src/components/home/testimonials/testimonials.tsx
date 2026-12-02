"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { SAMPLE_TESTIMONIALS } from "@/lib/sample-data";

const EXTRA_KEYS = ["t4", "t5"] as const;

export function Testimonials() {
  const t = useTranslations("testimonials");
  const [activeIndex, setActiveIndex] = useState(0);

  const localizedTestimonials = [
    ...SAMPLE_TESTIMONIALS.map((item, idx) => {
      const k = `t${idx + 1}` as "t1" | "t2" | "t3";
      return {
        id: item.id,
        author: item.author,
        role: t(`items.${k}.role`),
        neighborhood: item.neighborhood,
        comment: t(`items.${k}.comment`),
        rating: item.rating,
      };
    }),
    ...EXTRA_KEYS.map((k, idx) => ({
      id: `extra-${k}`,
      author: idx === 0 ? "Grace Mwamini" : "David Baraka",
      role: t(`items.${k}.role`),
      neighborhood: idx === 0 ? "La Botte" : "Kadutu",
      comment: t(`items.${k}.comment`),
      rating: 5,
    })),
  ];

  const current = localizedTestimonials[activeIndex];
  const prevIndex =
    (activeIndex - 1 + localizedTestimonials.length) %
    localizedTestimonials.length;
  const nextIndex = (activeIndex + 1) % localizedTestimonials.length;

  return (
    <section className="min-h-screen flex flex-col justify-center py-16 md:py-24 border-t border-border bg-background overflow-hidden">
      <div className="container-page flex flex-col items-center">
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-heading tracking-tight">
            {t("sectionTitle")}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto">
            {t("sectionSubtitle")}
          </p>
        </div>

        <div className="relative w-full max-w-7xl flex items-center justify-center gap-5 sm:gap-6">
          <button
            type="button"
            onClick={() => setActiveIndex(prevIndex)}
            aria-label={t("showTestimonialAria", { index: prevIndex + 1 })}
            className="hidden lg:block text-left w-[16%] opacity-40 hover:opacity-70 transition-opacity cursor-pointer p-6 sm:p-7 rounded-2xl bg-card border border-border shadow-xs scale-95 shrink-0 press"
          >
            <div className="flex gap-1 mb-3">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="size-3 fill-warning text-warning"
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-3">
              « {localizedTestimonials[prevIndex].comment} »
            </p>
          </button>

          <div className="w-full lg:w-[68%] bg-card rounded-2xl sm:rounded-3xl border border-border p-8 sm:p-12 shadow-sm flex flex-col justify-between min-h-67.5 sm:min-h-80">
            <div>
              <div className="flex gap-1 mb-5">
                {[...Array(current.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="size-4 sm:size-5 fill-warning text-warning"
                    aria-hidden="true"
                  />
                ))}
              </div>

              <p className="text-base sm:text-xl font-bold text-heading leading-relaxed mb-8">
                “{current.comment}”
              </p>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full bg-primary/10 text-primary border border-primary/25 flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                  {current.author
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-heading leading-tight">
                    {current.author}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {current.role} • {t("verifiedClient")}
                  </p>
                </div>
              </div>

              <span className="text-xs font-bold text-primary bg-primary-soft px-3 py-1 rounded-full border border-primary/20">
                {current.neighborhood}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveIndex(nextIndex)}
            aria-label={t("showTestimonialAria", { index: nextIndex + 1 })}
            className="hidden lg:block text-left w-[18%] opacity-40 hover:opacity-70 transition-opacity cursor-pointer p-6 rounded-2xl bg-card border border-border shadow-xs scale-90 shrink-0 press"
          >
            <div className="flex gap-1 mb-3">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="size-3 fill-warning text-warning"
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-3">
              « {localizedTestimonials[nextIndex].comment} »
            </p>
          </button>
        </div>

        <div className="flex items-center gap-1 mt-8">
          {localizedTestimonials.map((item, i) => {
            const isActive = i === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={t("showTestimonialAria", { index: i + 1 })}
                aria-pressed={isActive}
                className="min-h-11 min-w-11 inline-flex items-center justify-center cursor-pointer press"
              >
                <span
                  className={`h-2.5 rounded-full transition-all block ${
                    isActive
                      ? "bg-primary w-6"
                      : "w-2.5 bg-muted border border-border hover:bg-muted-foreground/40"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
