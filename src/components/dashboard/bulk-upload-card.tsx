
"use client";

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { TripWithEmissions } from '@/lib/types';
import { FileUp, Loader2, CheckCircle, AlertTriangle, Download, FileDown, Eye } from 'lucide-react';
import { WelyftLogoIcon } from '../welyft-logo';
import { format } from 'date-fns';
import { formatNumber } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";

type BulkUploadCardProps = {
  onFileLoaded: (trips: TripWithEmissions[]) => void;
};

type ProcessedTrip = {
    serialNo: string;
    distance: number;
    co2Saved: number;
    date: Date;
    description: string;
}

export function BulkUploadCard({ onFileLoaded }: BulkUploadCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processedTrips, setProcessedTrips] = useState<ProcessedTrip[]>([]);
  const [totals, setTotals] = useState<{distance: number; co2Saved: number}>({distance: 0, co2Saved: 0});
  const pdfRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const handleDownloadSample = () => {
    const sampleData = [
      ['Date', 'Driver Name', 'Delivery ID', 'Job ID', 'Pickup Address', 'Dropoff Address', 'Distance', 'Action', 'Type of Job', 'Remarks'],
      ['2024-05-20', 'John Doe', 'D001', 'JOB-A01', '123 Main St, Singapore', '456 Elm St, Singapore', 55, 'Deliver', 'Standard', 'Fragile items'],
      ['2024-05-21', 'Jane Smith', 'D002', 'JOB-B02', '789 Oak Ave, Singapore', '101 Pine Ln, Singapore', 120, 'Pickup', 'Express', ''],
      ['2024-05-22', 'Peter Jones', 'D003', 'JOB-C03', '212 Maple Dr, Singapore', '313 Birch Rd, Singapore', 72.5, 'Deliver', 'Bulk', 'Requires forklift'],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
    
    worksheet['!cols'] = [
      { wch: 12 }, { wch: 15 }, { wch: 12 }, { wch: 12 }, 
      { wch: 30 }, { wch: 30 }, { wch: 10 }, { wch: 10 },
      { wch: 15 }, { wch: 25 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'TripData');
    XLSX.writeFile(workbook, 'EcoTrack_Sample_Sheet.xlsx');
  };

  const handleDownloadPdf = async () => {
    const input = pdfRef.current;
    if (!input) return;

    const canvas = await html2canvas(input, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = imgWidth / imgHeight;

    let width = pdfWidth - 20; // with some margin
    let height = width / ratio;
    
    if (height > pdfHeight - 20) { // check against height with margin
        height = pdfHeight - 20;
        width = height * ratio;
    }

    const x = (pdfWidth - width) / 2;
    const y = 10;

    pdf.addImage(imgData, 'PNG', x, y, width, height);
    pdf.save(`welyft-automated-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setFileName(file.name);
    setError(null);
    setProcessedTrips([]);
    setTotals({distance: 0, co2Saved: 0});

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      
      if (json.length < 2) {
        throw new Error("Spreadsheet is empty or contains only a header.");
      }

      const header = (json[0] || []).map(h => String(h).toLowerCase().trim().replace(/\(in km\)/g, '').trim());
      const requiredHeaders = ['delivery id', 'distance', 'date'];
      
      const missingHeaders = requiredHeaders.filter(h => !header.includes(h));
      if (missingHeaders.length > 0) {
        throw new Error(`Missing required columns: ${missingHeaders.join(', ')}.`);
      }

      const headerMap = header.reduce((acc, h, i) => ({ ...acc, [h]: i }), {} as Record<string, number>);

      let totalDistance = 0;
      let totalCo2Saved = 0;

      const tripsData = json.slice(1).map((row, index) => {
        try {
          const distance = parseFloat(row[headerMap['distance']]);
          // Assuming all uploaded vehicles are 'van' for emission calculation purposes
          const vehicleType = 'van';

          if (isNaN(distance) || distance <= 0) {
            return null;
          }

          // Assuming EV 'van' for calculation vs a standard diesel van.
          // You might need to adjust this logic if vehicle type is specified in the sheet.
          const evEmissions = distance * 0.412; // A generic EV van emission factor
          const dieselEmissions = distance * 2.68;
          const co2Saved = dieselEmissions - evEmissions;

          totalDistance += distance;
          totalCo2Saved += co2Saved;
          
          const dateValue = row[headerMap['date']];
          let tripDate: Date;
          if(typeof dateValue === 'number') {
            tripDate = new Date(Date.UTC(0, 0, dateValue -1));
          } else {
             tripDate = new Date(dateValue);
          }
          if (isNaN(tripDate.getTime())) throw new Error("Invalid date");

          return {
            serialNo: String(row[headerMap['delivery id']]),
            distance: distance,
            co2Saved: co2Saved,
            date: tripDate,
            description: String(row[headerMap['job id']] || `Trip ${row[headerMap['delivery id']]}`),
          };
        } catch (e: any) {
          console.warn(`Skipping row ${index + 2}: ${e.message}`);
          return null; // Skip rows with errors
        }
      }).filter(Boolean) as ProcessedTrip[];
      
      setProcessedTrips(tripsData);
      setTotals({ distance: totalDistance, co2Saved: totalCo2Saved });

      toast({
        title: 'File Processed Successfully',
        description: `${tripsData.length} trips loaded for PDF report generation.`,
      });
    } catch (e: any) {
      setError(e.message);
      setFileName(null);
      toast({
        title: 'Error Processing File',
        description: e.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      event.target.value = '';
    }
  };

  const getReportDateRange = () => {
    if (processedTrips.length === 0) return 'N/A';
    const dates = processedTrips.map(t => t.date);
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    return `${format(minDate, 'MMMM d, yyyy')} - ${format(maxDate, 'MMMM d, yyyy')}`;
  }

  const ReportPreviewContent = () => (
    <div
        style={{
          width: '800px',
          padding: '40px',
          fontFamily: 'sans-serif',
          color: '#000',
          backgroundColor: '#fff',
        }}
        ref={pdfRef}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderBottom: '1px solid #eee', paddingBottom: '20px' }}>
          <WelyftLogoIcon className="h-12 w-24" />
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', margin: 0 }}>Automated Report</h1>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#555', padding: '20px 0' }}>
          <span>{getReportDateRange()}</span>
          <span>Vehicles: {processedTrips.length}</span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead style={{color: '#555'}}>A-B</TableHead>
              <TableHead style={{color: '#555'}}>Date</TableHead>
              <TableHead style={{color: '#555'}}>Distance</TableHead>
              <TableHead style={{color: '#555', textAlign:'right'}}>CO₂ Savings</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {processedTrips.map((trip, index) => (
              <TableRow key={index}>
                <TableCell style={{fontWeight: 'bold', color: '#007bff'}}>{trip.serialNo}</TableCell>
                <TableCell>{format(trip.date, 'MMM dd, yyyy')}</TableCell>
                <TableCell>{formatNumber(trip.distance, 0)} km</TableCell>
                <TableCell style={{fontWeight: 'bold', color: '#28a745', textAlign:'right'}}>{formatNumber(trip.co2Saved, 2)} kg</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '40px', textAlign: 'center' }}>
            <div style={{position: 'relative', width: '200px', height: '200px'}}>
                <div style={{position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center'}}>
                    <div style={{fontSize: '16px', color: '#555'}}>Total Distance</div>
                    <div style={{fontSize: '28px', fontWeight: 'bold'}}>{formatNumber(totals.distance, 0)} km</div>
                </div>
                 <svg width="200" height="200" viewBox="0 0 36 36" style={{position: 'absolute', top: 0, left: 0}}>
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#f0f0f0" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#ffc107" strokeWidth="3" strokeDasharray="75, 100" strokeDashoffset="-15" />
                </svg>
            </div>

             <div style={{position: 'relative', width: '200px', height: '200px'}}>
                <div style={{position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center'}}>
                    <div style={{fontSize: '16px', color: '#555'}}>Total CO₂ Savings</div>
                    <div style={{fontSize: '28px', fontWeight: 'bold'}}>{formatNumber(totals.co2Saved, 1)} kg</div>
                </div>
                 <svg width="200" height="200" viewBox="0 0 36 36" style={{position: 'absolute', top: 0, left: 0}}>
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#e9ecef" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#008080" strokeWidth="3" strokeDasharray="80, 100" strokeDashoffset="0" />
                </svg>
            </div>
        </div>

        <div style={{ marginTop: '40px', backgroundColor: '#004d40', color: '#fff', padding: '20px', textAlign: 'center', borderRadius: '8px' }}>
            <div style={{fontSize: '18px', textTransform: 'uppercase'}}>Cumulative CO₂ Savings</div>
            <div style={{fontSize: '36px', fontWeight: 'bold', marginTop: '8px'}}>{formatNumber(totals.co2Saved, 1)} kg</div>
        </div>
      </div>
  );

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="font-headline text-2xl">Trip Analyzer & Report Generator</CardTitle>
          <Button variant="outline" size="sm" onClick={handleDownloadSample}>
            <Download className="mr-2 h-4 w-4" />
            Sample Sheet
          </Button>
        </div>
        <CardDescription>
          Upload an Excel file to calculate CO₂ savings and generate a PDF report.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className="flex h-32 w-full items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span>Processing...</span>
            </div>
          ) : fileName && processedTrips.length > 0 ? (
             <div className="flex flex-col items-center gap-2 text-green-600">
                <CheckCircle className="h-8 w-8" />
                <span className="font-medium">{fileName}</span>
                <span>Ready for report generation.</span>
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

        {processedTrips.length > 0 && !isLoading && (
          <Dialog>
            <DialogTrigger asChild>
              <Button className="w-full">
                <Eye className="mr-2 h-4 w-4" />
                Preview PDF Report
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl p-0">
               <div className="p-6">
                <DialogHeader>
                    <DialogTitle>Report Preview</DialogTitle>
                    <DialogDescription>
                        Review the generated report below. Click "Download" to save it as a PDF.
                    </DialogDescription>
                </DialogHeader>
              </div>
              <div className="max-h-[70vh] overflow-y-auto bg-gray-100 p-8">
                  <div className='flex justify-center'>
                      <ReportPreviewContent />
                  </div>
              </div>
               <DialogFooter className="p-6 border-t">
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button onClick={handleDownloadPdf}>
                    <FileDown className="mr-2 h-4 w-4" />
                    Download PDF
                  </Button>
                </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}

    
