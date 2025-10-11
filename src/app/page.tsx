
"use client";

import { useState, useMemo, useEffect } from "react";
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
  
  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Combine fetched and local trips, ensuring no duplicates
  const allTrips = useMemo(() => {
    const combined = [...localTrips];
    if (fetchedTrips) {
      const localIds = new Set(localTrips.map(t => t.id));
      for (const fetchedTrip of fetchedTrips) {
        if (!localIds.has(fetchedTrip.id)) {
          combined.push(fetchedTrip);
        }
      }
    }
    
    // Deduplicate and sort
    const uniqueTrips = Array.from(new Map(combined.map(trip => [trip.id, trip])).values());
    
    return uniqueTrips.sort((a, b) => {
        // Handle cases where createdAt might be null or undefined
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        
        const dateA = a.createdAt instanceof Timestamp ? a.createdAt.toDate() : a.createdAt as Date;
        const dateB = b.createdAt instanceof Timestamp ? b.createdAt.toDate() : b.createdAt as Date;
        return dateB.getTime() - dateA.getTime();
    });
  }, [localTrips, fetchedTrips]);


  useEffect(() => {
    // When fetchedTrips are loaded, clear out any local trips that are now confirmed in the DB
    if (fetchedTrips && fetchedTrips.length > 0) {
      setLocalTrips(currentLocalTrips => {
        const fetchedTripIds = new Set(fetchedTrips.map(t => {
            // Create a composite key for matching, since ID will change
            const date = t.createdAt instanceof Timestamp ? t.createdAt.toDate() : t.createdAt;
            return `${t.routeName}-${t.distanceDriven}-${date?.getTime()}`;
        }));

        return currentLocalTrips.filter(localTrip => {
          if (!localTrip.id.startsWith('temp-')) return true; // Keep non-temp local trips
          const localDate = localTrip.createdAt as Date;
          const compositeKey = `${localTrip.routeName}-${localTrip.distanceDriven}-${localDate.getTime()}`;
          return !fetchedTripIds.has(compositeKey);
        });
      });
    }
  }, [fetchedTrips]);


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

export default function Home() {
  return (
      <AuthGuard>
        <EVTrackerPage />
      </AuthGuard>
  );
}
