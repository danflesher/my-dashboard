<script setup lang="ts">
import { ref } from 'vue'
import { mdiAlert, mdiAlertCircleOutline, mdiAlertOctagon, mdiCheckCircleOutline, mdiClockOutline, mdiMagnify, mdiProgressClock } from '@mdi/js'
import { useDashboard } from '../composables/useDashboard'
import type { ExceptionSeverity, ExceptionStatus } from '../types'

const { exceptionsForTable, selectedExceptionType, exceptionTypeOptions } = useDashboard()

const search = ref('')

const headers = [
  { title: 'ID', key: 'id' },
  { title: 'Type', key: 'type' },
  { title: 'Severity', key: 'severity' },
  { title: 'Status', key: 'status' },
  { title: 'Region', key: 'region' },
  { title: 'Mode', key: 'mode' },
  { title: 'Age (days)', key: 'ageDays' },
  { title: 'Owner', key: 'owner' },
  { title: 'Customer', key: 'customer' },
]

// High severity first, then oldest exceptions first within each severity.
const SEVERITY_RANK: Record<ExceptionSeverity, number> = { High: 0, Medium: 1, Low: 2 }
const customKeySort = {
  severity: (a: ExceptionSeverity, b: ExceptionSeverity) => SEVERITY_RANK[a] - SEVERITY_RANK[b],
}
const defaultSortBy = [
  { key: 'severity', order: 'asc' as const },
  { key: 'ageDays', order: 'desc' as const },
]

const SEVERITY_ICON: Record<ExceptionSeverity, string> = {
  High: mdiAlert,
  Medium: mdiAlertCircleOutline,
  Low: mdiCheckCircleOutline,
}
const SEVERITY_COLOR: Record<ExceptionSeverity, string> = {
  High: 'error',
  Medium: 'warning',
  Low: 'secondary',
}
const STATUS_ICON: Record<ExceptionStatus, string> = {
  Open: mdiClockOutline,
  'In Progress': mdiProgressClock,
  Escalated: mdiAlertOctagon,
}
const STATUS_COLOR: Record<ExceptionStatus, string> = {
  Open: 'secondary',
  'In Progress': 'primary',
  Escalated: 'error',
}
</script>

<template>
  <section aria-labelledby="exceptions-table-title">
    <h2 id="exceptions-table-title" class="text-h6 mb-3">Open Exceptions</h2>

    <div class="d-flex flex-wrap ga-3 mb-3">
      <v-text-field
        v-model="search"
        label="Search open exceptions"
        :prepend-inner-icon="mdiMagnify"
        variant="outlined"
        density="comfortable"
        hide-details
        clearable
        class="search-field"
      />
      <v-select
        v-model="selectedExceptionType"
        :items="exceptionTypeOptions"
        item-title="title"
        item-value="value"
        label="Type"
        variant="outlined"
        density="comfortable"
        hide-details
        aria-label="Filter open exceptions by type"
        class="type-select"
      />
    </div>

    <v-data-table
      :headers="headers"
      :items="exceptionsForTable"
      :search="search"
      :sort-by="defaultSortBy"
      :custom-key-sort="customKeySort"
      :items-per-page="10"
      item-value="id"
      density="comfortable"
      aria-label="Open exceptions: ID, type, severity, status, region, mode, age, owner, and customer"
    >
      <template #item.severity="{ item }">
        <v-chip
          :color="SEVERITY_COLOR[item.severity]"
          variant="tonal"
          size="small"
          density="comfortable"
        >
          <v-icon :icon="SEVERITY_ICON[item.severity]" size="16" start aria-hidden="true" />
          {{ item.severity }}
        </v-chip>
      </template>
      <template #item.status="{ item }">
        <v-chip
          :color="STATUS_COLOR[item.status]"
          variant="tonal"
          size="small"
          density="comfortable"
        >
          <v-icon :icon="STATUS_ICON[item.status]" size="16" start aria-hidden="true" />
          {{ item.status }}
        </v-chip>
      </template>
    </v-data-table>
  </section>
</template>

<style scoped>
.search-field {
  max-width: 320px;
  min-width: 220px;
}
.type-select {
  max-width: 220px;
  min-width: 180px;
}
</style>
