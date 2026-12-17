<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from 'chart.js'
import { useDashboard } from '../composables/useDashboard'
import ChartTableToggle from './ChartTableToggle.vue'

ChartJS.register(
  BarController,
  LineController,
  BarElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip,
)

const { monthlyVolume, onTimeTarget } = useDashboard()

// Light tint fill + thin darker outline keep bar edges visible even where
// they sit close to the on-time line. Contrast checked: outline vs tint
// 3.3:1 (meets 3:1 non-text minimum), on-time line vs tint 6:1.
const BAR_FILL = '#B9D2D9'
const BAR_OUTLINE = '#3C7585'
const ON_TIME_LINE = '#0F4C5C'
const TARGET_LINE = '#54616B'
const ACCENT = '#A6611A'
const LABEL_TEXT = '#17323B'

const showTable = ref(false)

// Scale the shipments axis so the tallest bar reaches ~60% of the plot
// height, leaving headroom above the bars for the on-time line (80-100%
// axis) to sit clearly apart from them.
const yShipmentsMax = computed(() => {
  const maxShipments = Math.max(1, ...monthlyVolume.value.map((p) => p.shipments))
  const step = 500
  return Math.ceil(maxShipments / 0.6 / step) * step
})

// Draws the shipment count at the base of each bar (inside it, away from
// the on-time line and its markers), a "Selected" tag on the highlighted
// month, and a direct text label on the dashed target line.
const annotationsPlugin: Plugin<'bar'> = {
  id: 'volumeChartAnnotations',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart
    const barMeta = chart.getDatasetMeta(0)

    ctx.save()
    ctx.font = '11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'

    barMeta.data.forEach((bar, index) => {
      const point = monthlyVolume.value[index]
      if (!point) return

      ctx.fillStyle = LABEL_TEXT
      ctx.font = '11px system-ui, sans-serif'
      ctx.fillText(point.shipments.toLocaleString('en-US'), bar.x, chartArea.bottom - 8)

      if (point.isHighlighted) {
        ctx.fillStyle = ACCENT
        ctx.font = 'bold 11px system-ui, sans-serif'
        ctx.fillText('Selected', bar.x, bar.y - 8)
      }
    })

    const rateScale = scales.yRate
    if (rateScale) {
      const targetY = rateScale.getPixelForValue(onTimeTarget * 100)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'alphabetic'
      ctx.font = '11px system-ui, sans-serif'
      ctx.fillStyle = TARGET_LINE
      ctx.fillText(`${(onTimeTarget * 100).toFixed(0)}% target`, chartArea.right - 4, targetY - 6)
    }

    ctx.restore()
  },
}

const chartData = computed<ChartData<'bar'>>(() => ({
  labels: monthlyVolume.value.map((point) => point.label),
  // Chart.js supports mixed per-dataset types ('bar' + 'line') at runtime even
  // though vue-chartjs's <Bar> prop types only describe 'bar' datasets.
  datasets: [
    {
      type: 'bar' as const,
      label: 'Shipments',
      data: monthlyVolume.value.map((point) => point.shipments),
      backgroundColor: BAR_FILL,
      borderColor: monthlyVolume.value.map((point) => (point.isHighlighted ? ACCENT : BAR_OUTLINE)),
      borderWidth: monthlyVolume.value.map((point) => (point.isHighlighted ? 3 : 1.5)),
      yAxisID: 'yShipments',
      order: 2,
    },
    {
      type: 'line' as const,
      label: 'On-Time Rate',
      data: monthlyVolume.value.map((point) => point.onTimeRate * 100),
      borderColor: ON_TIME_LINE,
      backgroundColor: ON_TIME_LINE,
      pointBackgroundColor: ON_TIME_LINE,
      pointBorderColor: '#FFFFFF',
      pointBorderWidth: 1.5,
      pointRadius: 5,
      pointStyle: 'rectRot',
      borderWidth: 3,
      yAxisID: 'yRate',
      order: 0,
    },
    {
      type: 'line' as const,
      label: `${(onTimeTarget * 100).toFixed(0)}% Target`,
      data: monthlyVolume.value.map(() => onTimeTarget * 100),
      borderColor: TARGET_LINE,
      borderDash: [6, 4],
      borderWidth: 2,
      pointRadius: 0,
      yAxisID: 'yRate',
      order: 1,
    },
  ] as unknown as ChartData<'bar'>['datasets'],
}))

