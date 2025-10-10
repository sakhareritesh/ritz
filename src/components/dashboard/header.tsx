
"use client";

import { Truck, Leaf, Menu, FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";
import { WelyftLogoIcon } from "@/components/welyft-logo";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

export function Header() {
  const pathname = usePathname();

  const navLinks = (
    <>
      <Button asChild variant={pathname === '/' ? 'secondary' : 'ghost'} className="justify-start">
          <Link href="/">
              <Leaf className="mr-2 h-4 w-4"/>
              EV Scooter
          </Link>
      </Button>
      <Button asChild variant={pathname === '/diesel' ? 'secondary' : 'ghost'} className="justify-start">
          <Link href="/diesel">
              <Truck className="mr-2 h-4 w-4"/>
              Diesel
          </Link>
      </Button>
      <Button asChild variant={pathname === '/analyzer' ? 'secondary' : 'ghost'} className="justify-start">
        <Link href="/analyzer">
          <FileUp className="mr-2 h-4 w-4" />
          Analyzer
        </Link>
      </Button>
    </>
  );

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6 justify-between">
      <Link href="/" className="flex items-center gap-2">
        <WelyftLogoIcon className="h-16 w-32 md:h-24 md:w-24" />
      </Link>
      
      <div className="flex items-center gap-4">
        <nav className="hidden md:flex items-center gap-2">
          {navLinks}
        </nav>
        
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Open navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
                <Link href="/" className="flex items-center gap-2 mb-8">
                    <WelyftLogoIcon className="h-16 w-32" />
                </Link>
              <nav className="grid gap-4 text-lg font-medium">
                {navLinks}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
