<script setup lang="ts">
import { mdiClose } from '@mdi/js'
import { useDashboard } from '../composables/useDashboard'

const { activeFilterChips } = useDashboard()
</script>

<template>
  <div
    v-if="activeFilterChips.length > 0"
    class="active-filter-chips d-flex flex-wrap ga-2"
    role="group"
    aria-label="Active filters"
  >
    <v-chip
      v-for="chip in activeFilterChips"
      :key="chip.key"
      variant="tonal"
      color="primary"
      size="large"
      class="filter-chip"
    >
      {{ chip.label }}
      <template #append>
        <v-btn
          :icon="mdiClose"
          variant="text"
          density="comfortable"
          size="small"
          class="chip-close-btn ml-1"
          :aria-label="`Remove filter: ${chip.label}`"
          @click="chip.onRemove"
        />
      </template>
    </v-chip>
  </div>
</template>

<style scoped>
.filter-chip {
  min-height: 44px;
}
/* Enlarge the close button's hit area to meet the 44x44px touch target
   minimum without changing its small visual footprint inside the chip. */
.chip-close-btn {
  min-width: 44px;
  min-height: 44px;
}
</style>
