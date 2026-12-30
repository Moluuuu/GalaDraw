<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { message, useActivity } from '../activity'
const props = defineProps<{
  title: string
  ok?: string
  wide?: boolean
  submit?: (data: FormData) => Promise<void>
}>()
const emit = defineEmits<{ close: [] }>()
const admin = useActivity()
const modal = ref<HTMLDialogElement>()
const notice = ref('')
onMounted(() => modal.value!.showModal())
onUnmounted(() => {
  void admin.refresh()
})
async function accept(e: Event) {
  if (!props.submit || admin.busy) return
  admin.busy = true
  try {
    await props.submit(new FormData(e.target as HTMLFormElement))
    emit('close')
  } catch (error) {
    notice.value = message(error)
  } finally {
    admin.busy = false
  }
}
</script>
<template>
  <dialog ref="modal" id="modal" :class="{ wide }" @cancel.prevent="!admin.busy && emit('close')">
    <form id="editor" @submit.prevent="accept">
      <div class="tagline">
        <h2>{{ title }}</h2>
        <button
          type="button"
          data-do="close"
          class="link dim"
          aria-label="关闭"
          :disabled="admin.busy"
          @click="emit('close')"
        >
          ✕
        </button>
      </div>
      <slot />
      <div class="notice" role="alert">{{ notice }}</div>
      <div v-if="ok" class="footer">
        <button type="button" data-do="close" :disabled="admin.busy" @click="emit('close')">
          取消
        </button>
        <button class="primary" type="submit" :disabled="admin.busy">{{ ok }}</button>
      </div>
    </form>
  </dialog>
</template>
