<script setup lang="ts">
import type { Prize } from '../../core'
import AssetImage from './AssetImage.vue'
defineProps<{ items: Prize[] }>()
</script>
<template>
  <div class="art" :class="{ collection: items.length > 1 }">
    <AssetImage
      v-for="p in items.slice(0, 3)"
      :key="p.id"
      :file="p.image"
      :name="p.name"
      kind="prize"
    />
    <small v-if="items.length > 3">+{{ items.length - 3 }}</small>
  </div>
</template>
