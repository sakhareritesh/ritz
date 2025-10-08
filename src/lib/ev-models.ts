export type EVModel = {
  id: string;
  name: string;
  energyConsumption: number; // in kWh/100km
};

export const evModels: EVModel[] = [
  { id: "tesla-model-3-lr", name: "Tesla Model 3 Long Range", energyConsumption: 16.0 },
  { id: "ford-mustang-mach-e-er", name: "Ford Mustang Mach-E Extended Range", energyConsumption: 18.1 },
  { id: "hyundai-ioniq-5-lr", name: "Hyundai Ioniq 5 Long Range", energyConsumption: 16.8 },
  { id: "vw-id4-pro", name: "Volkswagen ID.4 Pro", energyConsumption: 17.7 },
  { id: "generic-van", name: "Generic Electric Van", energyConsumption: 25.0 },
  { id: "generic-truck", name: "Generic Electric Truck", energyConsumption: 30.0 },
];
