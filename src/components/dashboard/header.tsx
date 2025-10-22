
"use client";

import { Truck, Leaf, Menu, FileUp, LogOut, Home } from "lucide-react";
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
import { useAuth, useUser } from "@/firebase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { signOut } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";


export function Header() {
  const pathname = usePathname();
  const auth = useAuth();
  const { toast } = useToast();
  const { user, profile } = useUser();

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      toast({
        title: "Signed Out",
        description: "You have been successfully signed out.",
      });
      // No need to redirect, AuthGuard will handle it.
    } catch (error) {
      console.error("Sign out error", error);
      toast({
        variant: "destructive",
        title: "Sign Out Failed",
        description: "An unexpected error occurred. Please try again.",
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const navLinks = (
    <>
      <Button asChild variant={pathname === '/home' ? 'secondary' : 'ghost'} className="justify-start">
          <Link href="/home">
              <Home className="mr-2 h-4 w-4"/>
              Home
          </Link>
      </Button>
      <Button asChild variant={pathname === '/' ? 'secondary' : 'ghost'} className="justify-start">
          <Link href="/">
              <Leaf className="mr-2 h-4 w-4"/>
              EV Fleet
          </Link>
      </Button>
      <Button asChild variant={pathname === '/diesel' ? 'secondary' : 'ghost'} className="justify-start">
          <Link href="/diesel">
              <Truck className="mr-2 h-4 w-4"/>
              Diesel Fleet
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
      <Link href="/home" className="flex items-center gap-2">
        <WelyftLogoIcon className="h-16 w-32 md:h-24 md:w-24" />
      </Link>
      
      <div className="flex items-center gap-4">
        <nav className="hidden md:flex items-center gap-2">
          {navLinks}
        </nav>
        
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    src={user.photoURL ?? ''}
                    alt={profile?.displayName ?? 'User'}
                  />
                  <AvatarFallback>
                    {profile ? getInitials(profile.displayName) : 'U'}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{profile?.displayName}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
                <Link href="/home" className="flex items-center gap-2 mb-8">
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
