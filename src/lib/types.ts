import { z } from "zod";
import { evModels } from "./ev-models";

export const vehicleTypes = ["EV", "Diesel"] as const;
export const vehicleTypeEnum = z.enum(vehicleTypes);
export type VehicleType = z.infer<typeof vehicleTypeEnum>;

const evModelIds = evModels.map(model => model.id) as [string, ...string[]];

export const formSchema = z.object({
  vehicleType: vehicleTypeEnum,
  distanceDriven: z.coerce.number().positive({ message: "Distance must be a positive number." }),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
  evModel: z.enum(evModelIds).optional(),
  energyConsumption: z.coerce.number().optional(),
  batteryUsed: z.coerce.number().optional(),
}).refine(data => {
  if (data.vehicleType === 'EV') {
    return data.batteryUsed !== undefined && data.batteryUsed > 0 &&
           data.energyConsumption !== undefined && data.energyConsumption > 0 &&
           data.evModel !== undefined;
  }
  return true;
}, {
  message: "For EVs, model, energy consumption, and battery usage are required and must be positive.",
  path: ["batteryUsed"], 
});

export type Trip = z.infer<typeof formSchema> & { id: string };

export type TripWithEmissions = Trip & {
  emissions: number;
  comparisonEmissions: number;
};

export type AISuggestions = {
  suggestions: string[];
};
