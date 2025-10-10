import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { DIESEL_EFFICIENCY, DIESEL_EMISSION_FACTOR, GRID_EMISSION_FACTOR, EV_ENERGY_CONSUMPTION } from "./constants";
import type { VehicleType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Calculates the estimated CO₂ emissions for a trip.
 * @param distance The distance of the trip in kilometers.
 * @param vehicleType The type of vehicle used ('EV' or 'Diesel').
 * @param energyConsumption Optional: The EV's energy consumption in kWh/100km. If not provided, a default is used.
 * @returns The estimated emissions in kilograms of CO₂.
 *
 * For Electric Vehicles (EVs), the calculation is:
 * (distance / 100) * energyConsumption * GRID_EMISSION_FACTOR
 * This formula estimates the total energy consumed and multiplies it by the grid's carbon intensity.
 *
 * For Diesel vehicles, the calculation is:
 * (distance / DIESEL_EFFICIENCY) * DIESEL_EMISSION_FACTOR
 * This formula calculates the liters of fuel consumed and multiplies it by the emissions per liter of diesel.
 */
export function calculateEmissions(distance: number, vehicleType: VehicleType, energyConsumption?: number): number {
  if (vehicleType === 'EV') {
    const consumption = energyConsumption ?? EV_ENERGY_CONSUMPTION;
    if (!consumption) {
      throw new Error("Energy consumption must be provided or defined as a default for EV emission calculations.");
    }
    // Emissions = (Distance / 100km) * EV_Energy_Consumption_per_100km * Grid_Emission_Factor
    return (distance / 100) * consumption * GRID_EMISSION_FACTOR;
  } else { // Diesel
    // Emissions = (Distance / Diesel_Efficiency_in_km/l) * Diesel_Emission_Factor_in_kg/l
    return (distance / DIESEL_EFFICIENCY) * DIESEL_EMISSION_FACTOR;
  }
}


export function formatNumber(num: number, precision: number = 2): string {
    if (num === null || num === undefined) return "0.00";
    return num.toLocaleString(undefined, {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    });
}
