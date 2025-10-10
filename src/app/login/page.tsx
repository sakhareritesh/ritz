
"use client";

import { useState, useEffect } from "react";
import { useAuth, useUser, initiateEmailSignUp, initiateEmailSignIn } from "@/firebase";
import { useRouter } from "next/navigation";
import type { AuthError } from "firebase/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import { WelyftLogoIcon } from "@/components/welyft-logo";


// The AuthForm component is now defined outside of LoginPage
// This prevents it from being re-created on every render of the parent
const AuthForm = ({
  type,
  isLoading,
  error,
  onSubmit,
}: {
  type: "signIn" | "signUp";
  isLoading: boolean;
  error: string | null;
  onSubmit: (email: string, pass: string) => void;
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleAction = () => {
    onSubmit(email, password);
  };

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle>
          {type === "signUp" ? "Create an account" : "Welcome back"}
        </CardTitle>
        <CardDescription>
          {type === "signUp"
            ? "Enter your email below to create your account"
            : "Enter your credentials to access your dashboard"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Authentication Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="space-y-2">
          <Label htmlFor={`${type}-email`}>Email</Label>
          <Input
            id={`${type}-email`}
            type="email"
            placeholder="m@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${type}-password`}>Password</Label>
          <Input
            id={`${type}-password`}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
        </div>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          onClick={handleAction}
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : type === "signUp" ? (
            <UserPlus className="mr-2 h-4 w-4" />
          ) : (
            <LogIn className="mr-2 h-4 w-4" />
          )}
          {isLoading
            ? "Processing..."
            : type === "signUp"
            ? "Sign Up"
            : "Sign In"}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"signIn" | "signUp">("signIn");

  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    // If the user is loaded and logged in, redirect to the homepage.
    if (!isUserLoading && user) {
      router.push("/");
    }
  }, [user, isUserLoading, router]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as "signIn" | "signUp");
    setError(null); // Clear errors when switching tabs
  };

  const handleAuthAction = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      if (activeTab === "signUp") {
        // Use non-blocking sign-up
        initiateEmailSignUp(auth, email, password);
      } else {
        // Use non-blocking sign-in
        initiateEmailSignIn(auth, email, password);
      }
      // The onAuthStateChanged listener in useUser and the useEffect above will handle the redirect.
      // We don't need to await here, which makes the UI feel more responsive.
    } catch (e) {
      // Catch potential synchronous errors from the firebase sdk, though most errors
      // will be asynchronous and handled by onAuthStateChanged.
      const authError = e as AuthError;
      switch (authError.code) {
        case "auth/email-already-in-use":
          setError("This email is already in use. Try signing in instead.");
          break;
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-credential":
          setError("Invalid email or password. Please try again.");
          break;
        case "auth/weak-password":
          setError("The password is too weak. Please use at least 6 characters.");
          break;
        default:
          setError("An unexpected error occurred. Please try again.");
          break;
      }
    } finally {
      // We can set loading to false sooner, but keeping it provides better feedback.
      // A more advanced implementation could listen for auth completion.
      setTimeout(() => setIsLoading(false), 1500); // Simulate processing time
    }
  };

  // While checking auth state or if user is logged in, show a loader.
  // The useEffect will handle the redirect.
  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }


  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="mb-8 flex items-center gap-3 text-2xl font-semibold text-foreground">
        {/* Your logo component will be rendered here */}
        <WelyftLogoIcon className="h-24 w-24" />
      </div>
      <Tabs defaultValue="signIn" className="w-full max-w-sm" onValueChange={handleTabChange} value={activeTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="signIn">Sign In</TabsTrigger>
          <TabsTrigger value="signUp">Sign Up</TabsTrigger>
        </TabsList>
        <TabsContent value="signIn">
            <AuthForm type="signIn" isLoading={isLoading} error={error} onSubmit={handleAuthAction} />
        </TabsContent>
        <TabsContent value="signUp">
            <AuthForm type="signUp" isLoading={isLoading} error={error} onSubmit={handleAuthAction} />
        </TabsContent>
      </Tabs>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Your journey to sustainability starts here.
      </p>
    </div>
  );
}
