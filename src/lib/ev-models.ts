export type EVModel = {
  id: string;
  name: string;
  energyConsumption: number; // in kWh/100km
};

export const evModels: EVModel[] = [
  { id: "niu-nqi-gts", name: "Niu NQi GTS", energyConsumption: 2.3 },
  { id: "v moto-cp-x", name: "V Moto CPx", energyConsumption: 2.5 },
  { id: "gogoro-s2", name: "Gogoro S2 Adventure", energyConsumption: 2.1 },
  { id: "horwin-ek3", name: "Horwin EK3", energyConsumption: 2.8 },
  { id: "super-soco-cpx", name: "Super Soco CPx", energyConsumption: 2.6 },
  { id: "silence-s01", name: "Silence S01", energyConsumption: 2.7 },
  { id: "etron-pro", name: "Etron Pro", energyConsumption: 1.9 },
  { id: "ion-mobius", name: "ION Mobius", energyConsumption: 2.2 },
  { id: "ryde-scooter-x1", name: "Ryde Scooter X1", energyConsumption: 2.0 },
  { id: "sing-e-swift", name: "Sing-E Swift", energyConsumption: 1.8 },
  { id: "merlion-volt", name: "Merlion Volt", energyConsumption: 2.4 },
  { id: "eco-go-dash", name: "EcoGo Dash", energyConsumption: 2.1 },
  { id: "zeta-city-pro", name: "Zeta City Pro", energyConsumption: 2.9 },
  { id: "ampere-zeal", name: "Ampere Zeal", energyConsumption: 2.5 },
  { id: "revolt-rv400", name: "Revolt RV400", energyConsumption: 3.0 },
];
