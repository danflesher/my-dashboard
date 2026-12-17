import type { ServiceMode } from './metrics';

/** Business targets from src/data/targets.json. */
export interface Targets {
  /** Target on-time delivery rate, e.g. 0.92 for 92%. */
  onTimeRate: number;
  /** Overall target average transit time in days, used when "All modes" is selected. */
  avgTransitDays: number;
  /** Mode-specific transit time targets in days (lower is better), used when a single mode is selected. */
  avgTransitDaysByMode: Record<ServiceMode, number>;
  /** Maximum acceptable count of exceptions open 7+ days (lower is better). */
  maxAgedExceptions: number;
}
