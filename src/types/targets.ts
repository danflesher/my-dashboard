/** Business targets from src/data/targets.json. */
export interface Targets {
  /** Monthly shipment volume target for the whole business. */
  shipments: number;
  /** Target on-time delivery rate, e.g. 0.92 for 92%. */
  onTimeRate: number;
  /** Target average transit time in days (lower is better). */
  avgTransitDays: number;
  /** Maximum acceptable open exception count (lower is better). */
  openExceptions: number;
}
