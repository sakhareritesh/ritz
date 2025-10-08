
"use client";

import { useState, useMemo } from "react";
import { collection, query, orderBy } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { TripWithEmissions, AISuggestions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { DieselTripForm } from "@/components/dashboard/diesel-trip-form";
import { BulkUploadCard } from "@/components/dashboard/bulk-upload-card";
import { TripAnalysisCard } from "@/components/dashboard/trip-analysis-card";
import { AiSuggestions } from "@/components/dashboard/ai-suggestions";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { Separator } from "@/components/ui/separator";
import { AuthGuard } from "@/components/auth-guard";

function DieselTrackerPage() {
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
  const dieselTrips = useMemo(() => trips?.filter(t => t.vehicleType === 'Diesel') || [], [trips]);

  const [latestSuggestions, setLatestSuggestions] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTripAdded = (trip: TripWithEmissions, suggestions: AISuggestions) => {
    // Data is now handled by useCollection real-time listener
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
        />
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-8">
            <DieselTripForm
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


export default function DieselPage() {
    return (
        <AuthGuard>
            <DieselTrackerPage />
        </AuthGuard>
    )
}
