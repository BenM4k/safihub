import { useTranslations } from "next-intl";

const SOCIAL_LINKS = {
  facebook:
    process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK || "https://facebook.com/safihub.cd",
  instagram:
    process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM ||
    "https://instagram.com/safihub.cd",
  x: process.env.NEXT_PUBLIC_SOCIAL_X || "https://x.com/safihub_cd",
  linkedin:
    process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN ||
    "https://linkedin.com/company/safihub",
};

export function FooterSocial() {
  const t = useTranslations("footer");

  return (
    <div className="bg-surface/10 dark:bg-surface rounded-2xl p-4 w-fit border border-border/30 dark:border-border">
      <p className="text-xs text-muted-foreground dark:text-muted-foreground font-semibold mb-2">
        {t("followUs")}
      </p>
      <div className="flex items-center gap-1.5 text-background/80 dark:text-foreground">
        <a
          href={SOCIAL_LINKS.facebook}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl hover:text-primary-foreground hover:bg-primary/20 transition-colors press"
          aria-label="Facebook SafiHub"
        >
          <svg className="size-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        </a>
        <a
          href={SOCIAL_LINKS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl hover:text-primary-foreground hover:bg-primary/20 transition-colors press"
          aria-label="Instagram SafiHub"
        >
          <svg
            className="size-4 fill-none stroke-current stroke-2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </a>
        <a
          href={SOCIAL_LINKS.x}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl hover:text-primary-foreground hover:bg-primary/20 transition-colors press"
          aria-label="X (Twitter) SafiHub"
        >
          <svg className="size-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <a
          href={SOCIAL_LINKS.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl hover:text-primary-foreground hover:bg-primary/20 transition-colors press"
          aria-label="LinkedIn SafiHub"
        >
          <svg className="size-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
          </svg>
        </a>
      </div>
    </div>
  );
}
