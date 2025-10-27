
"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/dashboard/header";
import { AppFooter } from "@/components/footer";
import { ArrowRight, Leaf, Zap, Trees, CheckCircle } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PlaceHolderImages } from "@/lib/placeholder-images";

function HomePageContent() {
    const sustainableCityImage = PlaceHolderImages.find(img => img.id === 'sustainable-city');

    return (
        <div className="flex min-h-screen w-full flex-col bg-gradient-to-b from-green-50/50 to-background">
            <Header />
            <main className="flex-1">
                {/* Hero Section */}
                <section className="flex flex-col items-center justify-center text-center py-24 md:py-32">
                    <div className="container px-4">
                        <h1 className="font-headline text-4xl md:text-6xl font-bold tracking-tighter text-gray-800">
                            Innovating Today for a Greener Tomorrow
                        </h1>
                        <p className="mt-6 max-w-2xl mx-auto text-lg md:text-xl text-gray-600">
                           Your journey to a greener, more efficient fleet starts now. Let's make every delivery count.
                        </p>
                        <Button asChild size="lg" className="mt-8 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg transition-transform hover:scale-105">
                            <Link href="/">
                                Get Started <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                        </Button>
                    </div>
                </section>

                {/* Mission Section */}
                <section className="py-16 md:py-24 bg-background">
                    <div className="container mx-auto px-4">
                        <div className="text-center max-w-3xl mx-auto">
                             <h2 className="text-sm font-bold uppercase tracking-widest text-primary">Our Mission</h2>
                            <p className="mt-4 font-headline text-3xl font-semibold text-gray-800">
                                We believe technology can and should coexist with responsibility.
                            </p>
                            <p className="mt-4 text-lg text-gray-600">
                                Our mission is to empower organizations with smart, green technologies that minimize environmental impact and accelerate the journey toward a cleaner planet.
                            </p>
                        </div>
                    </div>
                </section>
                
                {/* Image Section */}
                {sustainableCityImage && (
                    <section className="py-16 md:py-24 bg-white">
                        <div className="container mx-auto px-4">
                            <div className="grid md:grid-cols-2 gap-12 items-center">
                                <div className="relative w-full h-80 md:h-96 rounded-lg overflow-hidden shadow-2xl">
                                    <Image
                                        src={sustainableCityImage.imageUrl}
                                        alt={sustainableCityImage.description}
                                        fill
                                        className="object-cover"
                                        data-ai-hint={sustainableCityImage.imageHint}
                                    />
                                </div>
                                <div>
                                    <h3 className="font-headline text-3xl font-semibold text-gray-800">Drive the Change with Actionable Insights</h3>
                                    <p className="mt-4 text-lg text-gray-600">Our platform does more than just track data—it transforms it into a clear path for sustainability.</p>
                                    <ul className="mt-6 space-y-4">
                                        <li className="flex items-start">
                                            <CheckCircle className="h-6 w-6 text-primary mr-3 mt-1 flex-shrink-0" />
                                            <span><span className="font-semibold">Analyze</span> your fleet's carbon footprint with precision.</span>
                                        </li>
                                         <li className="flex items-start">
                                            <CheckCircle className="h-6 w-6 text-primary mr-3 mt-1 flex-shrink-0" />
                                            <span><span className="font-semibold">Optimize</span> routes and reduce emissions with AI-powered suggestions.</span>
                                        </li>
                                         <li className="flex items-start">
                                            <CheckCircle className="h-6 w-6 text-primary mr-3 mt-1 flex-shrink-0" />
                                            <span><span className="font-semibold">Visualize</span> your positive impact on the environment over time.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </section>
                )}


                {/* Impact Counters Section */}
                <section className="pb-16 pt-16 md:pt-24 md:pb-24 bg-background">
                    <div className="container mx-auto px-4">
                        <div className="grid md:grid-cols-3 gap-8 text-center">
                            <div className="flex flex-col items-center p-6 rounded-lg transition-all hover:bg-green-50/50 hover:shadow-xl">
                                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                                    <Leaf className="h-8 w-8" />
                                </div>
                                <h3 className="text-4xl font-bold font-headline text-primary">1,200+</h3>
                                <p className="text-muted-foreground mt-2 font-medium">Tonnes of CO₂ Reduced</p>
                            </div>
                            <div className="flex flex-col items-center p-6 rounded-lg transition-all hover:bg-green-50/50 hover:shadow-xl">
                                 <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                                    <Zap className="h-8 w-8" />
                                </div>
                                <h3 className="text-4xl font-bold font-headline text-primary">50,000+</h3>
                                <p className="text-muted-foreground mt-2 font-medium">Green Miles Driven</p>
                            </div>
                            <div className="flex flex-col items-center p-6 rounded-lg transition-all hover:bg-green-50/50 hover:shadow-xl">
                                 <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                                    <Trees className="h-8 w-8" />
                                </div>
                                <h3 className="text-4xl font-bold font-headline text-primary">2,500+</h3>
                                <p className="text-muted-foreground mt-2 font-medium">Equivalent Trees Saved</p>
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
