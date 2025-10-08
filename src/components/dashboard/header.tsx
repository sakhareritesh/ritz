import { Leaf, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";


export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6 justify-between">
      <div className="flex items-center gap-2">
        <Leaf className="h-6 w-6 text-primary" />
        <h1 className="font-headline text-xl font-semibold tracking-tight">
          EcoTrack Analyzer
        </h1>
      </div>
      <nav className="flex items-center gap-2">
         <Button asChild variant={pathname === '/' ? 'secondary' : 'ghost'} size="sm">
            <Link href="/">
                <Leaf className="mr-2 h-4 w-4"/>
                EV Scooter Dashboard
            </Link>
        </Button>
        <Button asChild variant={pathname === '/diesel' ? 'secondary' : 'ghost'} size="sm">
            <Link href="/diesel">
                <Truck className="mr-2 h-4 w-4"/>
                Diesel Dashboard
            </Link>
        </Button>
      </nav>
    </header>
  );
}
