
export type EVModel = {
  id: string;
  name: string;
  energyConsumption: number; // in kWh/100km
};

export const evScooterModels: EVModel[] = [
  { id: "niu-nqi-gts", name: "Niu NQi GTS (Scooter)", energyConsumption: 2.3 },
  { id: "v moto-cp-x", name: "V Moto CPx (Scooter)", energyConsumption: 2.5 },
  { id: "gogoro-s2", name: "Gogoro S2 Adventure (Scooter)", energyConsumption: 2.1 },
  { id: "horwin-ek3", name: "Horwin EK3 (Scooter)", energyConsumption: 2.8 },
  { id: "super-soco-cpx", name: "Super Soco CPx (Scooter)", energyConsumption: 2.6 },
  { id: "silence-s01", name: "Silence S01 (Scooter)", energyConsumption: 2.7 },
  { id: "etron-pro", name: "Etron Pro (Scooter)", energyConsumption: 1.9 },
  { id: "ion-mobius", name: "ION Mobius (Scooter)", energyConsumption: 2.2 },
  { id: "ryde-scooter-x1", name: "Ryde Scooter X1 (Scooter)", energyConsumption: 2.0 },
  { id: "sing-e-swift", name: "Sing-E Swift (Scooter)", energyConsumption: 1.8 },
  { id: "merlion-volt", name: "Merlion Volt (Scooter)", energyConsumption: 2.4 },
  { id: "eco-go-dash", name: "EcoGo Dash (Scooter)", energyConsumption: 2.1 },
];

export const evVanModels: EVModel[] = [
  
    
    { "id": "opel-vivaro-e", "name": "Opel Vivaro-e (Van)", "energyConsumption": 23.3 },
    { "id": "maxus-e-deliver-3", "name": "Maxus e-Deliver 3 (Van)", "energyConsumption": 21.0 },
    { "id": "dfs-ec35", "name": "DFSK EC35 (Van)", "energyConsumption": 18.5 },
    { "id": "mercedes-benz-evito", "name": "Mercedes-Benz eVito (Van)", "energyConsumption": 26.8 },
    { "id": "citroen-e-berlingo", "name": "Citroën ë-Berlingo (Van)", "energyConsumption": 19.5 },
    { "id": "peugeot-e-partner", "name": "Peugeot e-Partner (Van)", "energyConsumption": 19.8 },
    { "id": "levc-vn5", "name": "LEVC VN5 (PHEV)", "energyConsumption": 11.7 },
    { "id": "kyc-v7", "name": "KYC V7", "energyConsumption": 23.5 },
    { "id": "higer-h5f", "name": "HIGER EV H5F Cargo Van", "energyConsumption": 23.63 },
    { "id": "farizon-super-van", "name": "Farizon Super Van", "energyConsumption": 23.5 },
    { "id": "byd-et3", "name": "BYD eT3", "energyConsumption": 17.9 }
  
  
];

export const getAllEVModels = (): EVModel[] => {
    return [...evScooterModels, ...evVanModels];
}