const chartOptions = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    // Built-in legend replaced by a custom HTML legend below the chart so
    // each series can use its own swatch shape (box / line+diamond / dashed).
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) =>
          ctx.dataset.yAxisID === 'yRate'
            ? `${ctx.dataset.label}: ${(ctx.parsed.y ?? 0).toFixed(1)}%`
            : `${ctx.dataset.label}: ${(ctx.parsed.y ?? 0).toLocaleString('en-US')}`,
      },
    },
  },
  scales: {
    x: { title: { display: true, text: 'Month (2026)' } },
    yShipments: {
      type: 'linear',
      position: 'left',
      min: 0,
      max: yShipmentsMax.value,
      title: { display: true, text: 'Shipments (count)' },
      ticks: { callback: (value) => Number(value).toLocaleString('en-US') },
    },
    yRate: {
      type: 'linear',
      position: 'right',
      min: 80,
      max: 100,
      title: { display: true, text: 'On-time rate (%)' },
      grid: { drawOnChartArea: false },
      ticks: { callback: (value) => `${value}%` },
    },
  },
}))

const monthsBelowTarget = computed(
  () => monthlyVolume.value.filter((point) => point.onTimeRate < onTimeTarget).length,
)

const chartSummary = computed(
  () =>
    `On-time rate was below the ${(onTimeTarget * 100).toFixed(0)}% target in ${monthsBelowTarget.value} of 12 months.`,
)
</script>

<template>
  <section aria-labelledby="volume-chart-title">
    <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
      <h2 id="volume-chart-title" class="text-h6 ma-0">Monthly Shipment Volume &amp; On-Time Rate</h2>
      <ChartTableToggle v-model:expanded="showTable" controls-id="volume-chart-table" />
    </div>

    <div v-show="!showTable">
      <div class="chart-wrap">
        <Bar
          :data="chartData"
          :options="chartOptions"
          :plugins="[annotationsPlugin]"
          role="img"
          :aria-label="`Combination chart of monthly shipment volume and on-time delivery rate against the ${(onTimeTarget * 100).toFixed(0)} percent target, January through December 2026.`"
        />
      </div>
      <div class="chart-legend" aria-hidden="true">
        <span class="legend-item">
          <span class="legend-swatch legend-swatch--box" />
          Shipments
        </span>
        <span class="legend-item">
          <svg class="legend-swatch" viewBox="0 0 28 14" width="28" height="14">
            <line x1="2" y1="7" x2="26" y2="7" stroke="#0F4C5C" stroke-width="3" />
            <rect x="11" y="3" width="8" height="8" fill="#0F4C5C" stroke="#fff" stroke-width="1.5" transform="rotate(45 14 7)" />
          </svg>
          On-Time Rate
        </span>
        <span class="legend-item">
          <svg class="legend-swatch" viewBox="0 0 28 14" width="28" height="14">
            <line x1="2" y1="7" x2="26" y2="7" stroke="#54616B" stroke-width="2" stroke-dasharray="5,3" />
          </svg>
          {{ (onTimeTarget * 100).toFixed(0) }}% Target
        </span>
      </div>
    </div>

    <div v-show="showTable" id="volume-chart-table">
      <v-table density="comfortable" aria-label="Monthly shipment volume and on-time rate, exact values">
        <caption class="sr-only">
          Exact monthly shipment volume and on-time delivery rate for 2026
        </caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Shipments</th>
            <th scope="col">On-Time Rate</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="point in monthlyVolume" :key="point.month" :class="{ 'bg-blue-lighten-5': point.isHighlighted }">
            <th scope="row">{{ point.label }}{{ point.isHighlighted ? ' (selected)' : '' }}</th>
            <td>{{ point.shipments.toLocaleString('en-US') }}</td>
            <td>{{ (point.onTimeRate * 100).toFixed(1) }}%</td>
          </tr>
        </tbody>
      </v-table>
    </div>

    <p class="text-body-2 text-medium-emphasis mt-3">{{ chartSummary }}</p>
  </section>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  height: 360px;
}
.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: center;
  margin-top: 8px;
  font-size: 0.8125rem;
  color: rgba(0, 0, 0, 0.75);
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.legend-swatch {
  display: inline-block;
}
.legend-swatch--box {
  width: 16px;
  height: 11px;
  background: #b9d2d9;
  border: 1.5px solid #3c7585;
  border-radius: 2px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
