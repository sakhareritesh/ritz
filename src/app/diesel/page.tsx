
"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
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
    if (!fetchedTrips) return localTrips;

    const localTripMap = new Map(localTrips.map(trip => [trip.id, trip]));
    const combined = [...localTrips];

    fetchedTrips.forEach(fetchedTrip => {
      // Find if there's a corresponding optimistic trip
      const optimisticId = `temp-${fetchedTrip.createdAt?.toDate().getTime()}`;
      if (localTripMap.has(optimisticId)) {
        // If the real trip is loaded, we don't need the optimistic one anymore.
        // We'll filter it out later.
      } else if (!localTripMap.has(fetchedTrip.id)) {
        combined.push(fetchedTrip);
      }
    });

    const finalTrips = combined.filter(trip => {
      if (trip.id.startsWith('temp-')) {
        const correspondingRealTripExists = fetchedTrips.some(
          realTrip => `temp-${realTrip.createdAt?.toDate().getTime()}` === trip.id
        );
        return !correspondingRealTripExists;
      }
      return true;
    });

     return finalTrips.sort((a, b) => {
      const dateA = a.createdAt instanceof Timestamp ? a.createdAt.toDate() : a.createdAt;
      const dateB = b.createdAt instanceof Timestamp ? b.createdAt.toDate() : b.createdAt;
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dateB.getTime() - dateA.getTime();
    });
  }, [localTrips, fetchedTrips]);
  
  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);


  const handleTripAdded = useCallback((newTrip: TripWithEmissions, suggestions: AISuggestions) => {
    // This updates the "Latest Trip Analysis" card immediately.
    setLatestAnalyzedTrip(newTrip);

    // If it's the final trip from the DB, replace the temp one
    if (!newTrip.id.startsWith('temp-')) {
        setLocalTrips(prevTrips => {
             const createdAtDate = newTrip.createdAt instanceof Timestamp ? newTrip.createdAt.toDate() : newTrip.createdAt;
             return prevTrips.map(trip =>
                `temp-${createdAtDate?.getTime()}` === trip.id ? newTrip : trip
            );
        });
    } else {
        // Add the new optimistic trip to the local list for "Overall Performance"
        setLocalTrips(prevTrips => [newTrip, ...prevTrips]);
    }

    // Update AI suggestions if they are fresh
    if (suggestions.suggestions.length > 0) {
      setLatestSuggestions(suggestions.suggestions);
    }
  }, []);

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
