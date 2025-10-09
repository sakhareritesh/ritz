import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type HeroProps = {
    title: string;
    description: string;
    imageId?: string;
}

export function Hero({ title, description, imageId = 'hero-background' }: HeroProps) {
  const heroImage = PlaceHolderImages.find(img => img.id === imageId);

  if (imageId !== 'hero-background' && heroImage) {
    // New two-column layout for specific images like the scooter
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 rounded-lg border bg-card text-card-foreground p-8 shadow-lg">
            <div className="flex flex-col gap-4">
                <h2 className="font-headline text-3xl md:text-4xl font-bold text-foreground">
                    {title}
                </h2>
                <p className="max-w-lg text-muted-foreground">
                    {description}
                </p>
                <div className="mt-4">
                    <Button>Get Started</Button>
                </div>
            </div>
            <div className="relative w-full h-64 md:h-80 rounded-lg overflow-hidden">
                <Image
                    src={heroImage.imageUrl}
                    alt={heroImage.description}
                    fill
                    className="object-contain"
                    data-ai-hint={heroImage.imageHint}
                />
            </div>
        </div>
    );
  }

  // Original full-width background image hero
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
          {title}
        </h2>
        <p className="mt-2 max-w-lg text-primary-foreground/90">
          {description}
        </p>
      </div>
    </div>
  );
}
