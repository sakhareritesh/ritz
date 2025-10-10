
"use client";

import { useState } from "react";
import type { TripWithEmissions } from "@/lib/types";
import { Header } from "@/components/dashboard/header";
import { SavingsOverview } from "@/components/dashboard/savings-overview";
import { AppFooter } from "@/components/footer";
import { AuthGuard } from "@/components/auth-guard";
import { BulkUploadCard } from "@/components/dashboard/bulk-upload-card";

function AnalyzerPage() {
  const [localTrips, setLocalTrips] = useState<TripWithEmissions[]>([]);

  const handleFileLoaded = (newTrips: TripWithEmissions[]) => {
      // Add new trips to the existing list, ensuring no duplicates if the same file is loaded again
      setLocalTrips(prevTrips => {
        const existingIds = new Set(prevTrips.map(t => t.id));
        const uniqueNewTrips = newTrips.filter(t => !existingIds.has(t.id));
        // Prepend new trips to show them at the top of any reports
        return [...uniqueNewTrips, ...prevTrips];
      });
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <div className="grid gap-8">
            <BulkUploadCard onFileLoaded={handleFileLoaded} />
            <SavingsOverview trips={localTrips} />
        </div>
      </main>
      <AppFooter trips={localTrips} />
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
