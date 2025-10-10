
"use client";

import { useState, useMemo } from "react";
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
import { useUser } from "@/firebase";
import { useCollection, useMemoFirebase } from "@/firebase/firestore/use-collection";
import { collection, query, orderBy, Timestamp } from "firebase/firestore";
import { useFirestore } from "@/firebase";

function DieselTrackerPage() {
  const { user, profile } = useUser();
  const firestore = useFirestore();

  // State for trips coming from the database
  const tripsQuery = useMemoFirebase(() => {
    if (!user || !profile?.clientId) return null;
    return query(
      collection(firestore, 'clients', profile.clientId, 'users', user.uid, 'trips'),
      orderBy('createdAt', 'desc')
    );
  }, [firestore, user, profile]);
  const { data: fetchedTrips, isLoading: isLoadingTrips } = useCollection<TripWithEmissions>(tripsQuery);

  // State for trips optimistically added to the UI
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);

  // State for the single, most-recently-analyzed trip. Resets on refresh.
  const [latestAnalyzedTrip, setLatestAnalyzedTrip] = useState<TripWithEmissions | null>(null);

  // Combine fetched and local trips, ensuring no duplicates
  const allTrips = useMemo(() => {
    const combinedTrips = [...localTrips];
    const localTripIds = new Set(localTrips.map(t => t.id));

    if (fetchedTrips) {
        fetchedTrips.forEach(fetchedTrip => {
            // Find if a local optimistic trip corresponds to this fetched trip
            const matchingLocalIndex = combinedTrips.findIndex(localTrip =>
                localTrip.id.startsWith('temp-') &&
                localTrip.routeName === fetchedTrip.routeName &&
                localTrip.distanceDriven === fetchedTrip.distanceDriven &&
                (localTrip.createdAt as Date).getTime() === (fetchedTrip.createdAt as Timestamp)?.toDate().getTime()
            );

            if (matchingLocalIndex > -1) {
                // If it matches, replace the local one with the permanent one from DB
                combinedTrips[matchingLocalIndex] = fetchedTrip;
            } else if (!localTripIds.has(fetchedTrip.id)) {
                // Otherwise, if it's not a duplicate of any existing local trip, add it
                combinedTrips.push(fetchedTrip);
            }
        });
    }

    // Sort all trips by date
    return combinedTrips.sort((a, b) => {
        const dateA = a.createdAt instanceof Timestamp ? a.createdAt.toDate() : a.createdAt as Date;
        const dateB = b.createdAt instanceof Timestamp ? b.createdAt.toDate() : b.createdAt as Date;
        return dateB.getTime() - dateA.getTime();
    });
  }, [localTrips, fetchedTrips]);
  
  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (newTrip: TripWithEmissions, suggestions: AISuggestions) => {
    // This updates the "Latest Trip Analysis" card immediately.
    setLatestAnalyzedTrip(newTrip);

    // Add the new trip to the local list for "Overall Performance"
    setLocalTrips(prevTrips => [newTrip, ...prevTrips]);

    // Update AI suggestions
    if (suggestions.suggestions.length > 0) {
      setLatestSuggestions(suggestions.suggestions);
    }
  };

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
            <TripAnalysisCard trip={latestAnalyzedTrip} isLoading={isSubmitting} />
            <AiSuggestions suggestions={latestSuggestions} isLoading={isSubmitting} />
          </div>
        </div>
        <Separator />
        <SavingsOverview trips={allTrips} />
      </main>
      <AppFooter trips={allTrips} />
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
