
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
import { FileText, BarChart, Calendar as CalendarIcon, Leaf } from "lucide-react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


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
        const tripDate = getDisplayDate(t.tripDate);
        if (isNaN(tripDate.getTime())) return false;
        return isWithinInterval(tripDate, interval)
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
        const tripDate = getDisplayDate(trip.tripDate);
        if (isNaN(tripDate.getTime())) return;
        const dayKey = format(tripDate, 'yyyy-MM-dd');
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

    // We increase the scale to get a higher resolution image of the report
    const canvas = await html2canvas(input, { scale: 3 });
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
    
    // Maintain aspect ratio while fitting the content to the PDF page
    const canvasAspectRatio = canvasWidth / canvasHeight;
    const pageAspectRatio = pdfWidth / pdfHeight;

    let renderWidth, renderHeight;

    if (canvasAspectRatio > pageAspectRatio) {
        renderWidth = pdfWidth;
        renderHeight = renderWidth / canvasAspectRatio;
    } else {
        renderHeight = pdfHeight;
        renderWidth = renderHeight * canvasAspectRatio;
    }
    
    // Center the image on the page
    const xOffset = (pdfWidth - renderWidth) / 2;
    const yOffset = (pdfHeight - renderHeight) / 2;

    pdf.addImage(imgData, "PNG", xOffset, yOffset, renderWidth, renderHeight);
    pdf.save(`welyft-co2-savings-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
  };

  const formattedDateRange = useMemo(() => {
    if (!dateRange?.from || !dateRange.to) return "No date range selected";
    if (format(dateRange.from, 'PPP') === format(dateRange.to, 'PPP')) {
      return format(dateRange.from, 'PPP');
    }
    return `${format(dateRange.from, "PPP")} – ${format(dateRange.to, "PPP")}`;
  }, [dateRange]);

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">
            CO₂ Savings Graph Report
          </DialogTitle>
          <DialogDescription>
            Select a date range to generate a visual report of your CO₂ savings.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-4 items-start gap-4 py-4">
            <label htmlFor="date-range" className="text-left md:text-right pt-2">Date Range</label>
            <div className="md:col-span-3">
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                        "w-full md:w-[300px] justify-start text-left font-normal",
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
        </div>
        
        {/* This is the div that will be converted to PDF */}
        <div className="border rounded-lg bg-secondary/20 p-4" ref={pdfRef}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Panel: Report Summary */}
                <div className="md:col-span-1 space-y-4">
                    <h3 className="font-headline text-xl font-semibold border-b pb-2">
                        CO₂ Saving Report
                    </h3>
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-muted-foreground">Date Period</p>
                        <p className="font-semibold">{formattedDateRange}</p>
                    </div>
                     <Card className="bg-background shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total CO₂ Saved</CardTitle>
                            <Leaf className="h-4 w-4 text-primary" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold font-headline text-primary">
                                {formatNumber(totals.totalSavings)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                kilograms of CO₂ in selected period
                            </p>
                        </CardContent>
                    </Card>
                </div>
                
                {/* Right Panel: Graph Area */}
                <div className="md:col-span-2">
                     {graphData.length > 0 ? (
                    <div className="h-[250px]">
                        <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-full">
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
                                            return format(addDays(new Date(value),1), "d MMM")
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
                                        labelFormatter={(label) => {
                                            try {
                                                return format(addDays(new Date(label),1), "PPP")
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
                        <div className="flex flex-col items-center justify-center h-[250px] text-center border-2 border-dashed rounded-lg bg-background">
                            <BarChart className="w-12 h-12 text-muted-foreground mb-4" />
                            <p className="font-semibold">No Trip Data</p>
                            <p className="text-sm text-muted-foreground">
                                There are no trips logged for the selected date range.
                            </p>
                        </div>
                    )}
                </div>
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


