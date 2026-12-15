// Shared filter state and derived KPI calculations for the dashboard.
// Every component reads from this single composable so the time filter stays
// in sync everywhere. V2 will extend the same `filters` state with region
// and mode without changing this module's shape.
import { computed, ref } from 'vue'
import { mdiArrowDownBold, mdiArrowUpBold, mdiEqual } from '@mdi/js'
import metricsData from '../data/metrics.json'
import targetsData from '../data/targets.json'
import exceptionsData from '../data/exceptions.json'
import type { ExceptionRecord, MonthlyMetric, Targets } from '../types'

const metrics = metricsData as MonthlyMetric[]
const targets = targetsData as Targets
const exceptions = exceptionsData as ExceptionRecord[]

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const ALL_MONTHS = Array.from(new Set(metrics.map((m) => m.month))).sort()

export interface MonthOption {
  value: string | null
  title: string
}

export type KpiStatus = 'on-target' | 'good' | 'bad'

export interface KpiStat {
  key: string
  label: string
  value: number
  displayValue: string
  target: number
  targetDisplay: string
  deltaDisplay: string
  status: KpiStatus
  statusLabel: string
  /** mdi icon name representing the numeric direction of the delta (not good/bad). */
  icon: string
}

export interface MonthlyVolumePoint {
  month: string
  label: string
  shipments: number
  onTimeRate: number
  isHighlighted: boolean
}

export interface ExceptionTypeCount {
  type: string
  count: number
}

// Module-scoped state so every component importing this composable shares it.
const selectedMonth = ref<string | null>(null)

function monthLabel(month: string): string {
  const index = Number(month.slice(5, 7)) - 1
  return MONTH_NAMES[index] ?? month
}

const monthOptions = computed<MonthOption[]>(() => [
  { value: null, title: 'All of 2026' },
  ...ALL_MONTHS.map((month) => ({ value: month, title: monthLabel(month) })),
])

function rowsForMonth(month: string | null): MonthlyMetric[] {
  return month === null ? metrics : metrics.filter((row) => row.month === month)
}

function sum(rows: MonthlyMetric[], key: 'shipments' | 'onTimeShipments'): number {
  return rows.reduce((total, row) => total + row[key], 0)
}

/** Shipments-weighted average transit days across the given rows. */
function weightedAvgTransitDays(rows: MonthlyMetric[]): number {
  const totalShipments = sum(rows, 'shipments')
  if (totalShipments === 0) return 0
  const weighted = rows.reduce((total, row) => total + row.avgTransitDays * row.shipments, 0)
  return weighted / totalShipments
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

function formatPercent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`
}

function formatDays(days: number): string {
  return `${days.toFixed(1)} days`
}

function formatSignedNumber(value: number): string {
  const rounded = Math.round(value)
  return rounded > 0 ? `+${formatNumber(rounded)}` : formatNumber(rounded)
}

function formatSignedPoints(points: number): string {
  const rounded = Math.round(points * 10) / 10
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded.toFixed(1)} pts`
}

