
"use client";

import { useState, useMemo, useEffect } from "react";
import { collection, query, where, orderBy } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { TripWithEmissions, AISuggestions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { TripForm } from "@/components/dashboard/trip-form";
import { TripAnalysisCard } from "@/components/dashboard/trip-analysis-card";
import { AiSuggestions } from "@/components/dashboard/ai-suggestions";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { Separator } from "@/components/ui/separator";
import { AuthGuard } from "@/components/auth-guard";

function EVTrackerPage() {
  const firestore = useFirestore();
  const { user, profile, isProfileLoading } = useUser();

  const tripsQuery = useMemoFirebase(
    () => {
      // Wait until the profile is loaded and exists before creating a query.
      if (isProfileLoading || !profile) return null;

      if (profile.role === 'admin') {
        // Admins see all trips
        return query(
          collection(firestore, 'trips'),
          orderBy("tripDate", "desc")
        );
      }
      // Regular users only see trips for their client
      return query(
        collection(firestore, 'trips'),
        where("clientId", "==", profile.clientId),
        orderBy("tripDate", "desc")
      );
    },
    [firestore, profile, isProfileLoading] // Add isProfileLoading to dependencies
  );

  const { data: trips, isLoading: areTripsLoading } = useCollection<TripWithEmissions>(tripsQuery);
  const evTrips = useMemo(() => trips?.filter(t => t.vehicleType === 'EV') || [], [trips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (suggestions: AISuggestions) => {
    setLatestSuggestions(suggestions.suggestions);
  };

  const latestTrip = evTrips.length > 0 ? evTrips[0] : null;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Hero
          title="Your Path to Greener Deliveries"
          description="Track your electric scooter trips, analyze emissions, and get AI-powered insights to drive your business towards a sustainable future."
          imageId="ev-scooter-hero"
        />
        <div className="grid gap-8 md:grid-cols-3 lg:grid-cols-5">
          <div className="md:col-span-1 lg:col-span-2 flex flex-col gap-8">
            <TripForm
              onTripAdded={handleTripAdded}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          </div>
          <div className="flex flex-col gap-8 md:col-span-2 lg:col-span-3">
            <TripAnalysisCard trip={latestTrip} isLoading={isSubmitting || areTripsLoading} />
            <AiSuggestions suggestions={latestSuggestions} isLoading={isSubmitting} />
          </div>
        </div>
        <Separator />
        <SavingsOverview trips={trips || []} />
      </main>
      <AppFooter trips={trips || []} />
    </div>
  );
}

export default function Home() {
  return (
    <AuthGuard>
      <EVTrackerPage />
    </AuthGuard>
  );
}
