"use client";

import { useState } from "react";
import type { TripWithEmissions, AISuggestions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { TripForm } from "@/components/dashboard/trip-form";
import { TripAnalysisCard } from "@/components/dashboard/trip-analysis-card";
import { AiSuggestions } from "@/components/dashboard/ai-suggestions";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { Separator } from "@/components/ui/separator";

export default function Home() {
  const [trips, setTrips] = useState<TripWithEmissions[]>([]);
  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (trip: TripWithEmissions, suggestions: AISuggestions) => {
    setTrips(prevTrips => [...prevTrips, trip]);
    setLatestSuggestions(suggestions.suggestions);
  };

  const latestTrip = trips.length > 0 ? trips[trips.length - 1] : null;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Hero 
          title="Your Path to Greener Deliveries"
          description="Track your electric scooter trips, analyze emissions, and get AI-powered insights to drive your business towards a sustainable future."
        />
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <TripForm 
              onTripAdded={handleTripAdded}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          </div>
          <div className="flex flex-col gap-8 lg:col-span-2">
            <TripAnalysisCard trip={latestTrip} isLoading={isSubmitting} />
            <AiSuggestions suggestions={latestSuggestions} isLoading={isSubmitting} />
          </div>
        </div>
        <Separator />
        <SavingsOverview trips={trips} />
      </main>
      <AppFooter trips={trips} />
    </div>
  );
}
