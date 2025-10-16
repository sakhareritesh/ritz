
import { WelyftLogoIcon } from "@/components/welyft-logo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignInForm } from "@/components/auth/sign-in-form";
import { SignUpForm } from "@/components/auth/sign-up-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Suspense } from "react";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";


export default function LoginPage() {
  const pchLogo = PlaceHolderImages.find(img => img.id === 'pch-logo');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <Suspense fallback={<div className="h-[550px] w-full" />}>
          <Card className="border-none shadow-none">
            <CardHeader className="items-center text-center">
              <WelyftLogoIcon className="h-10 w-auto mb-4" />
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="sign-in" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="sign-in">Sign In</TabsTrigger>
                  <TabsTrigger value="sign-up">Sign Up</TabsTrigger>
                </TabsList>
                <TabsContent value="sign-in">
                  <Card className="border-none shadow-none">
                    <CardHeader className="text-left">
                      <CardTitle className="font-headline text-2xl font-bold">Welcome back</CardTitle>
                      <CardDescription>
                        Enter your credentials to access your dashboard.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SignInForm />
                    </CardContent>
                  </Card>
                </TabsContent>
                <TabsContent value="sign-up">
                  <Card className="border-none shadow-none">
                    <CardHeader className="text-left">
                      <CardTitle className="font-headline text-2xl font-bold">Create an Account</CardTitle>
                      <CardDescription>
                        Join and start tracking your fleet&apos;s emissions today.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SignUpForm />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </Suspense>
         <p className="text-center text-sm text-muted-foreground mt-8">
            Your journey to sustainability starts here.
        </p>

        {pchLogo && (
          <div className="mt-8 flex flex-col items-center gap-2">
             <p className="text-center text-xs text-muted-foreground">In partnership with</p>
             <Image
                src={pchLogo.imageUrl}
                alt={pchLogo.description}
                width={100}
                height={50}
                className="object-contain"
                data-ai-hint={pchLogo.imageHint}
              />
          </div>
        )}
      </div>
    </main>
  );
}
