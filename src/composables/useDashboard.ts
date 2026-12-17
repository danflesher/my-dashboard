// Shared filter state and derived KPI calculations for the dashboard.
// Every component reads from this single composable so Time period, Region,
// and Service mode stay in sync everywhere. Calculation logic (totals,
// weighted averages, deltas vs target, year-over-year) lives here so
// components stay presentational.
import { computed, ref } from 'vue'
import { mdiArrowDownBold, mdiArrowUpBold, mdiEqual } from '@mdi/js'
import metricsData from '../data/metrics.json'
import targetsData from '../data/targets.json'
import exceptionsData from '../data/exceptions.json'
import type { ExceptionRecord, MonthlyMetric, Region, ServiceMode, Targets } from '../types'

const metrics = metricsData as MonthlyMetric[]
const targets = targetsData as Targets
const exceptions = exceptionsData as ExceptionRecord[]

const metrics2026 = metrics.filter((row) => row.year === 2026)
const metrics2025 = metrics.filter((row) => row.year === 2025)

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const ALL_MONTHS = Array.from(new Set(metrics2026.map((m) => m.month))).sort()
const REGIONS: Region[] = ['West', 'Midwest', 'South', 'Northeast']
const MODES: ServiceMode[] = ['Truckload', 'LTL', 'Intermodal', 'Air']
const EXCEPTION_TYPES = Array.from(new Set(exceptions.map((e) => e.type))).sort()

export interface SelectOption<T> {
  value: T | null
  title: string
}

export type KpiStatus = 'on-target' | 'good' | 'bad' | 'neutral'

interface KpiBase {
  key: string
  label: string
  displayValue: string
  status: KpiStatus
  statusLabel: string
  /** mdi icon name representing the numeric direction of the delta/comparison. */
  icon: string
}

/** On-Time Delivery Rate and Avg Transit Time: compared against a fixed target. */
export interface TargetKpiStat extends KpiBase {
  variant: 'target'
  targetDisplay: string
  deltaDisplay: string
}

/** Total Shipments: neutral year-over-year comparison, no target/status word. */
export interface YoyKpiStat extends KpiBase {
  variant: 'yoy'
  comparisonDisplay: string
}

/** Open Exceptions: headline count plus severity/aging detail. */
export interface ExceptionsKpiStat extends KpiBase {
  variant: 'exceptions'
  secondaryLines: string[]
  deltaDisplay: string
}

export type KpiStat = TargetKpiStat | YoyKpiStat | ExceptionsKpiStat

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

export interface RegionalPerformanceRow {
  region: Region
  shipments: number
  onTimeRate: number
  avgTransitDays: number
  vsTargetDisplay: string
  /** mdi icon name for the vs-target direction (paired with vsTargetDisplay text, never color alone). */
  vsTargetIcon: string
  isBelowTarget: boolean
  isSelected: boolean
  isMuted: boolean
}

export interface FilterChip {
  key: string
  label: string
  onRemove: () => void
}

// Module-scoped state so every component importing this composable shares it.
const selectedMonth = ref<string | null>(null)
const selectedRegion = ref<Region | null>(null)
const selectedMode = ref<ServiceMode | null>(null)
const selectedExceptionType = ref<string | null>(null)

function monthLabel(month: string): string {
  const index = Number(month.slice(5, 7)) - 1
  return MONTH_NAMES[index] ?? month
}

const monthOptions = computed<SelectOption<string>[]>(() => [
  { value: null, title: 'All of 2026' },
  ...ALL_MONTHS.map((month) => ({ value: month, title: monthLabel(month) })),
])

const regionOptions = computed<SelectOption<Region>[]>(() => [
  { value: null, title: 'All regions' },
  ...REGIONS.map((region) => ({ value: region, title: region })),
])

const modeOptions = computed<SelectOption<ServiceMode>[]>(() => [
  { value: null, title: 'All modes' },
  ...MODES.map((mode) => ({ value: mode, title: mode })),
])

const exceptionTypeOptions = computed<SelectOption<string>[]>(() => [
  { value: null, title: 'All types' },
  ...EXCEPTION_TYPES.map((type) => ({ value: type, title: type })),
])

interface RowFilter {
  month?: string | null
  region?: Region | null
  mode?: ServiceMode | null
}

function filterMetricRows(rows: MonthlyMetric[], filter: RowFilter): MonthlyMetric[] {
  return rows.filter(
    (row) =>
      (!filter.month || row.month === filter.month) &&
      (!filter.region || row.region === filter.region) &&
      (!filter.mode || row.mode === filter.mode),
  )
}

