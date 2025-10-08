import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export function Hero() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-background');

  return (
    <div className="relative w-full h-48 md:h-64 rounded-lg overflow-hidden shadow-lg">
      {heroImage && (
        <Image
          src={heroImage.imageUrl}
          alt={heroImage.description}
          fill
          className="object-cover"
          data-ai-hint={heroImage.imageHint}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/0" />
      <div className="absolute bottom-0 left-0 p-6 md:p-8">
        <h2 className="font-headline text-3xl md:text-4xl font-bold text-white shadow-md">
          Your Path to Greener Deliveries
        </h2>
        <p className="mt-2 max-w-lg text-primary-foreground/90">
          Track trips, analyze emissions, and get AI-powered insights to drive your business towards a sustainable future.
        </p>
      </div>
    </div>
  );
}
