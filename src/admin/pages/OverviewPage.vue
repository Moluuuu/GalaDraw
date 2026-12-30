<script setup lang="ts">
import { ref, shallowRef, computed } from 'vue'
import { backup, restore, collectFiles } from '../../services/backup.js'
import { useActivity, status } from '../activity'
import { download } from '../files'
import EditorDialog from '../components/EditorDialog.vue'
import EventEditor from '../components/EventEditor.vue'
import PageHeading from '../components/PageHeading.vue'
import DataTable from '../components/DataTable.vue'
import AssetImage from '../components/AssetImage.vue'
import FilePicker from '../components/FilePicker.vue'
import PlanList from '../components/PlanList.vue'
defineEmits<{ history: [] }>()
const admin = useActivity()
const editing = ref(false),
  resetting = ref(false)
const picker = ref<InstanceType<typeof FilePicker>>()
const pending = shallowRef<Awaited<ReturnType<typeof restore>>>()
const stats = computed(
  () =>
    [
      ['参与人员', admin.event.people.length, '人', 'people'],
      ['奖品总数', admin.counts.count, '份', 'prizes'],
      ['开奖次数', admin.counts.times, '次', 'plan'],
    ] as const,
)
async function latest() {
  const saved = await admin.repository().load(admin.event.id)
  if (!saved) throw Error('本地活动不存在，请刷新')
  return saved
}
async function exportBackup() {
  const saved = await latest()
  download(await backup(admin.repository(), saved), saved.title + '.gala')
}
function read([file]: File[]) {
  admin.run(async () => {
    pending.value = await restore(file)
  })
}
async function recover() {
  const { event, files } = pending.value!
  await admin.create(event, files)
}
async function reset() {
  const saved = await latest()
  const files = await collectFiles(admin.repository(), saved)
  await admin.create(
    {
      ...saved,
      id: crypto.randomUUID(),
      title: saved.title + ' · 新场次',
      history: [],
      showing: null,
    },
    files,
  )
}
</script>
<template>
  <PageHeading>
    <button data-do="history" @click="$emit('history')">历史活动</button>
    <button data-do="config" :disabled="admin.locked || admin.busy" @click="editing = true">
      编辑活动
    </button>
  </PageHeading>
  <div class="hero">
    <div class="poster">
      <AssetImage v-if="admin.event.logo" :file="admin.event.logo" kind="logo" name="" />
      <strong>{{ admin.event.headline || admin.event.title }}</strong>
      <div class="rule">GALA DRAW</div>
    </div>
    <section class="panel pad stats">
      <div class="tagline">
        <h2>活动数据</h2>
        <span class="tag green">{{ status(admin.event) }}</span>
      </div>
      <div v-for="[label, n, unit, to] in stats" :key="to" class="stat">
        <span>{{ label }}</span>
        <div class="row">
          <span>
            <b>{{ n }}</b>
            <small>{{ unit }}</small>
          </span>
          <button :data-do="to" class="link" :aria-label="label" @click="admin.tab = to">→</button>
        </div>
      </div>
    </section>
  </div>
  <section class="panel">
    <div class="pad tagline">
      <h2>开奖流程</h2>
      <button data-do="plan" class="link" @click="admin.tab = 'plan'">查看编排 →</button>
    </div>
    <PlanList />
  </section>
  <section v-if="admin.wins.length" class="panel">
    <div class="pad tagline">
      <h2>最近中奖</h2>
      <button data-do="wins" class="link" @click="admin.tab = 'wins'">
        全部 {{ admin.wins.length }} 份 →
      </button>
    </div>
    <DataTable :heads="['员工编号', '姓名', '奖品', '开奖时间']">
      <tr v-for="({ person, prize, drawnAt }, i) in admin.wins.slice(-5).reverse()" :key="i">
        <td>{{ person.id }}</td>
        <td>{{ person.name }}</td>
        <td>{{ prize.name }}</td>
        <td>{{ new Date(drawnAt).toLocaleString('zh-CN') }}</td>
      </tr>
    </DataTable>
  </section>
  <div class="tools">
    <button data-do="backup" @click="admin.run(exportBackup)">备份活动</button>
    <button data-do="restore" @click="picker?.open()">恢复备份</button>
    <button data-do="reset" class="link" :disabled="admin.busy" @click="resetting = true">
      重置为新场次
    </button>
  </div>
  <FilePicker ref="picker" accept=".gala" @picked="read" />
  <EventEditor v-if="editing" :current="admin.event" @close="editing = false" />
  <EditorDialog
    v-if="pending"
    title="恢复备份"
    ok="恢复"
    :submit="recover"
    @close="pending = undefined"
  >
    <p>{{ pending.event.title }}，将作为独立活动保存。</p>
  </EditorDialog>
  <EditorDialog
    v-if="resetting"
    title="重置为新场次"
    ok="新建场次"
    :submit="reset"
    @close="resetting = false"
  >
    <p>沿用名单、奖品和编排，清空新场次的中奖记录。原场次保留。</p>
  </EditorDialog>
</template>
