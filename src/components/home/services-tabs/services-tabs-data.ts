export interface ServiceTabMeta {
  id: "daily" | "suits" | "bedding" | "shoes";
  imageUrl: string;
  bgTint: string;
}

export const SERVICE_TABS: ServiceTabMeta[] = [
  {
    id: "daily",
    imageUrl:
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80",
    bgTint: "bg-primary/10 dark:bg-primary/20",
  },
  {
    id: "suits",
    imageUrl:
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80",
    bgTint: "bg-accent dark:bg-accent",
  },
  {
    id: "bedding",
    imageUrl:
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80",
    bgTint: "bg-success-soft dark:bg-success-soft",
  },
  {
    id: "shoes",
    imageUrl:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80",
    bgTint: "bg-warning-soft dark:bg-warning-soft",
  },
];
