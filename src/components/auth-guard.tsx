
"use client";

import { useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

type AuthGuardProps = {
  children: React.ReactNode;
  adminOnly?: boolean;
};

export function AuthGuard({ children, adminOnly = false }: AuthGuardProps) {
  const { user, isUserLoading, profile, isProfileLoading } = useUser();
  const router = useRouter();

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (isLoading) return; // Wait until user and profile are loaded

    if (!user) {
      router.push("/login");
      return;
    }

    if (adminOnly && profile?.role !== 'admin') {
      router.push("/"); // Redirect non-admins from admin pages
      return;
    }

  }, [user, profile, isLoading, adminOnly, router]);

  if (isLoading || !user || (adminOnly && profile?.role !== 'admin')) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
