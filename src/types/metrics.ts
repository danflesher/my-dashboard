export type Region = 'West' | 'Midwest' | 'South' | 'Northeast';

export type ServiceMode = 'Truckload' | 'LTL' | 'Intermodal' | 'Air';

/** One month x region x mode row from src/data/metrics.json. */
export interface MonthlyMetric {
  month: string; // e.g. "2026-01"
  region: Region;
  mode: ServiceMode;
  shipments: number;
  onTimeShipments: number;
  avgTransitDays: number;
}
