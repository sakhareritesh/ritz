import { cn } from "@/lib/utils";
import Image from "next/image";

export const WelyftLogoIcon = ({ className }: { className?: string }) => (
    <div className={cn("relative h-12 w-28", className)}>
        <Image
            src="/welyft-logo.png"
            alt="welyft logo"
            fill
            className="object-contain"
            priority
        />
    </div>
);

export const WelyftLogoText = ({ className }: { className?: string }) => (
    <span className={cn("text-2xl font-bold tracking-tighter", className)}>welyft</span>
)
