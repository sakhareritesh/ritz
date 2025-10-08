import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { DIESEL_EFFICIENCY, DIESEL_EMISSION_FACTOR, EV_ENERGY_CONSUMPTION, GRID_EMISSION_FACTOR } from "./constants";
import type { Trip, VehicleType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function calculateEmissions(distance: number, vehicleType: VehicleType): number {
  if (vehicleType === 'EV') {
    // Emissions = (Distance / 100km) * EV_Energy_Consumption_per_100km * Grid_Emission_Factor
    return (distance / 100) * EV_ENERGY_CONSUMPTION * GRID_EMISSION_FACTOR;
  } else { // Diesel
    // Emissions = (Distance / Diesel_Efficiency_in_km/l) * Diesel_Emission_Factor_in_kg/l
    return (distance / DIESEL_EFFICIENCY) * DIESEL_EMISSION_FACTOR;
  }
}

export function formatNumber(num: number, precision: number = 2): string {
    return num.toLocaleString(undefined, {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    });
}
