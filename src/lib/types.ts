
import { z } from "zod";
import { getAllEVModels } from "./ev-models";
import { Timestamp } from "firebase/firestore";

export const vehicleTypes = ["EV", "Diesel"] as const;
export const vehicleTypeEnum = z.enum(vehicleTypes);
export type VehicleType = z.infer<typeof vehicleTypeEnum>;

const allEVModels = getAllEVModels();
const evModelIds = allEVModels.map(model => model.id) as [string, ...string[]];

// Base schema for dates, accepting JS Date or Firestore Timestamp
const createdAtSchema = z.union([z.instanceof(Date), z.instanceof(Timestamp)]);

export const evFormSchema = z.object({
  distanceDriven: z.union([z.string(), z.number()]).pipe(z.coerce.number().positive({ message: "Distance must be a positive number." })),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
  evModel: z.enum(evModelIds, { required_error: "Please select an EV model." }),
  energyConsumption: z.coerce.number().positive(),
  batteryUsed: z.union([z.string(), z.number()]).pipe(z.coerce.number().positive()),
});

export const dieselFormSchema = z.object({
  distanceDriven: z.union([z.string(), z.number()]).pipe(z.coerce.number().positive({ message: "Distance must be a positive number." })),
  routeName: z.string().min(3, { message: "Route name must be at least 3 characters." }),
  tripDate: z.date({ required_error: "A date for the trip is required." }),
});

// This is the shape of the data stored in Firestore
export const tripSchemaFirestore = z.intersection(
    z.object({
        id: z.string().optional(), // ID is added later
        userId: z.string(),
        clientId: z.string(), // Added clientId
        vehicleType: vehicleTypeEnum,
        tripDate: createdAtSchema, // To handle Firestore Timestamps
        routeName: z.string(),
        distanceDriven: z.coerce.number().positive(),
        totalCO2Savings: z.number(),
        createdAt: createdAtSchema.optional(),
    }),
    z.discriminatedUnion("vehicleType", [
        evFormSchema.extend({
            vehicleType: z.literal("EV"),
            batteryUsed: z.coerce.number().positive(),
        }),
        dieselFormSchema.extend({
            vehicleType: z.literal("Diesel"),
        })
    ])
);

// This is the shape of the data used in the application components
export type Trip = z.infer<typeof tripSchemaFirestore> & {
    id: string; // ID is guaranteed in the app
    tripDate: Date | Timestamp;
    createdAt?: Date | Timestamp;
};

export type TripWithEmissions = Trip & {
  emissions: number;
  comparisonEmissions: number;
};

export type AISuggestions = {
  suggestions: string[];
};


// New Client and User types
export const userRoleSchema = z.enum(["admin", "user"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const clientSchema = z.object({
  id: z.string(),
  name: z.string().min(2, { message: "Client name must be at least 2 characters." }),
});
export type Client = z.infer<typeof clientSchema>;

export const userProfileSchema = z.object({
  uid: z.string(),
  email: z.string().email(),
  displayName: z.string(),
  role: userRoleSchema,
  clientId: z.string(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

export const signUpSchema = z.object({
  organizationName: z.string().min(2, "Organization name is required"),
  displayName: z.string().min(2, "Your name is required"),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type SignUpData = z.infer<typeof signUpSchema>;
