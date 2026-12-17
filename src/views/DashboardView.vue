<script setup lang="ts">
import KpiCard from '../components/KpiCard.vue'
import FilterBar from '../components/FilterBar.vue'
import ActiveFilterChips from '../components/ActiveFilterChips.vue'
import VolumeOnTimeChart from '../components/VolumeOnTimeChart.vue'
import ExceptionsByTypeChart from '../components/ExceptionsByTypeChart.vue'
import RegionalPerformance from '../components/RegionalPerformance.vue'
import ExceptionsTable from '../components/ExceptionsTable.vue'
import { useDashboard } from '../composables/useDashboard'

const { kpis } = useDashboard()
</script>

<template>
  <a href="#main-content" class="skip-link">Skip to main content</a>

  <v-app-bar flat color="surface" border>
    <v-app-bar-title>
      <h1 class="text-h6 font-weight-medium ma-0">FastForward Operations</h1>
    </v-app-bar-title>
    <v-spacer />
    <div class="mr-4">
      <FilterBar />
    </div>
  </v-app-bar>

  <v-main>
    <v-container id="main-content" tabindex="-1" fluid class="py-8 px-6">
      <ActiveFilterChips class="mb-6" />

      <h2 class="sr-only">Key performance indicators</h2>
      <v-row>
        <v-col v-for="kpi in kpis" :key="kpi.key" cols="12" sm="6" md="3">
          <KpiCard :stat="kpi" />
        </v-col>
      </v-row>

      <v-row class="mt-4">
        <v-col cols="12" md="8">
          <v-card variant="flat" border class="pa-6 h-100">
            <VolumeOnTimeChart />
          </v-card>
        </v-col>
        <v-col cols="12" md="4">
          <v-card variant="flat" border class="pa-6 h-100">
            <ExceptionsByTypeChart />
          </v-card>
        </v-col>
      </v-row>

      <v-row class="mt-4">
        <v-col cols="12">
          <v-card variant="flat" border class="pa-6">
            <RegionalPerformance />
          </v-card>
        </v-col>
      </v-row>

      <v-row class="mt-4 mb-4">
        <v-col cols="12">
          <v-card variant="flat" border class="pa-6">
            <ExceptionsTable />
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>

<style scoped>
.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: #0f4c5c;
  color: #fff;
  padding: 12px 16px;
  z-index: 100;
  border-radius: 0 0 4px 0;
}
.skip-link:focus {
  left: 0;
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
