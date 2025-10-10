
"use client";

import { useState, useMemo } from "react";
import { collection, query, where, orderBy } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { TripWithEmissions, AISuggestions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { DieselTripForm } from "@/components/dashboard/diesel-trip-form";
import { TripAnalysisCard } from "@/components/dashboard/trip-analysis-card";
import { AiSuggestions } from "@/components/dashboard/ai-suggestions";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { Separator } from "@/components/ui/separator";
import { AuthGuard } from "@/components/auth-guard";

function DieselTrackerPage() {
  const firestore = useFirestore();
  const { user, profile, isProfileLoading } = useUser();
  
  const tripsQuery = useMemoFirebase(
    () => {
      // Wait until the profile is loaded, exists, and has a clientId before creating a query.
      if (isProfileLoading || !profile) {
        return null;
      }

      const tripsCollection = collection(firestore, 'trips');

      // Admins see all trips, ordered by date
      if (profile.role === 'admin') {
        return query(tripsCollection, orderBy("tripDate", "desc"));
      }

      // For regular users, ensure clientId is present before querying
      if (profile.clientId) {
        return query(tripsCollection, where("clientId", "==", profile.clientId), orderBy("tripDate", "desc"));
      }

      // If a regular user's profile is loaded but clientId is missing, don't query yet.
      return null;
    },
    [firestore, profile, isProfileLoading] // Dependencies include profile and its loading state
  );

  const { data: trips, isLoading: areTripsLoading } = useCollection<TripWithEmissions>(tripsQuery);
  const dieselTrips = useMemo(() => trips?.filter(t => t.vehicleType === 'Diesel') || [], [trips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (suggestions: AISuggestions) => {
    setLatestSuggestions(suggestions.suggestions);
  };

  const latestTrip = dieselTrips.length > 0 ? dieselTrips[0] : null;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Hero
          title="Diesel Fleet Analysis"
          description="Log your diesel vehicle trips to analyze their carbon footprint and discover potential savings from switching to EVs."
          imageId="diesel-scooter-hero"
        />
        <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-2 flex flex-col gap-8">
            <DieselTripForm
              onTripAdded={handleTripAdded}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          </div>
          <div className="flex flex-col gap-8 lg:col-span-3">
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


export default function DieselPage() {
    return (
        <AuthGuard>
            <DieselTrackerPage />
        </AuthGuard>
    )
}
