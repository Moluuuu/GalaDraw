<script setup lang="ts">
import { ref, computed, shallowRef } from 'vue'
import { groups, type Prize } from '../../core'
import { useActivity } from '../activity'
import AppIcon from './AppIcon.vue'
import AssetImage from './AssetImage.vue'
import PrizeEditor from './PrizeEditor.vue'
const props = defineProps<{ edit?: boolean }>()
const selected = defineModel<number[]>({ default: () => [] })
const admin = useActivity()
const blocks = computed(() => groups(admin.event.prizes))
const canEdit = computed(() => props.edit && !admin.locked)
const editing = shallowRef<Prize>()
const source = ref<number>(),
  over = ref<number>()
function move(from: number, to: number) {
  if (from === to) return
  const order = blocks.value.slice()
  order.splice(to, 0, ...order.splice(from, 1))
  admin.run(() => admin.save({ prizes: order.flatMap((block) => block.items) }))
}
function split(group: string) {
  admin.run(() =>
    admin.save({
      prizes: admin.event.prizes.map((p) => (p.group === group ? { ...p, group: null } : p)),
    }),
  )
}
function start(e: DragEvent, index: number) {
  source.value = index
  e.dataTransfer?.setData('text/plain', String(index))
}
function end() {
  source.value = over.value = undefined
}
function drop(i: number) {
  if (source.value !== undefined && canEdit.value) move(source.value, i)
  end()
}
</script>
<template>
  <div
    v-for="(block, i) in blocks"
    :key="block.items[0].id"
    class="flow"
    :class="{ over: over === i }"
    :data-block="i"
    :draggable="canEdit"
    @dragstart="start($event, i)"
    @dragover.prevent="source !== undefined && (over = i)"
    @dragleave="over = undefined"
    @drop.prevent="drop(i)"
    @dragend="end"
  >
    <template v-if="canEdit">
      <AppIcon name="drag" />
      <input
        v-model="selected"
        type="checkbox"
        name="group"
        :aria-label="'选择第 ' + (i + 1) + ' 组'"
        :value="i"
      />
    </template>
    <span class="no">{{ String(i + 1).padStart(2, '0') }}</span>
    <div class="grow">
      <div class="row">
        <div v-for="p in block.items" :key="p.id" class="row">
          <AssetImage :file="p.image" :name="p.name" kind="prize" />
          <strong>{{ p.name }}</strong>
          <small>× {{ p.quantity }}</small>
        </div>
      </div>
      <div class="muted">
        <template v-if="block.group">合并开奖 · 共 {{ block.quantity }} 人</template>
        <template v-else>
          每次 {{ block.size }} 人{{
            block.quantity % block.size ? '，最后一次 ' + (block.quantity % block.size) + ' 人' : ''
          }}
        </template>
      </div>
    </div>
    <div class="tools">
      <span class="tag">{{ block.times }} 次</span>
      <template v-if="canEdit">
        <button
          v-if="block.group"
          data-do="split"
          :data-i="i"
          class="link"
          @click="split(block.group)"
        >
          拆分
        </button>
        <button
          v-else
          data-do="prize"
          class="link"
          :data-i="admin.event.prizes.indexOf(block.items[0])"
          @click="editing = block.items[0]"
        >
          调整
        </button>
        <button
          data-do="up"
          :data-i="i"
          class="icon"
          :disabled="!i"
          aria-label="上移"
          @click="move(i, i - 1)"
        >
          ↑
        </button>
        <button
          data-do="down"
          :data-i="i"
          class="icon"
          :disabled="i === blocks.length - 1"
          aria-label="下移"
          @click="move(i, i + 1)"
        >
          ↓
        </button>
      </template>
    </div>
  </div>
  <div v-if="!blocks.length" class="empty">
    请先设置奖品
    <br />
    <button data-do="prizes" @click="admin.tab = 'prizes'">奖品管理</button>
  </div>
  <PrizeEditor v-if="editing" :prize="editing" @close="editing = undefined" />
</template>
