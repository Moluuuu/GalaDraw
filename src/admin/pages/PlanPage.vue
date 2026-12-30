<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { checkReady, groups, type Prize } from '../../core'
import { message, useActivity } from '../activity'
import { mergePrizes, standalone, label, detach } from '../prizePlan'
import PageHeading from '../components/PageHeading.vue'
import PrizeArt from '../components/PrizeArt.vue'
import AppIcon from '../components/AppIcon.vue'
import AssetImage from '../components/AssetImage.vue'
import PrizeEditor from '../components/PrizeEditor.vue'
import EditorDialog from '../components/EditorDialog.vue'
const admin = useActivity()
const blocks = computed(() => groups(admin.event.prizes))
const current = ref(0)
const block = computed(() => blocks.value[current.value])
const selected = ref<number[]>([])
const merging = ref(false),
  renaming = ref(false)
const editing = shallowRef<Prize>()
watch(
  editing,
  (prize) => {
    if (prize) document.querySelector('.plan-editor')?.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' },
)
const drag = ref<{ kind: 'ticket' | 'member'; from: number; over: number }>()
const editable = computed(() => !admin.locked && !admin.busy && !editing.value)
function cancelMerge() {
  selected.value = []
  merging.value = false
}
watch(
  () => admin.event,
  () => {
    cancelMerge()
    drag.value = undefined
    current.value = Math.min(current.value, Math.max(0, blocks.value.length - 1))
    editing.value = undefined
  },
)
const warning = computed(() => {
  try {
    checkReady(admin.event)
    return ''
  } catch (err) {
    return message(err)
  }
})
function save(prizes: Prize[], index = current.value) {
  admin.run(async () => {
    await admin.save({ prizes })
    current.value = index
  })
}
function merge() {
  if (!merging.value) {
    merging.value = true
    return
  }
  save(mergePrizes(admin.event.prizes, selected.value), Math.min(...selected.value))
}
async function rename(data: FormData) {
  const groupName = String(data.get('groupName')).trim()
  if (!groupName) throw Error('请填写组合名称')
  await admin.save({
    prizes: admin.event.prizes.map((p) =>
      p.group === block.value.group ? { ...p, groupName } : p,
    ),
  })
}
function split() {
  save(admin.event.prizes.map((p) => (p.group === block.value.group ? standalone(p) : p)))
}
function move(kind: 'ticket' | 'member', from: number, to: number) {
  if (!editable.value || merging.value || from === to) return
  const order = blocks.value.slice()
  if (kind === 'ticket') {
    order.splice(to, 0, ...order.splice(from, 1))
  } else {
    const items = block.value.items.slice()
    items.splice(to, 0, ...items.splice(from, 1))
    order[current.value] = { ...block.value, items }
  }
  save(
    order.flatMap((b) => b.items),
    kind === 'ticket' ? to : current.value,
  )
}
function start(e: DragEvent, kind: 'ticket' | 'member', from: number) {
  drag.value = { kind, from, over: from }
  e.dataTransfer?.setData('text/plain', String(from))
}
function drop(kind: 'ticket' | 'member', to: number) {
  if (drag.value?.kind === kind) move(kind, drag.value.from, to)
  drag.value = undefined
}
function select(i: number) {
  if (merging.value) {
    const set = new Set(selected.value)
    if (set.has(i)) set.delete(i)
    else set.add(i)
    selected.value = [...set]
  } else if (!editing.value || admin.canLeave()) {
    editing.value = undefined
    current.value = i
  }
}
async function repeat(e: Event) {
  const target = e.target as HTMLInputElement
  await admin.run(() => admin.save({ allowRepeat: target.checked }))
  target.checked = admin.event.allowRepeat
}
</script>
<template>
  <PageHeading>
    <template #meta>
      {{ admin.event.people.length }} 人参与&ensp;·&ensp;{{
        admin.counts.count
      }}
      份奖品&ensp;·&ensp;{{ admin.counts.times }}
      次开奖
    </template>
    <label class="row repeat">
      允许重复中奖
      <input
        id="repeat"
        type="checkbox"
        role="switch"
        :checked="admin.event.allowRepeat"
        :disabled="!editable"
        @change="repeat"
      />
    </label>
    <template v-if="!admin.locked">
      <button v-if="merging" class="link" @click="cancelMerge">取消</button>
      <button
        class="outline"
        data-do="merge"
        :disabled="!editable || (merging ? selected.length < 2 : blocks.length < 2)"
        @click="merge"
      >
        <AppIcon name="link" />
        {{ merging ? '确认合并 (' + selected.length + ')' : '合并奖项' }}
      </button>
    </template>
  </PageHeading>
  <p v-if="warning" class="alert">{{ warning }}</p>
  <div v-if="!blocks.length" class="panel empty">
    <button @click="admin.tab = 'prizes'">奖品管理</button>
  </div>
  <template v-else>
    <div class="tickets" :class="{ compact: blocks.length > 3 }">
      <div
        v-for="(b, i) in blocks"
        :key="b.items[0].id"
        class="ticket"
        :data-block="i"
        :class="{
          active: merging ? selected.includes(i) : current === i,
          over: drag?.kind === 'ticket' && drag.over === i,
        }"
        :draggable="editable && !merging"
        @dragstart="start($event, 'ticket', i)"
        @dragend="drag = undefined"
        @dragover.prevent="drag?.kind === 'ticket' && (drag.over = i)"
        @drop.prevent="drop('ticket', i)"
      >
        <button
          class="ticket-face"
          :aria-pressed="merging ? selected.includes(i) : current === i"
          @click="select(i)"
        >
          <PrizeArt :items="b.items" />
          <span class="serial">{{ String(i + 1).padStart(2, '0') }}</span>
          <AppIcon v-if="editable && !merging" name="drag" />
          <span class="stub">
            <strong class="ellipsis">{{ label(b) }}</strong>
            <span class="badge" v-if="b.group || b.times > 1">
              {{ b.group ? '合并开奖' : b.times + ' 次' }}
            </span>
            <span class="places">{{ b.quantity }} 位</span>
          </span>
        </button>
        <input
          v-if="merging"
          v-model="selected"
          type="checkbox"
          name="group"
          :aria-label="'选择第 ' + (i + 1) + ' 组'"
          :value="i"
        />
        <div v-else-if="editable" class="arrows">
          <button data-do="up" aria-label="前移" :disabled="!i" @click="move('ticket', i, i - 1)">
            ←
          </button>
          <button
            data-do="down"
            aria-label="后移"
            :disabled="i === blocks.length - 1"
            @click="move('ticket', i, i + 1)"
          >
            →
          </button>
        </div>
      </div>
    </div>
    <section v-if="block && !merging && !editing" class="panel breakdown">
      <div class="row wrap">
        <h2>{{ label(block) }}</h2>
        <button
          v-if="editable && block.group"
          class="link"
          data-do="rename"
          aria-label="重命名组合"
          @click="renaming = true"
        >
          <AppIcon name="edit" />
        </button>
        <span class="muted">
          {{ block.items.length }} 种奖品 · 共 {{ block.quantity }} 位
          <template v-if="block.times > 1">
            · 每次 {{ block.size }} 位{{
              block.quantity % block.size
                ? '，最后一次 ' + (block.quantity % block.size) + ' 位'
                : ''
            }}
          </template>
        </span>
        <button v-if="editable && block.group" class="link" data-do="split" @click="split">
          <AppIcon name="split" />
          拆分
        </button>
      </div>
      <div
        v-for="(p, i) in block.items"
        :key="p.id"
        class="member row"
        :class="{ over: drag?.kind === 'member' && drag.over === i }"
        :draggable="editable && !!block.group"
        @dragstart="start($event, 'member', i)"
        @dragover.prevent="drag?.kind === 'member' && (drag.over = i)"
        @dragend="drag = undefined"
        @drop.prevent="drop('member', i)"
      >
        <template v-if="editable && block.group">
          <AppIcon name="drag" />
          <div class="arrows">
            <button aria-label="上移" :disabled="!i" @click="move('member', i, i - 1)">↑</button>
            <button
              aria-label="下移"
              :disabled="i === block.items.length - 1"
              @click="move('member', i, i + 1)"
            >
              ↓
            </button>
          </div>
        </template>
        <AssetImage :file="p.image" :name="p.name" kind="prize" />
        <span class="grow">{{ p.name }}</span>
        <span>{{ p.quantity }} 份</span>
        <button
          v-if="editable && block.group"
          class="link"
          data-do="detach"
          @click="save(detach(admin.event.prizes, p))"
        >
          移出
        </button>
        <button v-else-if="editable" class="link" data-do="prize" @click="editing = p">调整</button>
      </div>
    </section>
    <PrizeEditor
      v-if="editing"
      class="plan-editor"
      :prize="editing"
      @close="editing = undefined"
      @saved="editing = undefined"
    />
    <EditorDialog
      v-if="renaming"
      title="组合名称"
      ok="保存"
      :submit="rename"
      @close="renaming = false"
    >
      <label class="field">
        名称
        <input name="groupName" :value="label(block)" required maxlength="32" />
      </label>
    </EditorDialog>
  </template>
</template>
