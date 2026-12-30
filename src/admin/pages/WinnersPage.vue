<script setup lang="ts">
import { ref, computed, watch, shallowRef } from 'vue'
import { financial, matching, poster, posterPages } from '../../shared/export.js'
import { useActivity } from '../activity'
import { download } from '../files'
import EditorDialog from '../components/EditorDialog.vue'
import PageHeading from '../components/PageHeading.vue'
import WinnerTable from '../components/WinnerTable.vue'
const admin = useActivity()
const query = ref(''),
  award = ref('')
const rows = computed(() => matching(admin.wins, query.value, award.value))
watch(
  () => admin.event.prizes,
  (prizes) => {
    if (!prizes.some((p) => p.id === award.value)) award.value = ''
  },
)
const pages = shallowRef<ReturnType<typeof posterPages>>()
function csv() {
  download(financial(rows.value), admin.event.title + '-中奖名单.csv')
}
async function image(data: FormData) {
  const parts = pages.value!
  const index = Number(data.get('part'))
  admin.showDept = data.has('department')
  const file = (await poster(admin.event, parts[index], admin.asset, admin.showDept)) as Blob
  download(
    file,
    admin.event.title + '-中奖海报' + (parts.length > 1 ? '-' + (index + 1) : '') + '.png',
  )
}
</script>
<template>
  <PageHeading>
    <button data-do="csv" :disabled="!rows.length" @click="csv">导出 CSV</button>
    <button
      data-do="poster"
      class="primary"
      :disabled="!rows.length"
      @click="pages = posterPages(rows)"
    >
      中奖海报
    </button>
  </PageHeading>
  <section class="panel">
    <div class="row pad wrap">
      <input
        id="winnerQuery"
        v-model="query"
        type="search"
        class="search"
        placeholder="姓名、编号、部门或奖品"
        aria-label="搜索中奖名单"
      />
      <select id="award" v-model="award" aria-label="筛选奖品">
        <option value="">所有奖品</option>
        <option v-for="p in admin.event.prizes" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
      <span id="matchCount" class="muted">{{ rows.length }} 份</span>
    </div>
    <div id="winRows"><WinnerTable :rows="rows" /></div>
  </section>
  <EditorDialog
    v-if="pages"
    title="中奖海报"
    ok="下载 PNG"
    :submit="image"
    @close="pages = undefined"
  >
    <div class="row pad wrap">
      <label class="row">
        <input name="department" type="checkbox" :checked="admin.showDept" />
        展示部门
      </label>
    </div>
    <select v-if="pages.length > 1" name="part">
      <option v-for="(p, i) in pages" :key="i" :value="i">
        第 {{ i + 1 }} 张 ·
        {{ p.blocks.reduce((n: number, b: { items: unknown[] }) => n + b.items.length, 0) }} 份
      </option>
    </select>
    <p class="muted">按当前筛选导出 {{ rows.length }} 份，不含员工编号</p>
  </EditorDialog>
</template>
