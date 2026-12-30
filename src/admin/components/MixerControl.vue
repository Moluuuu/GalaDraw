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
      @click="admin.mix({ volume: admin.volume.volume, muted: !admin.volume.muted })"
    >
      {{ admin.volume.muted ? '开启声音' : '静音' }}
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
