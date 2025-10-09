
import { cn } from "@/lib/utils";
import Image from "next/image";

export const WelyftLogoIcon = ({ className }: { className?: string }) => (
    <div className={cn("relative h-8 w-8", className)}>
        <Image
            src="/welyft-logo.png"
            alt="welyft logo"
            fill
            className="object-contain"
        />
    </div>
);

export const WelyftLogoText = ({ className }: { className?: string }) => (
    <span className={cn("text-2xl font-bold tracking-tighter", className)}>welyft</span>
)
