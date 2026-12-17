<script setup lang="ts">
defineProps<{
  expanded: boolean
  controlsId: string
}>()

defineEmits<{
  'update:expanded': [value: boolean]
}>()
</script>

<template>
  <v-btn
    variant="text"
    color="primary"
    size="small"
    class="chart-table-toggle"
    :aria-expanded="expanded ? 'true' : 'false'"
    :aria-controls="controlsId"
    @click="$emit('update:expanded', !expanded)"
  >
    {{ expanded ? 'View as chart' : 'View as table' }}
  </v-btn>
</template>

<style scoped>
.chart-table-toggle {
  min-height: 44px;
}
</style>
