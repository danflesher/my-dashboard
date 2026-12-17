<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from 'chart.js'
import { mdiFilterOutline } from '@mdi/js'
import { useDashboard } from '../composables/useDashboard'
import ChartTableToggle from './ChartTableToggle.vue'

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

const { regionalPerformance, regionalSummary, onTimeTarget, setRegionFilter } = useDashboard()

const PRIMARY = '#0F4C5C'
const SELECTED = '#A6611A'
const MUTED = '#C7CDD1'
const TARGET_LINE = '#54616B'

const showTable = ref(false)

/** Diagonal-stripe canvas pattern so "below target" bars carry a pattern in
 * addition to color, not color alone. */
function createStripePattern(ctx: CanvasRenderingContext2D, color: string): CanvasPattern {
  const size = 8
  const patternCanvas = document.createElement('canvas')
  patternCanvas.width = size
  patternCanvas.height = size
  const pctx = patternCanvas.getContext('2d')
  if (!pctx) return ctx.createPattern(patternCanvas, 'repeat') as CanvasPattern
  pctx.fillStyle = color
  pctx.fillRect(0, 0, size, size)
  pctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'
  pctx.lineWidth = 2
  pctx.beginPath()
  pctx.moveTo(0, size)
  pctx.lineTo(size, 0)
  pctx.stroke()
  return ctx.createPattern(patternCanvas, 'repeat') as CanvasPattern
}

function barFill(ctx: CanvasRenderingContext2D, index: number): string | CanvasPattern {
  const row = regionalPerformance.value[index]
  if (!row) return PRIMARY
  const base = row.isMuted ? MUTED : row.isSelected ? SELECTED : PRIMARY
  return row.isBelowTarget ? createStripePattern(ctx, base) : base
}

// Vertical dashed target line + direct text label, drawn across the
// horizontal bar chart's value axis.
const targetLinePlugin: Plugin<'bar'> = {
  id: 'regionalTargetLine',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart
    const xScale = scales.x
    if (!xScale) return
    const targetX = xScale.getPixelForValue(onTimeTarget * 100)

    ctx.save()
    ctx.strokeStyle = TARGET_LINE
    ctx.setLineDash([6, 4])
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(targetX, chartArea.top)
    ctx.lineTo(targetX, chartArea.bottom)
    ctx.stroke()

    ctx.setLineDash([])
    ctx.fillStyle = TARGET_LINE
    ctx.font = '11px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(`${(onTimeTarget * 100).toFixed(0)}% target`, targetX + 6, chartArea.top + 12)
    ctx.restore()
  },
}

// Data labels at the end of each horizontal bar.
const dataLabelsPlugin: Plugin<'bar'> = {
  id: 'regionalDataLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const meta = chart.getDatasetMeta(0)
    ctx.save()
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = '#1D2327'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    meta.data.forEach((bar, index) => {
      const row = regionalPerformance.value[index]
      if (!row) return
      ctx.fillText(`${(row.onTimeRate * 100).toFixed(1)}%`, bar.x + 6, bar.y)
    })
    ctx.restore()
  },
}

const chartData = computed<ChartData<'bar'>>(() => ({
  labels: regionalPerformance.value.map((row) => row.region),
  datasets: [
    {
      label: 'On-time rate',
      data: regionalPerformance.value.map((row) => row.onTimeRate * 100),
      backgroundColor: (context) => {
        const canvasCtx = context.chart.ctx
        return barFill(canvasCtx, context.dataIndex)
      },
      borderColor: regionalPerformance.value.map((row) => (row.isSelected ? SELECTED : PRIMARY)),
      borderWidth: regionalPerformance.value.map((row) => (row.isSelected ? 2.5 : 1)),
      borderRadius: 3,
    },
  ],
}))

