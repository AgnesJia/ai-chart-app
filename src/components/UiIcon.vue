<script setup lang="ts">
const paths = {
  mark: 'M12 2v20M2 12h20M5 5l14 14M19 5 5 19',
  plus: 'M12 5v14M5 12h14',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  chat: 'M20 11.5a7.5 7.5 0 0 1-7.5 7.5H4l1.7-3.6A7.5 7.5 0 1 1 20 11.5zM8 11.5h8M8 14.5h4',
  left: 'M19 12H5m6-6-6 6 6 6',
  northEast: 'M6 18 18 6M8 6h10v10',
  up: 'M12 19V5m-6 6 6-6 6 6',
  down: 'M12 5v14m-6-6 6 6 6-6',
  trash: 'M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3',
  retry: 'M4 11a8 8 0 1 1 2.3 6.7M4 5v6h6',
  stop: 'M7 7h10v10H7z',
}

defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg class="ui-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <path :d="paths[name]" />
  </svg>
</template>
