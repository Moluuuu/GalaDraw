<script setup lang="ts">
import { pages, status, useActivity } from '../activity'
const admin = useActivity()
</script>
<template>
  <div class="section">
    <div class="row">
      <h1>{{ pages[admin.tab] }}</h1>
      <span v-if="admin.tab !== 'home' && admin.locked" class="tag">{{ status(admin.event) }}</span>
    </div>
    <div class="tools"><slot /></div>
  </div>
</template>
