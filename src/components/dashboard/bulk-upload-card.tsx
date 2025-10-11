
"use client";

import { useState } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { TripWithEmissions, VehicleType } from '@/lib/types';
import { calculateEmissions, formatNumber } from '@/lib/utils';
import { FileUp, Loader2, CheckCircle, AlertTriangle, Download } from 'lucide-react';
import { EV_ENERGY_CONSUMPTION } from '@/lib/constants';

type BulkUploadCardProps = {
  onFileLoaded: (trips: TripWithEmissions[]) => void;
};

// Define expected headers for validation
const EXPECTED_HEADERS = ['date', 'route', 'vehicle', 'distance'];

export function BulkUploadCard({ onFileLoaded }: BulkUploadCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleDownloadSample = () => {
    const sampleData = [
      ['Date', 'Route', 'Vehicle', 'Distance'],
      ['2024-05-20', 'Downtown Core', 'EV', 55],
      ['2024-05-21', 'Jurong Industrial', 'Diesel', 120],
      ['2024-05-22', 'East Coast Loop', 'EV', 72.5],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
    
    // Set column widths for better readability
    worksheet['!cols'] = [
      { wch: 15 }, // Date
      { wch: 20 }, // Route
      { wch: 10 }, // Vehicle
      { wch: 10 }, // Distance
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'TripData');
    XLSX.writeFile(workbook, 'EcoTrack_Sample_Sheet.xlsx');
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setFileName(file.name);
    setError(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      
      if (json.length < 2) {
        throw new Error("Spreadsheet is empty or contains only a header.");
      }

      const header = (json[0] || []).map(h => String(h).toLowerCase().trim());
      const missingHeaders = EXPECTED_HEADERS.filter(h => !header.includes(h));
      if (missingHeaders.length > 0) {
        throw new Error(`Missing required columns: ${missingHeaders.join(', ')}. Expected headers are Date, Route, Vehicle, and Distance.`);
      }

      const headerMap = header.reduce((acc, h, i) => ({ ...acc, [h]: i }), {} as Record<string, number>);

      const tripsData = json.slice(1).map((row, index) => {
        try {
          const dateValue = row[headerMap['date']];
          let tripDate: Date;

          if(typeof dateValue === 'number') { // Excel date serial number
            tripDate = XLSX.SSF.parse_date_code(dateValue).t === 1 
              ? new Date(Date.UTC(0,0, dateValue - 1)) // Date only
              : new Date(XLSX.SSF.format('m/d/yy hh:mm:ss', dateValue)); // Datetime
          } else if (typeof dateValue === 'string') {
            tripDate = new Date(dateValue);
          } else {
             throw new Error("Invalid date format.");
          }

          if (isNaN(tripDate.getTime())) {
             throw new Error("Invalid date format.");
          }

          const vehicleType = String(row[headerMap['vehicle']]).trim() as VehicleType;
          if (vehicleType !== 'EV' && vehicleType !== 'Diesel') {
            throw new Error(`Invalid vehicle type '${vehicleType}'. Must be 'EV' or 'Diesel'.`);
          }

          const distanceDriven = parseFloat(row[headerMap['distance']]);
          if (isNaN(distanceDriven) || distanceDriven <= 0) {
            throw new Error('Distance must be a positive number.');
          }

          const emissions = calculateEmissions(distanceDriven, vehicleType, EV_ENERGY_CONSUMPTION);
          const comparisonEmissions = calculateEmissions(distanceDriven, vehicleType === 'EV' ? 'Diesel' : 'EV', EV_ENERGY_CONSUMPTION);
          const totalCO2Savings = comparisonEmissions - emissions;
          
          return {
            id: `bulk-${index}-${new Date().getTime()}`, // semi-unique id
            tripDate,
            routeName: String(row[headerMap['route']]),
            vehicleType,
            distanceDriven,
            emissions,
            comparisonEmissions,
            totalCO2Savings,
            // Add dummy values for other required Trip fields
            userId: 'bulk-upload-user',
          } as TripWithEmissions;
        } catch (e: any) {
          throw new Error(`Error processing row ${index + 2}: ${e.message}`);
        }
      });

      onFileLoaded(tripsData);

      toast({
        title: 'File Processed Successfully',
        description: `${tripsData.length} trips loaded for analysis.`,
        variant: 'default',
      });
    } catch (e: any) {
      setError(e.message);
      setFileName(null); // Clear file name on error
      toast({
        title: 'Error Processing File',
        description: e.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      // Reset the input so the same file can be uploaded again
      event.target.value = '';
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="font-headline text-2xl">Bulk Trip Upload</CardTitle>
          <Button variant="outline" size="sm" onClick={handleDownloadSample}>
            <Download className="mr-2 h-4 w-4" />
            Sample Sheet
          </Button>
        </div>
        <CardDescription>
          Upload an Excel or CSV file with your trip data. The file must contain columns for 'Date', 'Route', 'Vehicle' (EV/Diesel), and 'Distance' (km).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className="flex h-32 w-full items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span>Processing...</span>
            </div>
          ) : fileName ? (
             <div className="flex flex-col items-center gap-2 text-green-600">
                <CheckCircle className="h-8 w-8" />
                <span className="font-medium">{fileName}</span>
                <span>Ready for analysis.</span>
            </div>
          ) : (
            <label htmlFor="file-upload" className="cursor-pointer space-y-2">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <FileUp className="h-8 w-8" />
                <span className="font-medium">Click to upload or drag and drop</span>
                <span className="text-xs">XLSX, XLS, or CSV</span>
              </div>
            </label>
          )}
          <Input id="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept=".xlsx, .xls, .csv" disabled={isLoading} />
        </div>
        {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />
                <span>{error}</span>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
