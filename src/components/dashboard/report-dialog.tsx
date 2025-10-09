
"use client";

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
import { Button } from "@/components/ui/button";
import type { TripWithEmissions } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { format } from "date-fns";
import { Timestamp } from "firebase/firestore";
import * as XLSX from "xlsx";
import { FileDown } from "lucide-react";

type ReportDialogProps = {
  children: React.ReactNode;
  trips: TripWithEmissions[];
};

export function ReportDialog({ children, trips }: ReportDialogProps) {
  const totals = trips.reduce(
    (acc, trip) => {
      acc.totalDistance += trip.distanceDriven;
      acc.totalEmissions += trip.emissions;
      acc.totalComparisonEmissions += trip.comparisonEmissions;
      return acc;
    },
    { totalDistance: 0, totalEmissions: 0, totalComparisonEmissions: 0 }
  );

  const totalSavings = totals.totalComparisonEmissions - totals.totalEmissions;

  const getDisplayDate = (dateValue: Date | Timestamp) => {
    if (dateValue instanceof Timestamp) {
      return dateValue.toDate();
    }
    return dateValue;
  }

  const handleDownload = () => {
    const reportData = trips.map(trip => ({
        'Date': format(getDisplayDate(trip.tripDate), "yyyy-MM-dd"),
        'Route': trip.routeName,
        'Vehicle': trip.vehicleType,
        'Distance (km)': trip.distanceDriven,
        'Emissions (kg CO2)': trip.emissions,
        'Savings (kg CO2)': trip.comparisonEmissions - trip.emissions,
    }));

    const summaryData = [
        {}, // Blank row for spacing
        { 'Date': 'TOTALS' },
        { 'Date': 'Total Distance (km)', 'Route': formatNumber(totals.totalDistance, 0) },
        { 'Date': 'Total Emissions (kg CO2)', 'Route': formatNumber(totals.totalEmissions) },
        { 'Date': 'Total Savings (kg CO2)', 'Route': formatNumber(totalSavings) },
    ];

    const worksheet = XLSX.utils.json_to_sheet(reportData);
    XLSX.utils.sheet_add_json(worksheet, summaryData, { origin: -1, skipHeader: true });

    // Set column widths
    worksheet['!cols'] = [
        { wch: 12 }, // Date
        { wch: 25 }, // Route
        { wch: 10 }, // Vehicle
        { wch: 15 }, // Distance
        { wch: 20 }, // Emissions
        { wch: 20 }, // Savings
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sustainability Report");

    XLSX.writeFile(workbook, "EcoTrack_Sustainability_Report.xlsx");
  };


  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">Sustainability Report</DialogTitle>
          <DialogDescription>
            A summary of all logged trips and total emission savings.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-auto">
          <Table>
            <TableCaption>
              Total of {trips.length} trips recorded.
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead className="text-right">Distance (km)</TableHead>
                <TableHead className="text-right">Emissions (kg CO₂)</TableHead>
                <TableHead className="text-right">Savings (kg CO₂)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trips.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell>{format(getDisplayDate(trip.tripDate), "PP")}</TableCell>
                  <TableCell className="font-medium">{trip.routeName}</TableCell>
                  <TableCell>{trip.vehicleType}</TableCell>
                  <TableCell className="text-right">{formatNumber(trip.distanceDriven, 0)}</TableCell>
                  <TableCell className="text-right">{formatNumber(trip.emissions)}</TableCell>
                  <TableCell className="text-right text-green-600 dark:text-green-400">
                    {formatNumber(trip.comparisonEmissions - trip.emissions)}
                  </TableCell>
                </TableRow>
              ))}
               <TableRow className="font-bold bg-secondary">
                  <TableCell colSpan={3}>Totals</TableCell>
                  <TableCell className="text-right">{formatNumber(totals.totalDistance, 0)}</TableCell>
                  <TableCell className="text-right">{formatNumber(totals.totalEmissions)}</TableCell>
                  <TableCell className="text-right text-green-600 dark:text-green-400">
                    {formatNumber(totalSavings)}
                  </TableCell>
                </TableRow>
            </TableBody>
          </Table>
        </div>
        <DialogFooter>
            <Button onClick={handleDownload} variant="outline">
              <FileDown className="mr-2" />
              Download Excel
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
