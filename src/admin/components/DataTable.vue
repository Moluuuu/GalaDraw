<script setup lang="ts">
defineProps<{ heads: string[] }>()
</script>
<template>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th v-for="h in heads" :key="h">{{ h }}</th>
        </tr>
      </thead>
      <tbody>
        <slot />
      </tbody>
    </table>
  </div>
</template>
