
"use client";

import { Leaf, Truck, LogOut, FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";
import { useAuth, useUser } from "@/firebase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function Header() {
  const pathname = usePathname();
  const auth = useAuth();
  const { user } = useUser();

  const getInitials = (email: string | null | undefined) => {
    if (!email) return "U";
    return email.substring(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6 justify-between">
      <div className="flex items-center gap-2">
        <Leaf className="h-6 w-6 text-primary" />
        <h1 className="font-headline text-xl font-semibold tracking-tight">
          EcoTrack Analyzer
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <nav className="flex items-center gap-2">
          <Button asChild variant={pathname === '/' ? 'secondary' : 'ghost'} size="sm">
              <Link href="/">
                  <Leaf className="mr-2 h-4 w-4"/>
                  EV Scooter
              </Link>
          </Button>
          <Button asChild variant={pathname === '/diesel' ? 'secondary' : 'ghost'} size="sm">
              <Link href="/diesel">
                  <Truck className="mr-2 h-4 w-4"/>
                  Diesel
              </Link>
          </Button>
           <Button asChild variant={pathname === '/analyzer' ? 'secondary' : 'ghost'} size="sm">
              <Link href="/analyzer">
                  <FileUp className="mr-2 h-4 w-4"/>
                  Analyzer
              </Link>
          </Button>
        </nav>
        {user && (
           <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => auth.signOut()}>
                <LogOut className="mr-2 h-4 w-4" />
                Log Out
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.photoURL ?? ""} alt={user.email ?? ""} />
                    <AvatarFallback>{getInitials(user.email)}</AvatarFallback>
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
      </div>
    </header>
  );
}
