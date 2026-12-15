import type { Region, ServiceMode } from './metrics';

export type ExceptionType =
  | 'Weather'
  | 'Customs Hold'
  | 'Carrier Delay'
  | 'Damage'
  | 'Address Issue'
  | 'Documentation';

export type ExceptionSeverity = 'High' | 'Medium' | 'Low';

export type ExceptionStatus = 'Open' | 'In Progress' | 'Escalated';

/** One open exception record from src/data/exceptions.json. */
export interface ExceptionRecord {
  id: string; // e.g. "EX-1042"
  shipmentId: string;
  type: ExceptionType;
  severity: ExceptionSeverity;
  status: ExceptionStatus;
  region: Region;
  mode: ServiceMode;
  openedDate: string; // ISO date, e.g. "2026-11-20"
  ageDays: number;
  owner: string; // fake first name + last initial, e.g. "Dana R."
  customer: string; // fake company name
}
