
"use client";

import { Truck, LogOut, FileUp, Leaf, Menu, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";
import { useAuth, useUser } from "@/firebase";
import { WelyftLogoIcon } from "@/components/welyft-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function Header() {
  const pathname = usePathname();
  const auth = useAuth();
  const { user, profile } = useUser();

  const getInitials = (email: string | null | undefined) => {
    if (!email) return "U";
    return email.substring(0, 2).toUpperCase();
  };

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
      {profile?.role === 'admin' && (
        <Button asChild variant={pathname === '/admin/clients' ? 'secondary' : 'ghost'} className="justify-start">
            <Link href="/admin/clients">
                <Shield className="mr-2 h-4 w-4"/>
                Admin
            </Link>
        </Button>
      )}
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
        
        {user && (
           <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-9 w-9 border-2 border-transparent group-hover:border-primary transition-colors">
                    <AvatarImage src={user.photoURL ?? ""} alt={user.email ?? ""} />
                    <AvatarFallback className="bg-secondary">{getInitials(user.email)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">My Account</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                 <DropdownMenuItem onClick={() => auth.signOut()}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
           </div>
        )}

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
