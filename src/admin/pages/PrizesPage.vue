<script setup lang="ts">
import { computed, ref, shallowRef, nextTick } from 'vue'
import type { Prize } from '../../core'
import { useActivity } from '../activity'
import { removePrize } from '../prizePlan'
import AppIcon from '../components/AppIcon.vue'
import AssetImage from '../components/AssetImage.vue'
import EditorDialog from '../components/EditorDialog.vue'
import PageHeading from '../components/PageHeading.vue'
import PrizeEditor from '../components/PrizeEditor.vue'
const admin = useActivity()
const prizes = computed(() => admin.event.prizes)
const selected = ref<string | null>(prizes.value.at(-1)?.id ?? null)
const item = computed(() => prizes.value.find((p) => p.id === selected.value))
const removing = shallowRef<Prize>()
const query = ref(''),
  grid = ref(false)
const matches = computed(() =>
  prizes.value.filter((p) => p.name.toLowerCase().includes(query.value.trim().toLowerCase())),
)
async function edit(id: string) {
  if (admin.busy || (id !== selected.value && !admin.canLeave())) return
  selected.value = id
  await nextTick()
  if (matchMedia('(max-width:960px)').matches)
    document.querySelector('.prize-editor')?.scrollIntoView({ block: 'start' })
}
async function remove() {
  const p = removing.value!
  await admin.save({ prizes: removePrize(prizes.value, p) })
  if (p.id === selected.value) selected.value = null
}
function saved(id: string) {
  query.value = ''
  selected.value = id
}
</script>
<template>
  <PageHeading>
    <template #meta>{{ prizes.length }} 种 · {{ admin.counts.count }} 份</template>
    <button v-if="!admin.locked" class="outline" data-do="prize" @click="edit('')">
      ＋ 添加奖品
    </button>
  </PageHeading>
  <div class="catalog" :class="{ single: admin.locked || selected === null }">
    <section class="panel shelf">
      <div class="tagline">
        <label class="filter">
          <AppIcon name="search" />
          <input type="search" v-model="query" aria-label="搜索奖品" placeholder="搜索奖品" />
        </label>
        <div class="modes">
          <button
            v-for="mode of [false, true]"
            :key="String(mode)"
            :aria-label="mode ? '网格视图' : '列表视图'"
            :aria-pressed="mode === grid"
            @click="grid = mode"
          >
            <AppIcon :name="mode ? 'grid' : 'list'" />
          </button>
        </div>
      </div>
      <div v-if="!grid" class="columns">
        <span>奖品名称</span>
        <span>数量</span>
        <span>开奖方式</span>
      </div>
      <div class="stock" :class="{ tiles: grid }">
        <div
          v-for="p in matches"
          :key="p.id"
          class="stock-row columns"
          :class="{ chosen: !admin.locked && selected === p.id }"
        >
          <button
            class="stock-name"
            data-do="prize"
            :data-i="prizes.indexOf(p)"
            :disabled="admin.locked"
            @click="edit(p.id)"
          >
            <AssetImage :file="p.image" :name="p.name" kind="prize" />
            <span>{{ p.name }}</span>
          </button>
          <span>{{ p.quantity }} 份</span>
          <span class="method">
            <AppIcon v-if="p.group" name="link" />
            <span>
              {{
                p.group
                  ? p.groupName || '合并开奖'
                  : p.batchSize >= p.quantity
                    ? '单独开奖'
                    : '每次 ' + p.batchSize + ' 人'
              }}
            </span>
          </span>
          <button
            v-if="!admin.locked"
            class="link more"
            data-do="delPrize"
            :aria-label="'删除' + p.name"
            title="删除奖品"
            @click="admin.canLeave() && (removing = p)"
          >
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
            >
              <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
            </svg>
          </button>
        </div>
        <div v-if="!matches.length" class="empty">
          {{ prizes.length ? '没有匹配的奖品' : '尚未添加奖品' }}
        </div>
      </div>
    </section>
    <PrizeEditor
      v-if="!admin.locked && (selected === '' || item)"
      :key="selected === '' ? 'add' : admin.event.revision + '-' + selected"
      :prize="item"
      @close="selected = null"
      @saved="saved"
    />
  </div>
  <EditorDialog
    v-if="removing"
    title="删除奖品"
    ok="删除"
    :submit="remove"
    @close="removing = undefined"
  >
    <p>确定删除「{{ removing.name }}」？</p>
  </EditorDialog>
</template>
