import type { GarmentIconKind } from "./resolve-garment-kind";

export interface GarmentSvgProps {
  kind: GarmentIconKind;
  className?: string;
}

export function SecondaryGarmentSvg({ kind, className }: GarmentSvgProps) {
  switch (kind) {
    case "duvet":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect
            x="3.5"
            y="4"
            width="17"
            height="16"
            rx="3"
            fill="currentColor"
            fillOpacity={0.14}
          />
          <path d="M3.5 9.5h17" />
          <path d="M3.5 14.5h17" />
          <path d="M9.2 4v16" />
          <path d="M14.8 4v16" />
        </svg>
      );

    case "bedding":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M3 12h18v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5Z"
            fill="currentColor"
            fillOpacity={0.14}
          />
          <path d="M4 12V7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5V12" />
          <path d="M7 12V9.5A1.5 1.5 0 0 1 8.5 8h2A1.5 1.5 0 0 1 12 9.5V12" />
          <path d="M12 12V9.5A1.5 1.5 0 0 1 13.5 8h2A1.5 1.5 0 0 1 17 9.5V12" />
          <path d="M4 18v2" />
          <path d="M20 18v2" />
        </svg>
      );

    case "shoes":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M3 16.5V10a1 1 0 0 1 1.6-.8c1.1.9 2.4 1.3 3.7 1.3 1.4 0 2.5-.7 3.2-2.2a1 1 0 0 1 1.7-.2l2.8 3.4c1.2 1 2.7 1.5 4.2 1.8A1.5 1.5 0 0 1 21.5 15v1.5a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 16.5Z"
            fill="currentColor"
            fillOpacity={0.14}
          />
          <path d="M3 15.5h18.5" />
          <path d="M12.5 10.5 14 9.5" />
          <path d="M14.5 12.2 16 11.2" />
        </svg>
      );

    case "other":
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 7a2 2 0 1 0-2-2" />
          <path d="M12 7v2" />
          <path
            d="M12 9 3.6 15.3A1.5 1.5 0 0 0 4.5 18h15a1.5 1.5 0 0 0 .9-2.7L12 9Z"
            fill="currentColor"
            fillOpacity={0.14}
          />
        </svg>
      );
  }
}
