
import { cn } from "@/lib/utils";

export const WelyftLogoIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 100 100"
    className={cn("h-8 w-8", className)}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect width="100" height="100" rx="20" fill="#FFC700" />
    <path
      d="M22 73.0886C22 73.0886 23.9452 56.4491 35.6164 52.3288C47.2877 48.2085 53.0548 57.1438 56.3288 62.7466C59.6027 68.3493 63.8356 75 78 75"
      stroke="black"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22 51.634C22 51.634 32.3288 47.7671 39.0137 40.274C45.6986 32.7808 42.4247 25 50.8219 25C59.2192 25 61.4521 34.6575 61.4521 37.1233C61.4521 39.589 57.2945 61.3699 78 75"
      stroke="black"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M71 68L78 75L71 82"
      stroke="black"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const WelyftLogoText = ({ className }: { className?: string }) => (
    <span className={cn("text-2xl font-bold tracking-tighter", className)}>welyft</span>
)
