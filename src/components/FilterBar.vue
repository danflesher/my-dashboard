<script setup lang="ts">
import { useDashboard } from '../composables/useDashboard'

const { selectedMonth, monthOptions } = useDashboard()
</script>

<template>
  <v-select
    v-model="selectedMonth"
    :items="monthOptions"
    item-title="title"
    item-value="value"
    label="Time period"
    variant="outlined"
    density="comfortable"
    hide-details
    aria-label="Time period"
    class="filter-select"
  />
</template>

<style scoped>
.filter-select {
  max-width: 220px;
  min-width: 180px;
}
</style>
