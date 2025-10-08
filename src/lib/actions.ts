"use server";

import { optimizeRoutesAndReduceEmissions, type OptimizeRoutesAndReduceEmissionsInput, type OptimizeRoutesAndReduceEmissionsOutput } from "@/ai/flows/optimize-routes-and-reduce-emissions";
import { format } from "date-fns";

type ServerActionInput = Omit<OptimizeRoutesAndReduceEmissionsInput, 'tripDate'> & {
  tripDate: Date;
}

export async function getAISuggestions(input: ServerActionInput): Promise<OptimizeRoutesAndReduceEmissionsOutput> {
  try {
    const formattedInput = {
      ...input,
      tripDate: format(input.tripDate, "yyyy-MM-dd"),
    };
    const output = await optimizeRoutesAndReduceEmissions(formattedInput);
    return output;
  } catch (error) {
    console.error("Error getting AI suggestions:", error);
    return { suggestions: ["An error occurred while fetching AI suggestions. Please try again later."] };
  }
}
