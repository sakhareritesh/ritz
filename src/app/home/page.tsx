
"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/dashboard/header";
import { AppFooter } from "@/components/footer";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ArrowRight, Leaf, Zap } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";

function HomePageContent() {
    const heroImage = PlaceHolderImages.find(img => img.id === 'hero-background');

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex-1">
                <section className="relative w-full h-[50vh] md:h-[60vh] flex items-center justify-center text-center text-white">
                    {heroImage && (
                         <Image
                            src={heroImage.imageUrl}
                            alt={heroImage.description}
                            fill
                            className="object-cover"
                            data-ai-hint={heroImage.imageHint}
                        />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-black/10" />
                    <div className="relative z-10 p-4 flex flex-col items-center">
                        <h1 className="font-headline text-4xl md:text-6xl font-bold tracking-tighter">
                            Drive the Change.
                        </h1>
                        <p className="mt-4 max-w-2xl text-lg md:text-xl text-primary-foreground/90">
                           Welcome to welyft. Your journey to a greener, more efficient fleet starts now. Let's make every delivery count.
                        </p>
                        <Button asChild size="lg" className="mt-8 bg-primary hover:bg-primary/90 text-primary-foreground">
                            <Link href="/">
                                Get Started <ArrowRight className="ml-2" />
                            </Link>
                        </Button>
                    </div>
                </section>

                <section className="py-16 md:py-24 bg-background">
                    <div className="container mx-auto px-4">
                        <div className="grid md:grid-cols-3 gap-12 text-center">
                            <div className="flex flex-col items-center">
                                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                                    <Leaf className="h-8 w-8" />
                                </div>
                                <h3 className="font-headline text-xl font-semibold">Track Emissions</h3>
                                <p className="text-muted-foreground mt-2">
                                    Log every trip to see your fleet's real-time carbon footprint.
                                </p>
                            </div>
                            <div className="flex flex-col items-center">
                                 <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                                    <Zap className="h-8 w-8" />
                                </div>
                                <h3 className="font-headline text-xl font-semibold">Analyze Savings</h3>
                                <p className="text-muted-foreground mt-2">
                                    Compare EV vs. Diesel to quantify your CO₂ and cost reductions.
                                </p>
                            </div>
                            <div className="flex flex-col items-center">
                                 <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                                    <ArrowRight className="h-8 w-8" />
                                </div>
                                <h3 className="font-headline text-xl font-semibold">Optimize Routes</h3>
                                <p className="text-muted-foreground mt-2">
                                    Get AI-powered insights to improve efficiency and go greener.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

            </main>
            <AppFooter trips={[]} />
        </div>
    );
}


export default function HomePage() {
    return (
        <AuthGuard>
            <HomePageContent />
        </AuthGuard>
    );
}
