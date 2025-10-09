
import { Button } from "@/components/ui/button";
import { ReportDialog } from "@/components/dashboard/report-dialog";
import type { TripWithEmissions } from "@/lib/types";
import { FileText } from "lucide-react";

type AppFooterProps = {
  trips: TripWithEmissions[];
};

export function AppFooter({ trips }: AppFooterProps) {
  return (
    <footer className="flex items-center justify-between border-t bg-background px-4 py-3 md:px-6">
      <p className="text-sm text-muted-foreground">
        &copy; 2025 welyft analyzer
      </p>
      {trips.length > 0 && (
        <div className="flex items-center gap-2">
            <ReportDialog trips={trips}>
              <Button variant="outline" size="sm">
                <FileText className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </ReportDialog>
        </div>
      )}
    </footer>
  );
}
