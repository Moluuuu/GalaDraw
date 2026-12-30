<script setup lang="ts">
import { computed } from 'vue'
import { useActivity } from '../activity'
const admin = useActivity()
const level = computed(() => Math.round(admin.volume.volume * 100))
function adjust(e: Event) {
  admin.mix({ volume: Number((e.target as HTMLInputElement).value) / 100, muted: false })
}
</script>
<template>
  <div class="mix row">
    <button
      data-do="mute"
      class="link"
      :aria-label="admin.volume.muted ? '开启声音' : '静音'"
      :title="admin.volume.muted ? '开启声音' : '静音'"
      @click="admin.mix({ volume: admin.volume.volume, muted: !admin.volume.muted })"
    >
      <svg
        v-if="admin.tab === 'desk'"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2 9h4l6-5v16l-6-5H2z" />
        <path :d="admin.volume.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8M19 5q7 7 0 14'" />
      </svg>
      <template v-else>{{ admin.volume.muted ? '开启声音' : '静音' }}</template>
    </button>
    <input
      id="volume"
      type="range"
      min="0"
      max="100"
      :value="level"
      aria-label="播放音量"
      @input="adjust"
    />
    <small id="level">{{ level }}%</small>
  </div>
</template>
