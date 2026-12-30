<script setup lang="ts">
defineProps<{ label: string; name: string }>()
const number = defineModel<number>({ required: true })
</script>
<template>
  <div class="field">
    <span>{{ label }}</span>
    <div class="stepper">
      <button type="button" :aria-label="'减少' + label" :disabled="number <= 1" @click="number--">
        −
      </button>
      <input
        type="number"
        min="1"
        :aria-label="label"
        :name="name"
        v-model.number="number"
        required
      />
      <button type="button" :aria-label="'增加' + label" @click="number = Number(number) + 1">
        ＋
      </button>
    </div>
  </div>
</template>
