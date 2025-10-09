
"use client";

import { collection, query, orderBy } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { TripWithEmissions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { Hero } from "@/components/dashboard/hero";
import { BulkUploadCard } from "@/components/dashboard/bulk-upload-card";
import { AppFooter } from "@/components/footer";
import { AuthGuard } from "@/components/auth-guard";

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

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Hero
          title="Bulk Data Analyzer"
          description="Upload your entire fleet's trip data using an Excel or CSV file. We'll process it, calculate emissions, and add it to your dashboards for a complete overview."
        />
        <div className="grid place-items-center gap-8">
            <div className="w-full max-w-2xl">
                 <BulkUploadCard />
            </div>
        </div>
      </main>
      <AppFooter trips={trips || []} />
    </div>
  );
}

export default function Analyzer() {
  return (
    <AuthGuard>
      <AnalyzerPage />
    </AuthGuard>
  );
}
