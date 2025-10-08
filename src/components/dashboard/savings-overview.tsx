"use client";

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

type SavingsOverviewProps = {
  trips: TripWithEmissions[];
};

const chartConfig = {
  emissions: {
    label: "Emissions",
    color: "hsl(var(--foreground))",
  },
  ev: {
    label: "EV Fleet",
    color: "hsl(var(--chart-1))",
  },
  diesel: {
    label: "Equivalent Diesel Fleet",
    color: "hsl(var(--chart-2))",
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
  const totals = trips.reduce(
    (acc, trip) => {
      acc.totalDistance += trip.distanceDriven;
      if (trip.vehicleType === 'EV') {
        acc.totalEVEmissions += trip.emissions;
        acc.totalDieselEquivalentEmissions += trip.comparisonEmissions;
      } else { // Diesel
        acc.totalEVEmissions += trip.comparisonEmissions;
        acc.totalDieselEquivalentEmissions += trip.emissions;
      }
      return acc;
    },
    { totalDistance: 0, totalEVEmissions: 0, totalDieselEquivalentEmissions: 0 }
  );
  
  const totalSavings = totals.totalDieselEquivalentEmissions - totals.totalEVEmissions;

  const chartData = [
    { type: "EV Fleet", emissions: totals.totalEVEmissions, fill: "var(--color-ev)" },
    { type: "Diesel Equivalent", emissions: totals.totalDieselEquivalentEmissions, fill: "var(--color-diesel)" },
  ];

  if (trips.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
       <h3 className="font-headline text-2xl font-semibold tracking-tight">Overall Performance</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <StatCard 
            label="Total CO₂ Savings"
            value={formatNumber(totalSavings)}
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
            value={totals.totalDieselEquivalentEmissions > 0 ? formatNumber((totalSavings / totals.totalDieselEquivalentEmissions) * 100) : "0.00"}
            unit="% reduction vs diesel"
            icon={<TrendingUpIcon className="h-4 w-4 text-muted-foreground" />}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Total Emissions Comparison</CardTitle>
            <CardDescription>A summary of your fleet's total emissions compared to a full diesel fleet.</CardDescription>
          </CardHeader>
          <CardContent>
             <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart accessibilityLayer data={chartData} margin={{ top: 20 }}>
                   <CartesianGrid vertical={false} />
                   <XAxis
                    dataKey="type"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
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
                      labelKey="emissions"
                      indicator="dot"
                      formatter={(value, name) => (
                        <div className="flex flex-col">
                          <span className="font-bold">{name}</span>
                          <span>{formatNumber(value as number)} kg CO₂</span>
                        </div>
                      )}
                    />}
                  />
                  <Bar dataKey="emissions" radius={4} />
                </BarChart>
              </ResponsiveContainer>
             </ChartContainer>
          </CardContent>
        </Card>
    </div>
  );
}
