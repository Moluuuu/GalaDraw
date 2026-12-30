<script setup lang="ts">
const paths = {
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 5h.8M3 12h.8M3 19h.8M8 5h13M8 12h13M8 19h13',
  close: 'M5 5l14 14M5 19L19 5',
  expand: 'M14 3h7v7m0-7-7 7M3 14v7h7m-7 0 7-7',
  link: 'M10 14l4-4m-7 0-3 3a5 5 0 0 0 7 7l3-3m-4-10 3-3a5 5 0 0 1 7 7l-3 3',
  edit: 'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  split: 'M3 12h5q3 0 5-4t8-3m-4-3 4 3-4 3M8 12q3 0 5 4t8 3m-4-3 4 3-4 3',
  desk: 'M2 4h20v13H2zM8 21h8M12 17v4M10 8l5 2.5-5 2.5z',
  wins: 'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 6 4 6M17 5h4q0 6-4 6M12 15v6M8 21h8',
  audio: 'M8 17V6l12-3v12M8 17a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3',
  home: 'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
  people: 'M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 .01 0M16 4q6 3 0 7M17 14q5 1 5 7',
  prizes: 'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8Q1 8 6 3q3-2 6 5Q23 8 18 3q-3-2-6 5',
  plan: 'M2 7 12 2 22 7 12 12zM2 12l10 5 10-5M2 17l10 5 10-5',
  down: 'M6 9l6 6 6-6',
  folder: 'M3 5h7l2 3h9v12H3z',
  drag: 'M8 5h.1M15 5h.1M8 12h.1M15 12h.1M8 19h.1M15 19h.1',
}
defineProps<{ name: keyof typeof paths }>()
</script>
<template>
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    :stroke-width="name === 'drag' ? 3 : 1.7"
  >
    <path :d="paths[name]" />
  </svg>
</template>
