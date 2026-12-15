<script setup lang="ts">
import { computed } from 'vue'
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

const PRIMARY = '#0F4C5C'
const PRIMARY_TINT = '#5B8C98'
const ACCENT = '#A6611A'

// Draws the shipment count above each bar and marks the selected month.
// Positioned clear of both the on-time rate line and the dashed target line
// (not just the bar top), with a white halo so it stays readable even when
// the line passes close by.
const dataLabelsPlugin: Plugin<'bar'> = {
  id: 'volumeDataLabels',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea } = chart
    const barMeta = chart.getDatasetMeta(0)
    const rateLineMeta = chart.getDatasetMeta(1)
    const targetLineMeta = chart.getDatasetMeta(2)
    const LABEL_GAP = 14
    const TOP_MARGIN = 12

    ctx.save()
    ctx.font = '11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'

    barMeta.data.forEach((bar, index) => {
      const point = monthlyVolume.value[index]
      if (!point) return

      const ratePoint = rateLineMeta.data[index]
      const targetPoint = targetLineMeta.data[index]
      const topMost = Math.min(
        bar.y,
        ratePoint ? ratePoint.y : bar.y,
        targetPoint ? targetPoint.y : bar.y,
      )
      const labelY = Math.max(topMost - LABEL_GAP, chartArea.top + TOP_MARGIN)

      const valueText = point.shipments.toLocaleString('en-US')
      ctx.strokeText(valueText, bar.x, labelY)
      ctx.fillStyle = '#1D2327'
      ctx.fillText(valueText, bar.x, labelY)

      if (point.isHighlighted) {
        const selectedY = labelY - 14
        ctx.strokeText('Selected', bar.x, selectedY)
        ctx.fillStyle = ACCENT
        ctx.fillText('Selected', bar.x, selectedY)
      }
    })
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
      backgroundColor: monthlyVolume.value.map((point) =>
        point.isHighlighted ? PRIMARY : PRIMARY_TINT,
      ),
      borderColor: monthlyVolume.value.map((point) => (point.isHighlighted ? ACCENT : PRIMARY)),
      borderWidth: monthlyVolume.value.map((point) => (point.isHighlighted ? 3 : 0)),
      yAxisID: 'yShipments',
      order: 2,
    },
    {
      type: 'line' as const,
      label: 'On-Time Rate',
      data: monthlyVolume.value.map((point) => point.onTimeRate * 100),
      borderColor: PRIMARY,
      backgroundColor: PRIMARY,
      pointBackgroundColor: PRIMARY,
      pointRadius: 4,
      pointStyle: 'rectRot',
      borderWidth: 2,
      yAxisID: 'yRate',
      order: 0,
    },
    {
      type: 'line' as const,
      label: `${(onTimeTarget * 100).toFixed(0)}% Target`,
      data: monthlyVolume.value.map(() => onTimeTarget * 100),
      borderColor: '#54616B',
      borderDash: [6, 4],
      borderWidth: 2,
      pointRadius: 0,
      yAxisID: 'yRate',
      order: 1,
    },
  ] as unknown as ChartData<'bar'>['datasets'],
}))

const chartOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'bottom', labels: { usePointStyle: true } },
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
      title: { display: true, text: 'Shipments (count)' },
      ticks: { callback: (value) => Number(value).toLocaleString('en-US') },
    },
    yRate: {
      type: 'linear',
      position: 'right',
      min: 70,
      max: 100,
      title: { display: true, text: 'On-time rate (%)' },
      grid: { drawOnChartArea: false },
      ticks: { callback: (value) => `${value}%` },
    },
  },
}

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
    <h2 id="volume-chart-title" class="text-h6 mb-3">Monthly Shipment Volume &amp; On-Time Rate</h2>
    <div class="chart-wrap">
      <Bar
        :data="chartData"
        :options="chartOptions"
        :plugins="[dataLabelsPlugin]"
        role="img"
        :aria-label="`Combination chart of monthly shipment volume and on-time delivery rate against the ${(onTimeTarget * 100).toFixed(0)} percent target, January through December 2026.`"
      />
    </div>
    <p class="text-body-2 text-medium-emphasis mt-3">{{ chartSummary }}</p>
  </section>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  height: 360px;
}
</style>
