
import { z } from "zod";
import { evModels } from "./ev-models";
import { Timestamp } from "firebase/firestore";

export const vehicleTypes = ["EV", "Diesel"] as const;
export const vehicleTypeEnum = z.enum(vehicleTypes);
export type VehicleType = z.infer<typeof vehicleTypeEnum>;

const evModelIds = evModels.map(model => model.id) as [string, ...string[]];

const tripDateSchema = z.union([z.instanceof(Date), z.instanceof(Timestamp)])
  .transform(val => val instanceof Timestamp ? val.toDate() : val);

export const evFormSchema = z.object({
  distanceDriven: z.coerce.number().positive({ message: "Distance must be a positive number." }).optional().nullable(),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
  evModel: z.enum(evModelIds),
  energyConsumption: z.coerce.number().positive(),
  batteryUsed: z.coerce.number().positive().optional().nullable(),
});

export const dieselFormSchema = z.object({
  distanceDriven: z.coerce.number().positive({ message: "Distance must be a positive number." }),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
});

// This is the shape of the data stored in Firestore
export const tripSchemaFirestore = z.intersection(
    z.union([
        evFormSchema.extend({
            distanceDriven: z.coerce.number().positive(),
            batteryUsed: z.coerce.number().positive(),
        }),
        dieselFormSchema
    ]),
    z.object({
        id: z.string().optional(), // ID is added by Firestore
        userId: z.string(),
        vehicleType: vehicleTypeEnum,
        tripDate: tripDateSchema, // To handle Firestore Timestamps
    })
);

// This is the shape of the data used in the application components
export type Trip = z.infer<typeof tripSchemaFirestore> & {
    id: string; // ID is guaranteed in the app
};

export type TripWithEmissions = Trip & {
  emissions: number;
  comparisonEmissions: number;
};

export type AISuggestions = {
  suggestions: string[];
};