function filterExceptionRows(rows: ExceptionRecord[], filter: RowFilter): ExceptionRecord[] {
  return rows.filter(
    (row) =>
      (!filter.month || row.openedDate.slice(0, 7) === filter.month) &&
      (!filter.region || row.region === filter.region) &&
      (!filter.mode || row.mode === filter.mode),
  )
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

function formatSignedPercent(pct: number): string {
  const rounded = Math.round(pct * 10) / 10
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded.toFixed(1)}%`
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
): Pick<KpiBase, 'status' | 'statusLabel' | 'icon'> {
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
  const hasActiveFilters = computed(
    () => selectedMonth.value !== null || selectedRegion.value !== null || selectedMode.value !== null,
  )

  function resetFilters() {
    selectedMonth.value = null
    selectedRegion.value = null
    selectedMode.value = null
  }

  const activeFilterChips = computed<FilterChip[]>(() => {
    const chips: FilterChip[] = []
    if (selectedMonth.value) {
      const month = selectedMonth.value
      chips.push({ key: 'month', label: `Time: ${monthLabel(month)}`, onRemove: () => (selectedMonth.value = null) })
    }
    if (selectedRegion.value) {
      chips.push({ key: 'region', label: `Region: ${selectedRegion.value}`, onRemove: () => (selectedRegion.value = null) })
    }
    if (selectedMode.value) {
      chips.push({ key: 'mode', label: `Mode: ${selectedMode.value}`, onRemove: () => (selectedMode.value = null) })
    }
    return chips
  })

  function setRegionFilter(region: Region) {
    selectedRegion.value = selectedRegion.value === region ? null : region
  }

  function setExceptionTypeFilter(type: string | null) {
    selectedExceptionType.value = type
  }

  const filteredRows2026 = computed(() =>
    filterMetricRows(metrics2026, {
      month: selectedMonth.value,
      region: selectedRegion.value,
      mode: selectedMode.value,
    }),
  )

  const priorYearRows = computed(() => {
    const priorMonth = selectedMonth.value ? `2025${selectedMonth.value.slice(4)}` : null
    return filterMetricRows(metrics2025, {
      month: priorMonth,
      region: selectedRegion.value,
      mode: selectedMode.value,
    })
  })

  // Open exceptions scoped by Time/Region/Mode (time period = opened in that period).
  const filteredExceptions = computed(() =>
    filterExceptionRows(exceptions, {
      month: selectedMonth.value,
      region: selectedRegion.value,
      mode: selectedMode.value,
    }),
  )

  const exceptionsForTable = computed(() =>
    selectedExceptionType.value
      ? filteredExceptions.value.filter((e) => e.type === selectedExceptionType.value)
      : filteredExceptions.value,
  )

  const kpis = computed<KpiStat[]>(() => {
    const rows = filteredRows2026.value

    const totalShipments = sum(rows, 'shipments')
    const totalOnTime = sum(rows, 'onTimeShipments')
    const onTimeRate = totalShipments > 0 ? totalOnTime / totalShipments : 0
    const avgTransitDays = weightedAvgTransitDays(rows)

    const priorShipments = sum(priorYearRows.value, 'shipments')
    const yoyPct =
      priorShipments > 0 ? ((totalShipments - priorShipments) / priorShipments) * 100 : 0
    const yoyIcon =
      Math.abs(yoyPct) <= 0.05 ? mdiEqual : yoyPct > 0 ? mdiArrowUpBold : mdiArrowDownBold

    const transitTarget = selectedMode.value
      ? targets.avgTransitDaysByMode[selectedMode.value]
      : targets.avgTransitDays

    const scopedExceptions = filteredExceptions.value
    const openExceptionsCount = scopedExceptions.length
    const highSeverityCount = scopedExceptions.filter((e) => e.severity === 'High').length
    const agedCount = scopedExceptions.filter((e) => e.ageDays >= 7).length

    const onTimeStatus = statusFor(onTimeRate, targets.onTimeRate, true, 0.001)
    const transitStatus = statusFor(avgTransitDays, transitTarget, false, 0.05)
    const agedStatus = statusFor(agedCount, targets.maxAgedExceptions, false, 0.5)

    return [
      {
        key: 'shipments',
        label: 'Total Shipments',
        variant: 'yoy',
        displayValue: formatNumber(totalShipments),
        comparisonDisplay: `${formatSignedPercent(yoyPct)} vs same period last year`,
        status: 'neutral',
        statusLabel: '',
        icon: yoyIcon,
      },
      {
        key: 'onTimeRate',
        label: 'On-Time Delivery Rate',
        variant: 'target',
        displayValue: formatPercent(onTimeRate),
        targetDisplay: `Target: ${formatPercent(targets.onTimeRate)}`,
        deltaDisplay: `${formatSignedPoints((onTimeRate - targets.onTimeRate) * 100)} vs target`,
        ...onTimeStatus,
      },
      {
        key: 'avgTransitDays',
        label: 'Avg Transit Time',
        variant: 'target',
        displayValue: formatDays(avgTransitDays),
        targetDisplay: `Target: ${formatDays(transitTarget)}`,
        deltaDisplay: `${formatSignedDays(avgTransitDays - transitTarget)} vs target`,
        ...transitStatus,
      },
      {
        key: 'openExceptions',
        label: 'Open Exceptions',
        variant: 'exceptions',
        displayValue: formatNumber(openExceptionsCount),
        secondaryLines: [
          `${formatNumber(highSeverityCount)} high severity`,
          `${formatNumber(agedCount)} open 7+ days`,
        ],
        deltaDisplay: `${formatSignedNumber(agedCount - targets.maxAgedExceptions)} vs max aged`,
        ...agedStatus,
      },
    ]
  })

  // Always all 12 months (region/mode filters still apply); the selected
  // month (if any) is flagged for highlighting rather than narrowing the set.
  const monthlyVolume = computed<MonthlyVolumePoint[]>(() =>
    ALL_MONTHS.map((month) => {
      const rows = filterMetricRows(metrics2026, {
        month,
        region: selectedRegion.value,
        mode: selectedMode.value,
      })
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
    const counts = new Map<string, number>()
    for (const exception of filteredExceptions.value) {
      counts.set(exception.type, (counts.get(exception.type) ?? 0) + 1)
    }
    return Array.from(counts, ([type, count]) => ({ type, count })).sort(
      (a, b) => b.count - a.count,
    )
  })

  // Always all 4 regions (Time/Mode filters still apply); the selected
  // region (if any) is flagged for highlighting, others for muting.
  const regionalPerformance = computed<RegionalPerformanceRow[]>(() =>
    REGIONS.map((region) => {
      const rows = filterMetricRows(metrics2026, {
        month: selectedMonth.value,
        region,
        mode: selectedMode.value,
      })
      const shipments = sum(rows, 'shipments')
      const onTime = sum(rows, 'onTimeShipments')
      const onTimeRate = shipments > 0 ? onTime / shipments : 0
      const avgTransitDays = weightedAvgTransitDays(rows)
      const { icon: vsTargetIcon } = statusFor(onTimeRate, targets.onTimeRate, true, 0.001)
      return {
        region,
        shipments,
        onTimeRate,
        avgTransitDays,
        vsTargetDisplay: `${formatSignedPoints((onTimeRate - targets.onTimeRate) * 100)} vs target`,
        vsTargetIcon,
        isBelowTarget: onTimeRate < targets.onTimeRate,
        isSelected: selectedRegion.value === region,
        isMuted: selectedRegion.value !== null && selectedRegion.value !== region,
      }
    }),
  )

  const regionalSummary = computed(() => {
    const rows = regionalPerformance.value
    if (rows.length === 0) return ''
    const lowest = rows.reduce((worst, row) => (row.onTimeRate < worst.onTimeRate ? row : worst))
    if (!lowest.isBelowTarget) {
      return `All regions are at or above the ${formatPercent(targets.onTimeRate)} target; ${lowest.region} has the lowest rate at ${formatPercent(lowest.onTimeRate)}.`
    }
    const deltaPoints = Math.abs((lowest.onTimeRate - targets.onTimeRate) * 100)
    return `${lowest.region} has the lowest on-time rate at ${formatPercent(lowest.onTimeRate)}, ${deltaPoints.toFixed(1)} pts below target.`
  })

  return {
    selectedMonth,
    selectedRegion,
    selectedMode,
    selectedExceptionType,
    monthOptions,
    regionOptions,
    modeOptions,
    exceptionTypeOptions,
    hasActiveFilters,
    resetFilters,
    activeFilterChips,
    setRegionFilter,
    setExceptionTypeFilter,
    kpis,
    monthlyVolume,
    exceptionsByType,
    regionalPerformance,
    regionalSummary,
    exceptionsForTable,
    onTimeTarget: targets.onTimeRate,
  }
}
