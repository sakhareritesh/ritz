
"use client";

import { useState, useMemo, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { TripWithEmissions } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { addDays, format, isWithinInterval, startOfDay } from "date-fns";
import { Timestamp } from "firebase/firestore";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { FileText, BarChart, Calendar as CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart as RechartsBarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";


type GraphReportDialogProps = {
  children: React.ReactNode;
  trips: TripWithEmissions[];
};

const getDisplayDate = (dateValue: Date | Timestamp) => {
  return dateValue instanceof Timestamp ? dateValue.toDate() : dateValue;
};

const chartConfig = {
  savings: {
    label: "CO₂ Savings",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;


export function GraphReportDialog({ children, trips }: GraphReportDialogProps) {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -29),
    to: new Date(),
  });
  const pdfRef = useRef<HTMLDivElement>(null);

  const { filteredTrips, graphData, totals } = useMemo(() => {
    if (!dateRange || !dateRange.from || !dateRange.to) {
        return { filteredTrips: [], graphData: [], totals: { totalSavings: 0 } };
    }

    const interval = {
        start: startOfDay(dateRange.from),
        end: startOfDay(dateRange.to),
    };

    const relevantTrips = trips.filter((t) => {
        if (!t.tripDate) return false;
        return isWithinInterval(getDisplayDate(t.tripDate), interval)
    });

    const dailyMap: { [key: string]: number } = {};
    let totalSavings = 0;

    // Initialize all days in the range to ensure a continuous chart
    let currentDate = interval.start;
    while(currentDate <= interval.end) {
        const dayKey = format(currentDate, 'yyyy-MM-dd');
        dailyMap[dayKey] = 0;
        currentDate = addDays(currentDate, 1);
    }
    
    relevantTrips.forEach((trip) => {
        const dayKey = format(getDisplayDate(trip.tripDate), 'yyyy-MM-dd');
        const savings = trip.totalCO2Savings;
        if(dailyMap[dayKey] !== undefined) {
          dailyMap[dayKey] += savings;
        }
        totalSavings += savings;
    });

    const chartData = Object.keys(dailyMap)
      .map(day => ({
        date: day,
        savings: dailyMap[day],
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());


    return { filteredTrips: relevantTrips, graphData: chartData, totals: { totalSavings } };
  }, [trips, dateRange]);


  const handleDownloadPdf = async () => {
    const input = pdfRef.current;
    if (!input) return;

    const canvas = await html2canvas(input, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const ratio = canvasWidth / canvasHeight;
    
    // Adjust dimensions to fit the PDF page with margin
    const width = pdfWidth - 40;
    const height = width / ratio;

    pdf.addImage(imgData, "PNG", 20, 20, width, height);
    pdf.save("co2-savings-graph-report.pdf");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">
            Download CO₂ Savings Graph
          </DialogTitle>
          <DialogDescription>
            Select a date range to generate a PDF report of your CO₂ savings.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="date-range" className="text-right">Date Range</label>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                        "w-[300px] justify-start text-left font-normal",
                        !dateRange && "text-muted-foreground"
                        )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange?.from ? (
                        dateRange.to ? (
                            <>
                            {format(dateRange.from, "LLL dd, y")} -{" "}
                            {format(dateRange.to, "LLL dd, y")}
                            </>
                        ) : (
                            format(dateRange.from, "LLL dd, y")
                        )
                        ) : (
                        <span>Pick a date</span>
                        )}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange?.from}
                        selected={dateRange}
                        onSelect={setDateRange}
                        numberOfMonths={2}
                    />
                    </PopoverContent>
                </Popover>
            </div>
            
            <div className="border rounded-lg p-4" ref={pdfRef}>
                <h3 className="font-headline text-lg font-semibold mb-2">
                    CO₂ Savings Report
                </h3>
                <p className="text-sm text-muted-foreground">
                    {dateRange?.from && dateRange?.to 
                     ? `${format(dateRange.from, "PPP")} to ${format(dateRange.to, "PPP")}`
                     : "No date range selected"}
                </p>
                <p className="text-xl font-bold font-headline text-primary mt-1">
                    Total Savings: {formatNumber(totals.totalSavings)} kg CO₂
                </p>

                {graphData.length > 0 ? (
                <div className="mt-4 h-[300px]">
                    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <RechartsBarChart accessibilityLayer data={graphData} margin={{ top: 20, right: 20, left: -10, bottom: 0 }}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                dataKey="date"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                tickFormatter={(value) => {
                                   try {
                                        return format(new Date(value), "d MMM")
                                   } catch {
                                        return "";
                                   }
                                }}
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
                                    labelFormatter={(label, payload) => {
                                        try {
                                            return format(new Date(label), "PPP")
                                        } catch {
                                            return "";
                                        }
                                    }}
                                    formatter={(value) => [`${formatNumber(value as number)} kg`, 'Savings']}
                                    indicator="dot"
                                    />}
                                />
                                <Bar dataKey="savings" fill="var(--color-savings)" radius={4} />
                            </RechartsBarChart>
                        </ResponsiveContainer>
                    </ChartContainer>
                </div>
                 ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-center border-2 border-dashed rounded-lg bg-secondary/30 mt-4">
                        <BarChart className="w-12 h-12 text-muted-foreground mb-4" />
                        <p className="font-semibold">No Trip Data</p>
                        <p className="text-sm text-muted-foreground">
                            There are no trips logged for the selected date range.
                        </p>
                    </div>
                )}
            </div>
        </div>

        <DialogFooter className="pt-4 border-t">
          <Button onClick={handleDownloadPdf} variant="default" disabled={graphData.length === 0}>
            <FileText className="mr-2" />
            Download PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
