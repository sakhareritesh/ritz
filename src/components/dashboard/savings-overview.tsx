
"use client";

import { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts";
import type { TripWithEmissions } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { Leaf, Truck, TrendingUpIcon } from "lucide-react";
import { format, subDays, startOfDay } from "date-fns";
import { Timestamp } from "firebase/firestore";

type SavingsOverviewProps = {
  trips: TripWithEmissions[];
};

const chartConfig = {
  savings: {
    label: "CO₂ Savings",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

const StatCard = ({ icon, label, value, unit }: { icon: React.ReactNode, label: string, value: string, unit: string }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{label}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold font-headline">{value}</div>
      <p className="text-xs text-muted-foreground">{unit}</p>
    </CardContent>
  </Card>
);

export function SavingsOverview({ trips }: SavingsOverviewProps) {
  const { dailyData, totals } = useMemo(() => {
    const dailyMap: { [key: string]: { savings: number } } = {};
    const runningTotals = { totalDistance: 0, totalSavings: 0, totalDieselEmissions: 0 };
    
    // Initialize map for the last 30 days to ensure continuous data
    const today = startOfDay(new Date());
    for (let i = 0; i < 30; i++) {
      const day = format(subDays(today, i), 'yyyy-MM-dd');
      dailyMap[day] = { savings: 0 };
    }

    if (trips && trips.length > 0) {
        trips.forEach((trip) => {
        // Safely handle both JS Date and Firestore Timestamp
        const tripDateObj = trip.tripDate instanceof Timestamp ? trip.tripDate.toDate() : new Date(trip.tripDate);
        const day = format(tripDateObj, "yyyy-MM-dd");
        
        // Ensure comparisonEmissions is a valid number
        const comparisonEmissions = typeof trip.comparisonEmissions === 'number' ? trip.comparisonEmissions : 0;
        const emissions = typeof trip.emissions === 'number' ? trip.emissions : 0;
        const tripSavings = comparisonEmissions - emissions;
        
        if(dailyMap[day] && typeof tripSavings === 'number') {
            dailyMap[day].savings += tripSavings;
        }

        // Update running totals
        runningTotals.totalDistance += trip.distanceDriven;
        runningTotals.totalSavings += tripSavings;
        
        const dieselEmissions = trip.vehicleType === 'Diesel' ? emissions : comparisonEmissions;
        runningTotals.totalDieselEmissions += dieselEmissions;
        });
    }

    const chartData = Object.keys(dailyMap)
      .map(day => ({
        date: day,
        savings: dailyMap[day].savings,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return { dailyData: chartData, totals: runningTotals };

  }, [trips]);
  
  if (!trips || trips.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
       <h3 className="font-headline text-2xl font-semibold tracking-tight">Overall Performance</h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:gap-8">
            <div className="lg:col-span-2 space-y-4">
              <StatCard 
                label="Total CO₂ Savings"
                value={formatNumber(totals.totalSavings)}
                unit="kg CO₂"
                icon={<Leaf className="h-4 w-4 text-muted-foreground" />}
              />
              <StatCard 
                label="Total Distance"
                value={formatNumber(totals.totalDistance, 0)}
                unit="kilometers driven"
                icon={<Truck className="h-4 w-4 text-muted-foreground" />}
              />
              <StatCard 
                label="Efficiency Gain"
                value={totals.totalDieselEmissions > 0 ? formatNumber((totals.totalSavings / totals.totalDieselEmissions) * 100) : "0.00"}
                unit="% reduction vs diesel"
                icon={<TrendingUpIcon className="h-4 w-4 text-muted-foreground" />}
              />
            </div>
            <div className="lg:col-span-3">
              <Card className="h-full flex flex-col">
                <CardHeader>
                  <CardTitle className="font-headline">Daily CO₂ Savings (Last 30 Days)</CardTitle>
                  <CardDescription>This chart shows the total CO₂ saved each day based on your logged trips.</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-full">
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart accessibilityLayer data={dailyData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                          dataKey="date"
                          tickLine={false}
                          tickMargin={10}
                          axisLine={false}
                          tickFormatter={(value) => format(new Date(value), "MMM d")}
                        />
                        <YAxis
                          stroke="#888888"
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(value) => `${value} kg`}
                        />
                        <ChartTooltip
                          cursor={false}
                          content={<ChartTooltipContent 
                            labelFormatter={(label) => format(new Date(label), "PPP")}
                            formatter={(value) => [`${formatNumber(value as number)} kg`, 'Savings']}
                            indicator="dot"
                          />}
                        />
                        <Bar dataKey="savings" fill="var(--color-savings)" radius={4} />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
        </div>
    </div>
  );
}
