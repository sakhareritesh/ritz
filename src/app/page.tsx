
"use client";

import { useState, useMemo } from "react";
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
import { useUser } from "@/firebase";
import { useCollection, useMemoFirebase } from "@/firebase/firestore/use-collection";
import { collection, query, orderBy, Timestamp } from "firebase/firestore";
import { useFirestore } from "@/firebase";

function EVTrackerPage() {
  const { user, profile } = useUser();
  const firestore = useFirestore();

  const tripsQuery = useMemoFirebase(() => {
    if (!user || !profile?.clientId) return null;
    return query(
        collection(firestore, 'clients', profile.clientId, 'users', user.uid, 'trips'),
        orderBy('tripDate', 'desc')
    );
  }, [firestore, user, profile]);

  const { data: fetchedTrips, isLoading: isLoadingTrips } = useCollection<TripWithEmissions>(tripsQuery);
  
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);

  const allTrips = useMemo(() => {
    const combinedTrips = [...localTrips];
    const localTripIds = new Set(localTrips.map(t => t.id));

    if (fetchedTrips) {
      fetchedTrips.forEach(fetchedTrip => {
        // Add fetched trip only if no local trip with the same (temporary) ID exists
        if (!localTripIds.has(fetchedTrip.id)) {
            // Also, handle cases where a fetched trip might replace a temp one
            // by checking for a more robust unique identifier if available.
            // For now, simple ID check is used. Let's assume temp IDs are unique enough.
            combinedTrips.push(fetchedTrip);
        }
      });
    }
    
    // Sort all trips by date, handling both Date and Timestamp objects
    return combinedTrips.sort((a, b) => {
        const dateA = a.tripDate instanceof Timestamp ? a.tripDate.toDate() : new Date(a.tripDate);
        const dateB = b.tripDate instanceof Timestamp ? b.tripDate.toDate() : new Date(b.tripDate);
        return dateB.getTime() - dateA.getTime();
    });
  }, [localTrips, fetchedTrips]);
  
  const evTrips = useMemo(() => {
      if (!allTrips) return [];
      return allTrips.filter(t => t.vehicleType === 'EV');
    }, [allTrips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (newTrip: TripWithEmissions, suggestions: AISuggestions) => {
    // Add new trip to the start of the local trips array
    setLocalTrips(prevTrips => [newTrip, ...prevTrips]);
    if (suggestions.suggestions.length > 0) {
      setLatestSuggestions(suggestions.suggestions);
    }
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
        <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-2 flex flex-col gap-8">
            <TripForm
              onTripAdded={handleTripAdded}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          </div>
          <div className="flex flex-col gap-8 lg:col-span-3">
            <TripAnalysisCard trip={latestTrip} isLoading={isSubmitting || (isLoadingTrips && !latestTrip)} />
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

export default function Home() {
  return (
      <AuthGuard>
        <EVTrackerPage />
      </AuthGuard>
  );
}
