<script setup lang="ts">
import { useDashboard } from '../composables/useDashboard'

const {
  selectedMonth,
  selectedRegion,
  selectedMode,
  monthOptions,
  regionOptions,
  modeOptions,
  hasActiveFilters,
  resetFilters,
} = useDashboard()
</script>

<template>
  <div class="filter-bar d-flex align-center flex-wrap ga-3">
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
    <v-select
      v-model="selectedRegion"
      :items="regionOptions"
      item-title="title"
      item-value="value"
      label="Region"
      variant="outlined"
      density="comfortable"
      hide-details
      aria-label="Region"
      class="filter-select"
    />
    <v-select
      v-model="selectedMode"
      :items="modeOptions"
      item-title="title"
      item-value="value"
      label="Service mode"
      variant="outlined"
      density="comfortable"
      hide-details
      aria-label="Service mode"
      class="filter-select"
    />
    <v-btn
      v-if="hasActiveFilters"
      variant="text"
      color="secondary"
      size="small"
      class="reset-button"
      @click="resetFilters"
    >
      Reset filters
    </v-btn>
  </div>
</template>

<style scoped>
.filter-select {
  max-width: 220px;
  min-width: 160px;
}
.reset-button {
  min-height: 44px;
}
</style>
