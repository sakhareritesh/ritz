
"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { collection, writeBatch, doc } from "firebase/firestore";
import { useFirestore, useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { UploadCloud, FileDown, Loader2 } from "lucide-react";
import { calculateEmissions } from "@/lib/utils";
import { evModels } from "@/lib/ev-models";
import { vehicleTypeEnum } from "@/lib/types";
import { EV_ENERGY_CONSUMPTION } from "@/lib/constants";

export function BulkUploadCard() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{success: number, failed: number} | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || selectedFile.type === "text/csv") {
        setFile(selectedFile);
        setResults(null);
        setProgress(0);
      } else {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a .xlsx or .csv file.",
        });
      }
    }
  };

  const downloadTemplate = () => {
    const templateData = [
        {
            tripDate: 'YYYY-MM-DD',
            routeName: 'Downtown Route',
            vehicleType: 'EV or Diesel',
            distanceDriven: 55.5,
            evModel: 'niu-nqi-gts (if vehicleType is EV)',
            energyConsumption: '2.3 (optional, defaults for model if EV)',
            batteryUsed: '1.2 (optional, calculated if not provided for EV)'
        }
    ];
    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Trips");
    XLSX.writeFile(workbook, "EcoTrack_Trip_Template.xlsx");
  };

  const handleUpload = async () => {
    if (!file || !user) {
      toast({
        variant: "destructive",
        title: "Upload Error",
        description: !file ? "Please select a file to upload." : "You must be logged in to upload trips.",
      });
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setResults(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

        const batch = writeBatch(firestore);
        const tripsColRef = collection(firestore, `users/${user.uid}/trips`);
        
        let successCount = 0;
        let failedCount = 0;

        for (let i = 0; i < jsonData.length; i++) {
          const row = jsonData[i];
          
          try {
            const vehicleTypeParse = vehicleTypeEnum.safeParse(row.vehicleType);
            if (!vehicleTypeParse.success) {
                failedCount++;
                continue;
            }
            const vehicleType = vehicleTypeParse.data;

            let tripData: any = {
              userId: user.uid,
              tripDate: new Date(row.tripDate),
              routeName: String(row.routeName),
              distanceDriven: Number(row.distanceDriven),
              vehicleType: vehicleType,
            };

            if (vehicleType === 'EV') {
                const model = evModels.find(m => m.id === row.evModel);
                const energyConsumption = Number(row.energyConsumption) || model?.energyConsumption;
                if (!energyConsumption) {
                    failedCount++;
                    continue;
                }
                const batteryUsed = Number(row.batteryUsed) || (tripData.distanceDriven * energyConsumption) / 100;
                
                tripData = {
                    ...tripData,
                    evModel: row.evModel,
                    energyConsumption: energyConsumption,
                    batteryUsed: batteryUsed,
                    emissions: calculateEmissions(tripData.distanceDriven, 'EV', energyConsumption),
                    comparisonEmissions: calculateEmissions(tripData.distanceDriven, 'Diesel'),
                };
            } else { // Diesel
                tripData = {
                    ...tripData,
                    emissions: calculateEmissions(tripData.distanceDriven, 'Diesel'),
                    comparisonEmissions: calculateEmissions(tripData.distanceDriven, 'EV', EV_ENERGY_CONSUMPTION),
                };
            }

            // Basic validation
            if (!tripData.tripDate || isNaN(tripData.tripDate.getTime()) || !tripData.routeName || isNaN(tripData.distanceDriven) || tripData.distanceDriven <= 0) {
                 failedCount++;
                 continue;
            }

            const newDocRef = doc(collection(firestore, `users/${user.uid}/trips`));
            batch.set(newDocRef, tripData);
            successCount++;

          } catch (parseError) {
            failedCount++;
          } finally {
             setProgress(((i + 1) / jsonData.length) * 100);
          }
        }
        
        await batch.commit();

        setResults({ success: successCount, failed: failedCount });
        toast({
          title: "Upload Complete",
          description: `Successfully imported ${successCount} trips. Failed to import ${failedCount} trips.`,
        });

      } catch (error) {
        console.error("Error processing file:", error);
        toast({
          variant: "destructive",
          title: "Processing Error",
          description: "An unexpected error occurred while processing the file.",
        });
      } finally {
        setIsProcessing(false);
        setFile(null);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Bulk Trip Upload</CardTitle>
        <CardDescription>Upload an Excel (.xlsx) or .csv file to import multiple trips at once.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
            <Input id="file-upload" type="file" onChange={handleFileChange} accept=".xlsx, .csv" disabled={isProcessing}/>
             <Button variant="link" size="sm" className="p-0 h-auto" onClick={downloadTemplate}>
              <FileDown className="mr-2" />
              Download template
            </Button>
        </div>
        {isProcessing && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Processing... {Math.round(progress)}%</p>
            <Progress value={progress} />
          </div>
        )}
        {results && (
            <div className="text-sm">
                <p><span className="font-bold text-green-600">{results.success}</span> trips imported successfully.</p>
                <p><span className="font-bold text-red-600">{results.failed}</span> rows failed due to formatting errors.</p>
            </div>
        )}
      </CardContent>
      <CardContent>
        <Button onClick={handleUpload} disabled={!file || isProcessing} className="w-full">
          {isProcessing ? <Loader2 className="mr-2 animate-spin" /> : <UploadCloud className="mr-2" />}
          {isProcessing ? "Processing..." : "Upload and Process File"}
        </Button>
      </CardContent>
    </Card>
  );
}
