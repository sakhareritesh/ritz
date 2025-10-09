
"use client";

import { useState, useMemo } from "react";
import { collection, query, orderBy } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { TripWithEmissions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { AuthGuard } from "@/components/auth-guard";
import { BulkUploadCard } from "@/components/dashboard/bulk-upload-card";

function AnalyzerPage() {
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

  const { data: trips } = useCollection<TripWithEmissions>(tripsQuery);
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);

  const allTrips = useMemo(() => {
    const combined = [...(trips || []), ...localTrips];
    // Simple de-duplication based on a generated key
    const uniqueTrips = new Map<string, TripWithEmissions>();
    combined.forEach(trip => {
       const key = `${trip.routeName}-${trip.tripDate.toString()}-${trip.distanceDriven}`;
       if (!uniqueTrips.has(key)) {
           uniqueTrips.set(key, trip);
       }
    });
    return Array.from(uniqueTrips.values());
  }, [trips, localTrips]);

  const handleFileLoaded = (newTrips: TripWithEmissions[]) => {
      setLocalTrips(newTrips);
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Hero
          title="Data Analyzer"
          description="Upload your existing trip data from a spreadsheet to analyze historical performance and uncover savings opportunities."
          imageId="hero-background"
        />
        <div className="grid gap-8">
            <BulkUploadCard onFileLoaded={handleFileLoaded} />
            <SavingsOverview trips={allTrips} />
        </div>
      </main>
      <AppFooter trips={allTrips} />
    </div>
  );
}


export default function Analyzer() {
    return (
        <AuthGuard>
            <AnalyzerPage />
        </AuthGuard>
    )
}
