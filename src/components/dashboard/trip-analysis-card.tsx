"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TripWithEmissions } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { Zap, Droplets, ArrowRight, TrendingUp, TrendingDown, Info } from "lucide-react";

type TripAnalysisCardProps = {
  trip: TripWithEmissions | null;
  isLoading: boolean;
};

const StatCard = ({ icon, label, value, unit }: { icon: React.ReactNode, label: string, value: string, unit: string }) => (
  <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
    {icon}
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xl font-bold font-headline">{value} <span className="text-sm font-normal text-muted-foreground">{unit}</span></p>
    </div>
  </div>
);

export function TripAnalysisCard({ trip, isLoading }: TripAnalysisCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64 mt-1" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!trip) {
    return (
       <Card className="flex flex-col items-center justify-center text-center p-8 border-dashed">
         <Info className="w-12 h-12 text-muted-foreground mb-4" />
        <CardHeader className="p-0">
          <CardTitle className="font-headline text-2xl">Awaiting First Trip</CardTitle>
        </CardHeader>
        <CardContent className="p-0 mt-2">
           <p className="text-muted-foreground">
            Your trip analysis will appear here once you log your first trip.
          </p>
        </CardContent>
      </Card>
    );
  }

  const isEV = trip.vehicleType === 'EV';
  const emissionsSaved = trip.comparisonEmissions - trip.emissions;
  const savingsPercentage = (emissionsSaved / trip.comparisonEmissions) * 100;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">
          Latest Trip Analysis: <span className="text-primary">{trip.routeName}</span>
        </CardTitle>
        <CardDescription>
          Comparing your {trip.vehicleType} trip vs. a {isEV ? 'Diesel' : 'EV'} equivalent for {trip.distanceDriven} km.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
          <StatCard 
            icon={isEV ? <Zap className="h-8 w-8 text-yellow-500" /> : <Droplets className="h-8 w-8 text-slate-500" />}
            label="Your Trip Emissions"
            value={formatNumber(trip.emissions)}
            unit="kg CO₂"
          />
          <div className="hidden sm:flex justify-center">
            <ArrowRight className="h-8 w-8 text-muted-foreground" />
          </div>
           <StatCard 
            icon={!isEV ? <Zap className="h-8 w-8 text-yellow-500" /> : <Droplets className="h-8 w-8 text-slate-500" />}
            label="Comparison Emissions"
            value={formatNumber(trip.comparisonEmissions)}
            unit="kg CO₂"
          />
        </div>
        
        {emissionsSaved > 0 ? (
          <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-300">
            <TrendingUp className="h-8 w-8 flex-shrink-0" />
            <div>
              <p className="font-bold font-headline">
                You saved {formatNumber(emissionsSaved)} kg of CO₂ on this trip!
              </p>
              <p className="text-sm">That's a {formatNumber(savingsPercentage)}% reduction in emissions. Great job!</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
            <TrendingDown className="h-8 w-8 flex-shrink-0" />
             <div>
              <p className="font-bold font-headline">
                This trip produced {formatNumber(Math.abs(emissionsSaved))} kg more CO₂.
              </p>
              <p className="text-sm">Switching to an EV could have reduced emissions by {formatNumber(Math.abs(savingsPercentage))}%.</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
