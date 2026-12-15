<script setup lang="ts">
import { computed } from 'vue'
import type { KpiStat } from '../composables/useDashboard'

const props = defineProps<{ stat: KpiStat }>()

const statusColor = computed(() => {
  if (props.stat.status === 'good') return 'success'
  if (props.stat.status === 'bad') return 'error'
  return 'secondary'
})
</script>

<template>
  <v-card class="kpi-card" variant="flat" border>
    <v-card-text class="pa-6">
      <h3 class="kpi-label text-body-2 text-medium-emphasis mb-2">{{ stat.label }}</h3>
      <p class="kpi-value text-h4 font-weight-medium mb-1">{{ stat.displayValue }}</p>
      <p class="kpi-target text-body-2 text-medium-emphasis mb-3">{{ stat.targetDisplay }}</p>
      <div class="kpi-status d-flex align-center ga-2" :class="`text-${statusColor}`">
        <v-icon :icon="stat.icon" size="20" aria-hidden="true" />
        <span class="text-body-2 font-weight-medium">
          {{ stat.deltaDisplay }} &middot; {{ stat.statusLabel }}
        </span>
      </div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.kpi-card {
  height: 100%;
}
.kpi-value {
  line-height: 1.15;
  white-space: nowrap;
}
</style>
