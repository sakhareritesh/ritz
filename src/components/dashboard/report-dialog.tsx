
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableCaption,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { TripWithEmissions } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import {
  format,
  getYear,
  startOfMonth,
  endOfMonth,
  getWeekOfMonth,
  isWithinInterval,
  startOfWeek,
  endOfWeek,
  parse,
} from "date-fns";
import { Timestamp } from "firebase/firestore";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { FileDown, FileText, BarChart, Leaf, Truck } from "lucide-react";
import { SavingsOverview } from "./savings-overview";

type ReportDialogProps = {
  children: React.ReactNode;
  trips: TripWithEmissions[];
};

const getDisplayDate = (dateValue: Date | Timestamp) => {
  return dateValue instanceof Timestamp ? dateValue.toDate() : dateValue;
};

const StatCard = ({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) => (
  <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-3">
    {icon}
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-lg font-bold font-headline">{value}</p>
    </div>
  </div>
);

export function ReportDialog({ children, trips }: ReportDialogProps) {
  const [reportType, setReportType] = useState("all");
  const [selectedYear, setSelectedYear] = useState(
    getYear(new Date()).toString()
  );
  const [selectedMonth, setSelectedMonth] = useState(
    format(new Date(), "MMMM")
  );
  const [selectedWeek, setSelectedWeek] = useState("1");
  const pdfRef = useRef<HTMLDivElement>(null);

  const { years, months } = useMemo(() => {
    const uniqueYears = [
      ...new Set(trips.map((t) => getYear(getDisplayDate(t.tripDate)))),
    ].sort();
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    return {
      years: uniqueYears.map(String),
      months: monthNames,
    };
  }, [trips]);

  const filteredTrips = useMemo(() => {
    if (reportType === "all") return trips;

    const year = parseInt(selectedYear);
    const monthIndex = months.indexOf(selectedMonth);
    const monthDate = new Date(year, monthIndex);

    if (reportType === "monthly") {
      const interval = {
        start: startOfMonth(monthDate),
        end: endOfMonth(monthDate),
      };
      return trips.filter((t) =>
        isWithinInterval(getDisplayDate(t.tripDate), interval)
      );
    }

    if (reportType === "weekly") {
      const week = parseInt(selectedWeek);
      // We need to iterate through the days of the month to find the start of the correct week
      const firstDayOfMonth = startOfMonth(monthDate);
      const startOfFirstWeek = startOfWeek(firstDayOfMonth, { weekStartsOn: 1 }); // Monday
      const targetWeekStart = new Date(startOfFirstWeek);
      targetWeekStart.setDate(targetWeekStart.getDate() + (week - 1) * 7);

      const interval = {
        start: targetWeekStart,
        end: endOfWeek(targetWeekStart, { weekStartsOn: 1 }), // Monday
      };

      return trips.filter((t) =>
        isWithinInterval(getDisplayDate(t.tripDate), interval)
      );
    }
    return [];
  }, [trips, reportType, selectedYear, selectedMonth, selectedWeek, months]);

  const totals = useMemo(() => {
    return filteredTrips.reduce(
      (acc, trip) => {
        acc.totalDistance += trip.distanceDriven;
        acc.totalEmissions += trip.emissions;
        acc.totalSavings += trip.comparisonEmissions - trip.emissions;
        return acc;
      },
      { totalDistance: 0, totalEmissions: 0, totalSavings: 0 }
    );
  }, [filteredTrips]);

  const handleDownloadExcel = () => {
    const reportData = filteredTrips.map((trip) => ({
      Date: format(getDisplayDate(trip.tripDate), "yyyy-MM-dd"),
      Route: trip.routeName,
      Vehicle: trip.vehicleType,
      "Distance (km)": trip.distanceDriven,
      "Emissions (kg CO2)": trip.emissions,
      "Savings (kg CO2)": trip.comparisonEmissions - trip.emissions,
    }));

    const summaryData = [
      {}, // Blank row
      { Date: "TOTALS" },
      { Date: "Total Distance (km)", Route: formatNumber(totals.totalDistance, 0) },
      { Date: "Total Emissions (kg CO2)", Route: formatNumber(totals.totalEmissions) },
      { Date: "Total Savings (kg CO2)", Route: formatNumber(totals.totalSavings) },
    ];

    const worksheet = XLSX.utils.json_to_sheet(reportData);
    XLSX.utils.sheet_add_json(worksheet, summaryData, { origin: -1, skipHeader: true });

    worksheet["!cols"] = [
      { wch: 12 }, { wch: 25 }, { wch: 10 }, { wch: 15 }, { wch: 20 }, { wch: 20 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sustainability Report");
    XLSX.writeFile(workbook, "EcoTrack_Sustainability_Report.xlsx");
  };

  const handleDownloadPdf = async () => {
    const input = pdfRef.current;
    if (!input) return;

    // Temporarily increase resolution for better quality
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
    const width = pdfWidth - 40; // with some margin
    const height = width / ratio;

    pdf.addImage(imgData, "PNG", 20, 20, width, height);
    pdf.save("sustainability-report.pdf");
  };

  const ReportContent = () => (
    <>
      <div
        className="overflow-hidden p-4 bg-background"
        ref={pdfRef}
      >
        <h4 className="font-headline text-xl font-semibold mb-4">
          CO₂ Savings Report
        </h4>
        {filteredTrips.length > 0 ? (
          <div className="space-y-4">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard icon={<Leaf className="h-6 w-6 text-green-500"/>} label="Total CO₂ Saved" value={`${formatNumber(totals.totalSavings)} kg`} />
                <StatCard icon={<Truck className="h-6 w-6 text-muted-foreground"/>} label="Total Distance" value={`${formatNumber(totals.totalDistance, 0)} km`} />
             </div>
            <SavingsOverview trips={filteredTrips} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 text-center border-2 border-dashed rounded-lg bg-secondary/30">
            <BarChart className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="font-semibold">No Data Available</p>
            <p className="text-sm text-muted-foreground">
              There are no trips logged for the selected period.
            </p>
          </div>
        )}
      </div>

      <h4 className="font-headline text-xl font-semibold mt-6 px-6">
        Detailed Trip Data
      </h4>
      <div className="max-h-[40vh] overflow-auto px-6">
        <Table>
          <TableCaption>Total of {filteredTrips.length} trips recorded.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Route</TableHead>
              <TableHead className="text-right">Distance (km)</TableHead>
              <TableHead className="text-right">Savings (kg CO₂)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTrips.map((trip) => (
              <TableRow key={trip.id}>
                <TableCell>{format(getDisplayDate(trip.tripDate), "PP")}</TableCell>
                <TableCell className="font-medium">{trip.routeName}</TableCell>
                <TableCell className="text-right">
                  {formatNumber(trip.distanceDriven, 0)}
                </TableCell>
                <TableCell className="text-right text-green-600 dark:text-green-400">
                  {formatNumber(trip.comparisonEmissions - trip.emissions)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="font-bold bg-secondary">
              <TableCell colSpan={2}>Totals</TableCell>
              <TableCell className="text-right">
                {formatNumber(totals.totalDistance, 0)}
              </TableCell>
              <TableCell className="text-right text-green-600 dark:text-green-400">
                {formatNumber(totals.totalSavings)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </>
  );

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">
            Sustainability Report
          </DialogTitle>
          <DialogDescription>
            Generate weekly, monthly, or overall reports. Download as PDF or
            Excel.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          defaultValue="all"
          onValueChange={setReportType}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all">All Trips</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
          </TabsList>
          <TabsContent value="all" className="mt-4">
            <ReportContent />
          </TabsContent>
          <TabsContent value="monthly" className="mt-4">
            <div className="flex gap-4 mb-4 px-6">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={y}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ReportContent />
          </TabsContent>
          <TabsContent value="weekly" className="mt-4">
            <div className="flex gap-4 mb-4 px-6">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={y}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Week" />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <SelectItem key={w} value={String(w)}>
                      Week {w}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ReportContent />
          </TabsContent>
        </Tabs>

        <DialogFooter className="pt-4 border-t">
          <Button onClick={handleDownloadPdf} variant="default">
            <FileText className="mr-2" />
            Download PDF
          </Button>
          <Button onClick={handleDownloadExcel} variant="outline">
            <FileDown className="mr-2" />
            Download Excel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    