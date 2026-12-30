<script setup lang="ts">
import { ref, watch } from 'vue'
import { useActivity, message } from '../activity'
const props = defineProps<{ file?: string | null; name: string; kind?: 'prize' | 'logo' }>()
const admin = useActivity()
const url = ref('')
watch(
  [() => admin.event.id, () => props.file],
  async (_, __, cleanup) => {
    url.value = ''
    if (!props.file) return
    let disposed = false,
      src = ''
    cleanup(() => {
      disposed = true
      if (src) URL.revokeObjectURL(src)
    })
    try {
      const file = await admin.asset(props.file)
      if (file && !disposed) url.value = src = URL.createObjectURL(file)
    } catch (err) {
      admin.notify(message(err))
    }
  },
  { immediate: true },
)
</script>
<template>
  <img
    v-if="url"
    @error="url = ''"
    :src="url"
    :class="kind === 'logo' ? '' : ['av', kind]"
    alt=""
  />
  <span v-else-if="kind !== 'logo'" :class="['av', kind]">{{ Array.from(name)[0] }}</span>
</template>
