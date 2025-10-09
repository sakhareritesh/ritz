
"use client";

import { useState, useMemo } from "react";
import { collection, query, orderBy } from "firebase/firestore";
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
  const { user } = useUser();

  // Local state to hold trips, initialized with fetched data
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);
  
  const tripsQuery = useMemoFirebase(
    () =>
      user
        ? query(
            collection(firestore, `users/${user.uid}/trips`),
            orderBy("tripDate", "desc")
          )
        : null,
    [firestore, user]
  );

  const { data: fetchedTrips, isLoading: areTripsLoading } = useCollection<TripWithEmissions>(tripsQuery);

  // When fetchedTrips update, we update localTrips.
  // This is a one-way sync from Firestore to local state.
  useState(() => {
    if (fetchedTrips) {
      setLocalTrips(fetchedTrips);
    }
  }, [fetchedTrips]);


  const evTrips = useMemo(() => localTrips?.filter(t => t.vehicleType === 'EV') || [], [localTrips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (trip: TripWithEmissions, suggestions: AISuggestions) => {
    // Optimistically add the new trip to the local state
    setLocalTrips(prevTrips => [trip, ...prevTrips].sort((a, b) => new Date(b.tripDate).getTime() - new Date(a.tripDate).getTime()));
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
        />
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-8">
            <TripForm
              onTripAdded={handleTripAdded}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          </div>
          <div className="flex flex-col gap-8 lg:col-span-2">
            <TripAnalysisCard trip={latestTrip} isLoading={isSubmitting || areTripsLoading} />
            <AiSuggestions suggestions={latestSuggestions} isLoading={isSubmitting} />
          </div>
        </div>
        <Separator />
        <SavingsOverview trips={localTrips || []} />
      </main>
      <AppFooter trips={localTrips || []} />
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
