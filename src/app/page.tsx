
"use client";

import { useState, useMemo } from "react";
import { collection, query, orderBy } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { TripWithEmissions, AISuggestions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { TripForm } from "@/components/dashboard/trip-form";
import { BulkUploadCard } from "@/components/dashboard/bulk-upload-card";
import { TripAnalysisCard } from "@/components/dashboard/trip-analysis-card";
import { AiSuggestions } from "@/components/dashboard/ai-suggestions";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { Separator } from "@/components/ui/separator";
import { AuthGuard } from "@/components/auth-guard";

function EVTrackerPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  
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

  const { data: trips, isLoading: areTripsLoading } = useCollection<TripWithEmissions>(tripsQuery);
  const evTrips = useMemo(() => trips?.filter(t => t.vehicleType === 'EV') || [], [trips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (trip: TripWithEmissions, suggestions: AISuggestions) => {
    // Data is now handled by useCollection real-time listener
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
            <BulkUploadCard />
          </div>
          <div className="flex flex-col gap-8 lg:col-span-2">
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
