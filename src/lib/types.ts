import { z } from "zod";
import { evModels } from "./ev-models";

export const vehicleTypes = ["EV", "Diesel"] as const;
export const vehicleTypeEnum = z.enum(vehicleTypes);
export type VehicleType = z.infer<typeof vehicleTypeEnum>;

const evModelIds = evModels.map(model => model.id) as [string, ...string[]];

export const evFormSchema = z.object({
  distanceDriven: z.coerce.number().positive({ message: "Distance must be a positive number." }),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
  evModel: z.enum(evModelIds),
  energyConsumption: z.coerce.number().positive(),
  batteryUsed: z.coerce.number().positive(),
});

export const dieselFormSchema = z.object({
  distanceDriven: z.coerce.number().positive({ message: "Distance must be a positive number." }),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
});

export type Trip = (z.infer<typeof evFormSchema> | z.infer<typeof dieselFormSchema>) & { 
  id: string;
  vehicleType: VehicleType;
};


export type TripWithEmissions = Trip & {
  emissions: number;
  comparisonEmissions: number;
};

export type AISuggestions = {
  suggestions: string[];
};
