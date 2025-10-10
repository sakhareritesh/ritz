
"use client";

import { useState, useMemo, useEffect } from "react";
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
import { collection, query, orderBy } from "firebase/firestore";
import { useFirestore } from "@/firebase";

function DieselTrackerPage() {
  const { user, profile } = useUser();
  const firestore = useFirestore();

  const tripsQuery = useMemoFirebase(() => {
    if (!user || !profile?.clientId) return null;
    return query(
      collection(firestore, 'clients', profile.clientId, 'users', user.uid, 'trips'),
      orderBy('tripDate', 'desc')
    );
  }, [firestore, user, profile]);

  const { data: fetchedTrips, isLoading: isLoadingTrips } = useCollection(tripsQuery);
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);

  const allTrips = useMemo(() => {
    // If firestore data hasn't loaded, just use local trips.
    if (!fetchedTrips) {
      return localTrips;
    }
    // Once fetchedTrips is available, merge them.
    // Create a Set of fetched trip IDs for quick lookups.
    const fetchedTripIds = new Set(fetchedTrips.map(t => t.id));
    // Filter out any local trips that have been replaced by a fetched one.
    const uniqueLocalTrips = localTrips.filter(localTrip => {
        // An optimistic trip won't have a real ID from firestore yet
        // so we keep it if it's not in the fetched list.
        return !fetchedTripIds.has(localTrip.id);
    });
    // Combine the unique local trips and the fetched trips
    return [...uniqueLocalTrips, ...fetchedTrips] as TripWithEmissions[];
  }, [localTrips, fetchedTrips]);
  
  const dieselTrips = useMemo(() => {
    if (!allTrips) return [];
    return (allTrips as TripWithEmissions[]).filter((t: TripWithEmissions) => t.vehicleType === 'Diesel').sort((a, b) => {
    const dateA = (a.tripDate as any)?.toDate ? (a.tripDate as any).toDate() : new Date(a.tripDate);
    const dateB = (b.tripDate as any)?.toDate ? (b.tripDate as any).toDate() : new Date(b.tripDate);
    return dateB.getTime() - dateA.getTime();
  })}, [allTrips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (newTrip: TripWithEmissions, suggestions: AISuggestions) => {
    setLocalTrips(prevTrips => [newTrip, ...prevTrips]);
    if (suggestions.suggestions.length > 0) {
      setLatestSuggestions(suggestions.suggestions);
    }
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
            <TripAnalysisCard trip={latestTrip} isLoading={isSubmitting || (isLoadingTrips && !fetchedTrips)} />
            <AiSuggestions suggestions={latestSuggestions} isLoading={isSubmitting} />
          </div>
        </div>
        <Separator />
        <SavingsOverview trips={allTrips ?? []} />
      </main>
      <AppFooter trips={allTrips ?? []} />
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
