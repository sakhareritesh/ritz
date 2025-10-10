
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
        orderBy('createdAt', 'desc')
    );
  }, [firestore, user, profile]);

  const { data: fetchedTrips, isLoading: isLoadingTrips } = useCollection<TripWithEmissions>(tripsQuery);
  
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);
  const [latestAnalyzedTrip, setLatestAnalyzedTrip] = useState<TripWithEmissions | null>(null);

  const allTrips = useMemo(() => {
    const combined = [...localTrips];
    const localIds = new Set(localTrips.map(t => t.id));

    if (fetchedTrips) {
        fetchedTrips.forEach(ft => {
            const matchingLocalTrip = combined.find(lt =>
                lt.id.startsWith('temp-') &&
                ft.routeName === lt.routeName &&
                ft.distanceDriven === lt.distanceDriven &&
                (lt.createdAt as Date).getTime() === (ft.createdAt as Timestamp)?.toDate().getTime()
            );

            if (matchingLocalTrip) {
                // Replace local trip with fetched trip
                Object.assign(matchingLocalTrip, ft);
            } else if (!combined.some(trip => trip.id === ft.id)) {
                combined.push(ft);
            }
        });
    }
    
    return combined.filter((trip, index, self) =>
        index === self.findIndex((t) => (
            t.id === trip.id
        ))
    ).sort((a, b) => {
        const dateA = a.createdAt instanceof Timestamp ? a.createdAt.toDate() : a.createdAt;
        const dateB = b.createdAt instanceof Timestamp ? b.createdAt.toDate() : b.createdAt;
        return (dateB?.getTime() ?? 0) - (dateA?.getTime() ?? 0);
    });
  }, [localTrips, fetchedTrips]);
  
  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (newTrip: TripWithEmissions, suggestions: AISuggestions) => {
    setLocalTrips(prevTrips => [newTrip, ...prevTrips]);
    setLatestAnalyzedTrip(newTrip);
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
