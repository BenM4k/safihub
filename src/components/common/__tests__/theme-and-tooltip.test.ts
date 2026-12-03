import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Tooltip Responsive & Overflow Safeguards", () => {
  const tooltipPath = path.resolve(process.cwd(), "src/components/ui/tooltip.tsx");

  it("ensures TooltipContent enforces mobile screen constraints and collision padding", () => {
    const content = fs.readFileSync(tooltipPath, "utf-8");
    
    // Checks that collisionPadding is configured
    expect(content).toContain("collisionPadding = 12");
    
    // Checks that max-width is constrained to viewport on mobile to prevent overflow
    expect(content).toContain("max-w-[calc(100vw-2rem)]");
    
    // Checks that break-words is present so long text doesn't overflow
    expect(content).toContain("break-words");
    
    // Checks that sideOffset is set
    expect(content).toContain("sideOffset = 4");
  });
});

describe("ClientShellAddons Preferences Widget Mobile Positioning & Enter Animation", () => {
  const widgetPath = path.resolve(process.cwd(), "src/components/common/preferences-widget/index.tsx");
  const panelPath = path.resolve(process.cwd(), "src/components/common/preferences-widget/widget-panel.tsx");
  const popoverPath = path.resolve(process.cwd(), "src/components/ui/popover.tsx");

  it("verifies mobile downward positioning and smooth enter animation without exit delay", () => {
    const content = fs.readFileSync(widgetPath, "utf-8");
    const panelContent = fs.readFileSync(panelPath, "utf-8");
    const popoverContent = fs.readFileSync(popoverPath, "utf-8");
    // Uses @ui-sdk/react PopoverContent anchored upward from bottom-right
    expect(panelContent).toContain("<PopoverContent");
    expect(panelContent).toContain('side="top"');
    expect(panelContent).toContain('align="end"');
    // PopoverContent defines the enter transition
    expect(popoverContent).toContain("data-starting-style:scale-95 data-starting-style:opacity-0");
    // No legacy Radix exit animation delay
    expect(content).not.toContain("animate-out");
    expect(panelContent).not.toContain("animate-out");
    // Downward positioning on mobile (lifted above customer & portal bottom nav bars)
    expect(content).toContain('hasBottomNav ? "bottom-[4.25rem]" : "bottom-5"');
    expect(content).toContain('pathname.startsWith("/partner/")');
    expect(content).toContain('pathname.startsWith("/courier")');
    expect(content).toContain('pathname.startsWith("/admin")');
  });
});

describe("Theme Provider & Theme Switching Setup", () => {
  const layoutPath = path.resolve(process.cwd(), "src/app/layout.tsx");
  const rootProvidersPath = path.resolve(process.cwd(), "src/components/layout/root-providers.tsx");
  const themeProviderPath = path.resolve(process.cwd(), "src/components/theme-provider.tsx");
  const usePreferencesPath = path.resolve(process.cwd(), "src/components/common/preferences-widget/use-preferences.ts");

  it("verifies ThemeProvider exists and is wired in RootLayout with next-themes", () => {
    expect(fs.existsSync(themeProviderPath)).toBe(true);
    const themeProviderContent = fs.readFileSync(themeProviderPath, "utf-8");
    expect(themeProviderContent).toContain("from \"next-themes\"");
    expect(themeProviderContent).toContain("NextThemesProvider");

    const layoutContent = fs.readFileSync(layoutPath, "utf-8");
    expect(layoutContent).toContain("<RootProviders");

    const providersContent = fs.readFileSync(rootProvidersPath, "utf-8");
    expect(providersContent).toContain("ThemeProvider");
    expect(providersContent).toContain("attribute=\"class\"");
    expect(providersContent).toContain("defaultTheme=\"system\"");
    expect(providersContent).toContain("enableSystem");
    expect(providersContent).toContain("storageKey=\"safihub_theme\"");
  });

  it("verifies usePreferences utilizes useTheme from next-themes for theme switching", () => {
    const preferencesContent = fs.readFileSync(usePreferencesPath, "utf-8");
    expect(preferencesContent).toContain("useTheme");
    expect(preferencesContent).toContain("from \"next-themes\"");
    expect(preferencesContent).toContain("setNextTheme(theme)");
  });
});

describe("Partner Apply Page Dark Mode Compatibility & Alignment", () => {
  const applyPagePath = path.resolve(process.cwd(), "src/app/partners/apply/page.tsx");
  const applyHeroPath = path.resolve(process.cwd(), "src/components/partner/partner-apply-hero.tsx");
  const formPath = path.resolve(process.cwd(), "src/components/partner/partner-application-form.tsx");
  const benefitsPath = path.resolve(process.cwd(), "src/components/partner/partner-benefits.tsx");
  const skeletonPath = path.resolve(process.cwd(), "src/components/partner/partner-apply-skeleton.tsx");

  it("verifies partner apply page includes dark mode backgrounds and sticky alignment", () => {
    const pageContent = fs.readFileSync(applyPagePath, "utf-8");
    const heroContent = fs.readFileSync(applyHeroPath, "utf-8");
    expect(pageContent).toContain("bg-background");
    expect(heroContent).toContain("text-muted-foreground");
    expect(pageContent).toContain("lg:sticky lg:top-28");
  });

  it("verifies partner application form has aligned inputs, dark mode classes, and select height parity", () => {
    const formContent = fs.readFileSync(formPath, "utf-8");
    const opsFieldsPath = path.join(
      process.cwd(),
      "src/components/partner/partner-application-operations-fields.tsx"
    );
    const opsFieldsContent = fs.readFileSync(opsFieldsPath, "utf-8");
    expect(formContent).toContain("bg-card");
    expect(formContent).toContain("text-muted-foreground");
    // Uses @ui-sdk/react SelectTrigger with 44px touch-target height parity
    expect(opsFieldsContent).toContain("SelectTrigger");
    expect(opsFieldsContent).toContain("min-h-11");
  });

  it("verifies partner benefits card is styled with matching dark mode card tokens", () => {
    const benefitsContent = fs.readFileSync(benefitsPath, "utf-8");
    expect(benefitsContent).toContain("bg-white dark:bg-card");
    expect(benefitsContent).toContain("border border-border");
    expect(benefitsContent).toContain("dark:text-muted-foreground");
  });

  it("verifies partner apply skeleton matches dark mode and 2-column input grid", () => {
    const skeletonContent = fs.readFileSync(skeletonPath, "utf-8");
    expect(skeletonContent).toContain("dark:bg-white/10");
    expect(skeletonContent).toContain("dark:bg-card");
    expect(skeletonContent).toContain("grid grid-cols-1 sm:grid-cols-2 gap-5");
  });
});

