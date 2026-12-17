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
import { useDashboard } from '../composables/useDashboard'
import ChartTableToggle from './ChartTableToggle.vue'

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

const { exceptionsByType, selectedExceptionType, setExceptionTypeFilter } = useDashboard()

const PRIMARY = '#0F4C5C'
const SELECTED = '#A6611A'

const showTable = ref(false)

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
      backgroundColor: exceptionsByType.value.map((row) =>
        row.type === selectedExceptionType.value ? SELECTED : PRIMARY,
      ),
      borderRadius: 3,
    },
  ],
}))

const maxCount = computed(() => Math.max(1, ...exceptionsByType.value.map((row) => row.count)))
// Fixed max of 25 (or the next multiple of 5 above the data) with a step of
// 5, so the final axis tick never lands cramped against the longest bar.
const xMax = computed(() => Math.max(25, Math.ceil(maxCount.value / 5) * 5))

const chartOptions = computed<ChartOptions<'bar'>>(() => ({
  indexAxis: 'y' as const,
  responsive: true,
  maintainAspectRatio: false,
  onClick: (_event, elements) => {
    if (elements.length === 0) return
    const type = exceptionsByType.value[elements[0].index]?.type
    if (!type) return
    setExceptionTypeFilter(selectedExceptionType.value === type ? null : type)
  },
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { label: (ctx) => `${ctx.parsed.x} open exceptions` } },
  },
  scales: {
    x: {
      title: { display: true, text: 'Open exceptions (count)' },
      min: 0,
      max: xMax.value,
      ticks: { stepSize: 5 },
    },
    y: { title: { display: true, text: 'Exception type' } },
  },
}))

const topType = computed(() => exceptionsByType.value[0])
const totalCount = computed(() => exceptionsByType.value.reduce((s, r) => s + r.count, 0))
const chartSummary = computed(() =>
  topType.value
    ? `${topType.value.type} is the leading cause of open exceptions, with ${topType.value.count} of ${totalCount.value} total.`
    : 'No open exceptions in this period.',
)
</script>

<template>
  <section aria-labelledby="exceptions-chart-title">
    <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
      <h2 id="exceptions-chart-title" class="text-h6 ma-0">Exceptions by Type</h2>
      <ChartTableToggle v-model:expanded="showTable" controls-id="exceptions-chart-table" />
    </div>

    <div v-show="!showTable" class="chart-wrap">
      <Bar
        :data="chartData"
        :options="chartOptions"
        :plugins="[countLabelsPlugin]"
        role="img"
        aria-label="Horizontal bar chart of open exceptions by type, sorted from most to least common."
      />
    </div>

    <div v-show="showTable" id="exceptions-chart-table">
      <v-table density="comfortable" aria-label="Open exceptions by type, exact counts">
        <caption class="sr-only">
          Exact open exception counts by type
        </caption>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Open exceptions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in exceptionsByType" :key="row.type">
            <th scope="row">{{ row.type }}</th>
            <td>{{ row.count }}</td>
          </tr>
        </tbody>
      </v-table>
    </div>

    <p class="text-body-2 text-medium-emphasis mt-3">
      {{ chartSummary }} Select a bar, or use the Type filter in the Open Exceptions table below, to focus on one type.
    </p>
  </section>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  height: 360px;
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
