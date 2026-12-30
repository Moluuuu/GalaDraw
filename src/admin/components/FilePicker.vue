<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ accept: string; multiple?: boolean }>()
const emit = defineEmits<{ picked: [files: File[]] }>()
const input = ref<HTMLInputElement>()
defineExpose({ open: () => input.value!.click() })
function change() {
  const el = input.value!
  const files = Array.from(el.files ?? [])
  el.value = ''
  if (files.length) emit('picked', files)
}
</script>
<template>
  <input ref="input" hidden type="file" :accept="accept" :multiple="multiple" @change="change" />
</template>
