import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { DIESEL_EFFICIENCY, DIESEL_EMISSION_FACTOR, EV_ENERGY_CONSUMPTION, GRID_EMISSION_FACTOR } from "./constants";
import type { Trip, VehicleType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Calculates the estimated CO₂ emissions for a trip.
 * 
 * @param distance The distance of the trip in kilometers.
 * @param vehicleType The type of vehicle used ('EV' or 'Diesel').
 * @returns The estimated emissions in kilograms of CO₂.
 * 
 * For Electric Vehicles (EVs), the calculation is:
 * (distance / 100) * EV_ENERGY_CONSUMPTION * GRID_EMISSION_FACTOR
 * This formula estimates the total energy consumed and multiplies it by the grid's carbon intensity.
 * 
 * For Diesel vehicles, the calculation is:
 * (distance / DIESEL_EFFICIENCY) * DIESEL_EMISSION_FACTOR
 * This formula calculates the liters of fuel consumed and multiplies it by the emissions per liter of diesel.
 */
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