function formatSignedDays(days: number): string {
  const rounded = Math.round(days * 10) / 10
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded.toFixed(1)} days`
}

/**
 * Builds the shared status fields (status, statusLabel, icon) for a KPI.
 * `higherIsBetter` controls both the status wording and which direction
 * counts as "good" so color is never the only signal (icon + text pair with it).
 */
function statusFor(
  value: number,
  target: number,
  higherIsBetter: boolean,
  tolerance: number,
): Pick<KpiStat, 'status' | 'statusLabel' | 'icon'> {
  const diff = value - target
  if (Math.abs(diff) <= tolerance) {
    return { status: 'on-target', statusLabel: 'On target', icon: mdiEqual }
  }
  const isAbove = diff > 0
  const icon = isAbove ? mdiArrowUpBold : mdiArrowDownBold
  if (higherIsBetter) {
    return isAbove
      ? { status: 'good', statusLabel: 'Above target', icon }
      : { status: 'bad', statusLabel: 'Below target', icon }
  }
  return isAbove
    ? { status: 'bad', statusLabel: 'Needs attention', icon }
    : { status: 'good', statusLabel: 'Better than target', icon }
}

export function useDashboard() {
  const filteredRows = computed(() => rowsForMonth(selectedMonth.value))

  const kpis = computed<KpiStat[]>(() => {
    const rows = filteredRows.value
    const isFullYear = selectedMonth.value === null

    const totalShipments = sum(rows, 'shipments')
    const totalOnTime = sum(rows, 'onTimeShipments')
    const onTimeRate = totalShipments > 0 ? totalOnTime / totalShipments : 0
    const avgTransitDays = weightedAvgTransitDays(rows)

    const shipmentsTarget = isFullYear ? targets.shipments * 12 : targets.shipments
    const openExceptionsCount = isFullYear
      ? exceptions.length
      : exceptions.filter((e) => e.openedDate.slice(0, 7) === selectedMonth.value).length

    const shipmentsStatus = statusFor(totalShipments, shipmentsTarget, true, shipmentsTarget * 0.005)
    const onTimeStatus = statusFor(onTimeRate, targets.onTimeRate, true, 0.001)
    const transitStatus = statusFor(avgTransitDays, targets.avgTransitDays, false, 0.05)
    const exceptionsStatus = statusFor(openExceptionsCount, targets.openExceptions, false, 0.5)

    return [
      {
        key: 'shipments',
        label: 'Total Shipments',
        value: totalShipments,
        displayValue: formatNumber(totalShipments),
        target: shipmentsTarget,
        targetDisplay: `Target: ${formatNumber(shipmentsTarget)}`,
        deltaDisplay: `${formatSignedNumber(totalShipments - shipmentsTarget)} vs target`,
        ...shipmentsStatus,
      },
      {
        key: 'onTimeRate',
        label: 'On-Time Delivery Rate',
        value: onTimeRate,
        displayValue: formatPercent(onTimeRate),
        target: targets.onTimeRate,
        targetDisplay: `Target: ${formatPercent(targets.onTimeRate)}`,
        deltaDisplay: `${formatSignedPoints((onTimeRate - targets.onTimeRate) * 100)} vs target`,
        ...onTimeStatus,
      },
      {
        key: 'avgTransitDays',
        label: 'Avg Transit Time',
        value: avgTransitDays,
        displayValue: formatDays(avgTransitDays),
        target: targets.avgTransitDays,
        targetDisplay: `Target: ${formatDays(targets.avgTransitDays)}`,
        deltaDisplay: `${formatSignedDays(avgTransitDays - targets.avgTransitDays)} vs target`,
        ...transitStatus,
      },
      {
        key: 'openExceptions',
        label: 'Open Exceptions',
        value: openExceptionsCount,
        displayValue: formatNumber(openExceptionsCount),
        target: targets.openExceptions,
        targetDisplay: `Max: ${formatNumber(targets.openExceptions)}`,
        deltaDisplay: `${formatSignedNumber(openExceptionsCount - targets.openExceptions)} vs max`,
        ...exceptionsStatus,
      },
    ]
  })

  // Always all 12 months; the selected month (if any) is flagged for highlighting.
  const monthlyVolume = computed<MonthlyVolumePoint[]>(() =>
    ALL_MONTHS.map((month) => {
      const rows = rowsForMonth(month)
      const shipments = sum(rows, 'shipments')
      const onTime = sum(rows, 'onTimeShipments')
      return {
        month,
        label: monthLabel(month).slice(0, 3),
        shipments,
        onTimeRate: shipments > 0 ? onTime / shipments : 0,
        isHighlighted: selectedMonth.value === month,
      }
    }),
  )

  const exceptionsByType = computed<ExceptionTypeCount[]>(() => {
    const scoped =
      selectedMonth.value === null
        ? exceptions
        : exceptions.filter((e) => e.openedDate.slice(0, 7) === selectedMonth.value)
    const counts = new Map<string, number>()
    for (const exception of scoped) {
      counts.set(exception.type, (counts.get(exception.type) ?? 0) + 1)
    }
    return Array.from(counts, ([type, count]) => ({ type, count })).sort(
      (a, b) => b.count - a.count,
    )
  })

  return {
    selectedMonth,
    monthOptions,
    kpis,
    monthlyVolume,
    exceptionsByType,
    onTimeTarget: targets.onTimeRate,
  }
}
