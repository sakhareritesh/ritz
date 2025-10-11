
"use client";

import { useMemo, useRef } from "react";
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

const getDisplayDate = (dateValue: Date | Timestamp) => {
  if (dateValue instanceof Timestamp) return dateValue.toDate();
  if (dateValue instanceof Date) return dateValue;
  // Fallback for string dates that might appear from bulk uploads before they are fully processed
  const d = new Date(dateValue);
  if (!isNaN(d.getTime())) return d;
  // Return a placeholder for invalid dates
  return new Date(); 
};

export function ReportDialog({ children, trips }: ReportDialogProps) {

  const handleDownloadExcel = () => {
    const reportData = trips.map((trip) => ({
      "Date": format(getDisplayDate(trip.tripDate), "yyyy-MM-dd"),
      "Route": trip.routeName,
      "Vehicle Type": trip.vehicleType,
      "Distance (km)": formatNumber(trip.distanceDriven, 2),
      "Emissions (kg CO2)": formatNumber(trip.emissions, 2),
      "Comparison Emissions (kg CO2)": formatNumber(trip.comparisonEmissions, 2),
      "Savings (kg CO2)": formatNumber(trip.totalCO2Savings, 2),
      "EV Model": trip.vehicleType === 'EV' ? trip.evModel : 'N/A',
      "Energy Consumption (kWh/100km)": trip.vehicleType === 'EV' ? trip.energyConsumption : 'N/A',
      "Battery Used (kWh)": trip.vehicleType === 'EV' ? trip.batteryUsed : 'N/A',
    }));

    const worksheet = XLSX.utils.json_to_sheet(reportData);

    worksheet["!cols"] = [
      { wch: 12 }, { wch: 25 }, { wch: 15 }, { wch: 15 }, 
      { wch: 20 }, { wch: 25 }, { wch: 20 },
      { wch: 20 }, { wch: 30 }, { wch: 20 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "All Trips Report");
    XLSX.writeFile(workbook, "EcoTrack_All_Trips_Report.xlsx");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">
            All Trips Report
          </DialogTitle>
          <DialogDescription>
            Here is a table of all your recorded trip data. You can export it to Excel.
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-[60vh] overflow-auto">
          <Table>
            <TableCaption>A list of all your recorded trips.</TableCaption>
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
                  <TableCell className="text-right">
                    {formatNumber(trip.distanceDriven, 0)}
                  </TableCell>
                   <TableCell className="text-right">
                    {formatNumber(trip.emissions)}
                  </TableCell>
                  <TableCell className="text-right text-green-600 dark:text-green-400">
                    {formatNumber(trip.totalCO2Savings)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <DialogFooter className="pt-4 border-t">
          <Button onClick={handleDownloadExcel} variant="default" disabled={trips.length === 0}>
            <FileDown className="mr-2" />
            Export to Excel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