const chartOptions = computed<ChartOptions<'bar'>>(() => ({
  indexAxis: 'y' as const,
  responsive: true,
  maintainAspectRatio: false,
  onClick: (_event, elements) => {
    if (elements.length === 0) return
    const region = regionalPerformance.value[elements[0].index]?.region
    if (region) setRegionFilter(region)
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const row = regionalPerformance.value[ctx.dataIndex]
          return row ? `${row.region}: ${(row.onTimeRate * 100).toFixed(1)}% on-time` : ''
        },
      },
    },
  },
  scales: {
    x: {
      title: { display: true, text: 'On-time rate (%)' },
      min: 0,
      max: 100,
    },
    y: { title: { display: true, text: 'Region' } },
  },
}))
</script>

<template>
  <section aria-labelledby="regional-performance-title">
    <h2 id="regional-performance-title" class="text-h6 mb-3">Regional Performance</h2>
    <v-row>
      <v-col cols="12" md="6">
        <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
          <span class="text-body-2 text-medium-emphasis">On-time rate by region</span>
          <ChartTableToggle v-model:expanded="showTable" controls-id="regional-chart-table" />
        </div>

        <div v-show="!showTable" class="chart-wrap">
          <Bar
            :data="chartData"
            :options="chartOptions"
            :plugins="[targetLinePlugin, dataLabelsPlugin]"
            role="img"
            :aria-label="`Horizontal bar chart comparing on-time delivery rate by region against the ${(onTimeTarget * 100).toFixed(0)} percent target.`"
          />
        </div>

        <div v-show="showTable" id="regional-chart-table">
          <v-table density="comfortable" aria-label="Regional on-time rate, exact values">
            <caption class="sr-only">
              Exact on-time rate by region
            </caption>
            <thead>
              <tr>
                <th scope="col">Region</th>
                <th scope="col">On-Time Rate</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in regionalPerformance" :key="row.region">
                <th scope="row">{{ row.region }}</th>
                <td>{{ (row.onTimeRate * 100).toFixed(1) }}%</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <p class="text-body-2 text-medium-emphasis mt-3">{{ regionalSummary }}</p>
      </v-col>

      <v-col cols="12" md="6">
        <v-table density="comfortable" aria-label="Regional performance details: shipments, on-time rate, and transit days by region">
          <caption class="sr-only">
            Regional performance: shipments, on-time rate versus target, and average transit days by region
          </caption>
          <thead>
            <tr>
              <th scope="col">Region</th>
              <th scope="col">Shipments</th>
              <th scope="col">On-Time %</th>
              <th scope="col">vs Target</th>
              <th scope="col">Avg Transit Days</th>
              <th scope="col">
                <span class="sr-only">Filter</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in regionalPerformance"
              :key="row.region"
              :class="{ 'bg-blue-lighten-5': row.isSelected }"
            >
              <th scope="row">{{ row.region }}</th>
              <td>{{ row.shipments.toLocaleString('en-US') }}</td>
              <td>{{ (row.onTimeRate * 100).toFixed(1) }}%</td>
              <td>
                <span class="d-inline-flex align-center ga-1" :class="row.isBelowTarget ? 'text-error' : 'text-success'">
                  <v-icon :icon="row.vsTargetIcon" size="16" aria-hidden="true" />
                  {{ row.vsTargetDisplay }}
                </span>
              </td>
              <td>{{ row.avgTransitDays.toFixed(1) }}</td>
              <td>
                <v-btn
                  :icon="mdiFilterOutline"
                  size="small"
                  variant="text"
                  density="comfortable"
                  class="filter-region-btn"
                  :aria-pressed="row.isSelected"
                  :aria-label="row.isSelected ? `Clear region filter: ${row.region}` : `Filter to ${row.region} region`"
                  @click="setRegionFilter(row.region)"
                />
              </td>
            </tr>
          </tbody>
        </v-table>
      </v-col>
    </v-row>
  </section>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  height: 300px;
}
.filter-region-btn {
  min-width: 44px;
  min-height: 44px;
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
