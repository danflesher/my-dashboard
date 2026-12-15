<script setup lang="ts">
import { computed } from 'vue'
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
import { useDashboard } from '../composables/useDashboard'

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

const { exceptionsByType } = useDashboard()

const PRIMARY = '#0F4C5C'

// Labels the count at the end of each horizontal bar.
const countLabelsPlugin: Plugin<'bar'> = {
  id: 'exceptionCountLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const meta = chart.getDatasetMeta(0)
    ctx.save()
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = '#1D2327'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    meta.data.forEach((bar, index) => {
      const count = exceptionsByType.value[index]?.count
      if (count === undefined) return
      ctx.fillText(String(count), bar.x + 6, bar.y)
    })
    ctx.restore()
  },
}

const chartData = computed<ChartData<'bar'>>(() => ({
  labels: exceptionsByType.value.map((row) => row.type),
  datasets: [
    {
      label: 'Open exceptions',
      data: exceptionsByType.value.map((row) => row.count),
      backgroundColor: PRIMARY,
      borderRadius: 3,
    },
  ],
}))

const maxCount = computed(() => Math.max(1, ...exceptionsByType.value.map((row) => row.count)))

const chartOptions = computed<ChartOptions<'bar'>>(() => ({
  indexAxis: 'y' as const,
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { label: (ctx) => `${ctx.parsed.x} open exceptions` } },
  },
  scales: {
    x: {
      title: { display: true, text: 'Open exceptions (count)' },
      // Leave headroom so the end-of-bar count label isn't clipped.
      max: Math.ceil(maxCount.value * 1.2),
    },
    y: { title: { display: true, text: 'Exception type' } },
  },
}))

const topType = computed(() => exceptionsByType.value[0])
const chartSummary = computed(() =>
  topType.value
    ? `${topType.value.type} is the leading cause of open exceptions, with ${topType.value.count} of ${exceptionsByType.value.reduce((s, r) => s + r.count, 0)} total.`
    : 'No open exceptions in this period.',
)
</script>

<template>
  <section aria-labelledby="exceptions-chart-title">
    <h2 id="exceptions-chart-title" class="text-h6 mb-3">Exceptions by Type</h2>
    <div class="chart-wrap">
      <Bar
        :data="chartData"
        :options="chartOptions"
        :plugins="[countLabelsPlugin]"
        role="img"
        aria-label="Horizontal bar chart of open exceptions by type, sorted from most to least common."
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
