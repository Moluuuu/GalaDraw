<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { checkReady } from '../../core'
import { message, useActivity } from '../activity'
import { mergePrizes } from '../prizePlan'
import PlanList from '../components/PlanList.vue'
import PageHeading from '../components/PageHeading.vue'
const admin = useActivity()
const selected = ref<number[]>([])
watch(
  () => admin.event.prizes,
  () => (selected.value = []),
)
const warning = computed(() => {
  try {
    checkReady(admin.event)
    return ''
  } catch (err) {
    return message(err)
  }
})
function merge() {
  admin.run(() => admin.save({ prizes: mergePrizes(admin.event.prizes, selected.value) }))
}
async function repeat(e: Event) {
  const target = e.target as HTMLInputElement
  await admin.run(() => admin.save({ allowRepeat: target.checked }))
  target.checked = admin.event.allowRepeat
}
</script>
<template>
  <PageHeading>
    <button v-if="!admin.locked" class="primary" data-do="merge" @click="merge">
      合并所选奖品
    </button>
  </PageHeading>
  <section class="panel pad">
    <div class="tagline row wrap">
      <strong>
        {{ admin.event.people.length }} 人参与&emsp;·&emsp;{{
          admin.counts.count
        }}
        份奖品&emsp;·&emsp;{{ admin.counts.times }} 次开奖
      </strong>
      <label class="row">
        <input
          id="repeat"
          type="checkbox"
          :checked="admin.event.allowRepeat"
          :disabled="admin.locked || admin.busy"
          @change="repeat"
        />
        允许跨批重复中奖
      </label>
    </div>
    <p v-if="warning" class="alert">{{ warning }}</p>
  </section>
  <section class="panel"><PlanList v-model="selected" edit /></section>
</template>
