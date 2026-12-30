<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { readPeople, combinePeople } from '../../services/people.js'
import type { Person } from '../../core'
import { useActivity, type Files } from '../activity'
import { imageFile, imageType, setImage } from '../files'
import { matchAvatars } from '../avatars'
import AssetImage from '../components/AssetImage.vue'
import FilePicker from '../components/FilePicker.vue'
import DataTable from '../components/DataTable.vue'
import EditorDialog from '../components/EditorDialog.vue'
import PageHeading from '../components/PageHeading.vue'
const admin = useActivity()
const roster = ref<InstanceType<typeof FilePicker>>(),
  photos = ref<InstanceType<typeof FilePicker>>()
const removing = shallowRef<Person>()
const draft = ref<Person>()
function edit(p?: Person) {
  draft.value = p ? { ...p } : { id: '', name: '', department: '' }
  original = p
}
let original: Person | undefined
const batch = shallowRef<{ people: Person[]; added: number; updated: number; incoming: Person[] }>()
const avatars = shallowRef<ReturnType<typeof matchAvatars>>()
const query = ref(''),
  page = ref(0),
  limit = 15
const found = computed(() => {
  const text = query.value.trim().toLowerCase()
  return admin.event.people
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => [p.id, p.name, p.department].join(' ').toLowerCase().includes(text))
})
const max = computed(() => Math.max(0, Math.ceil(found.value.length / limit) - 1))
watch(query, () => (page.value = 0))
watch(max, (n) => (page.value = Math.min(n, page.value)))
async function save(data: FormData) {
  const files: Files = new Map()
  const item = {
    ...draft.value!,
    department: draft.value!.department?.trim() ?? '',
    avatar: await setImage(data, 'avatar', original?.avatar, files),
  }
  const people = admin.event.people.slice()
  if (original) people[people.indexOf(original)] = item
  else people.push(item)
  await admin.save({ people }, files)
}
function read([file]: File[]) {
  admin.run(async () => {
    const incoming = await readPeople(file)
    batch.value = { incoming, ...combinePeople(admin.event.people, incoming) }
  })
}
async function apply() {
  await admin.save({ people: batch.value!.people })
  query.value = ''
  page.value = 0
}
function match(files: File[]) {
  admin.run(() => {
    avatars.value = matchAvatars(admin.event.people, files)
  })
}
async function upload() {
  const { matched, people, assets } = avatars.value!
  for (const file of matched) await imageFile(file)
  await admin.save({ people }, assets)
}
function remove() {
  return admin.save({ people: admin.event.people.filter((p) => p !== removing.value) })
}
</script>
<template>
  <PageHeading>
    <template v-if="!admin.locked">
      <a class="btn" href="./participants.xlsx" download>下载模板</a>
      <button data-do="import" @click="roster?.open()">导入名单</button>
      <button data-do="avatars" @click="photos?.open()">批量头像</button>
      <button data-do="person" class="primary" @click="edit()">＋ 添加人员</button>
    </template>
  </PageHeading>
  <FilePicker ref="roster" accept=".xlsx,.csv" @picked="read" />
  <FilePicker ref="photos" :accept="imageType" multiple @picked="match" />
  <section class="panel">
    <div class="pad row wrap">
      <input
        id="query"
        v-model="query"
        type="search"
        class="search"
        placeholder="搜索编号、姓名、部门"
        aria-label="搜索人员"
      />
      <span class="muted">共 {{ admin.event.people.length }} 人</span>
    </div>
    <div id="rows">
      <div v-if="!found.length" class="empty">
        {{ query ? '未找到匹配人员' : '尚未添加人员' }}
        <template v-if="!query && !admin.locked">
          <br />
          <button data-do="import" @click="roster?.open()">导入名单</button>
        </template>
      </div>
      <DataTable v-else :heads="['姓名', '员工编号', '部门', admin.locked ? '' : '操作']">
        <tr v-for="{ p, i } in found.slice(page * limit, (page + 1) * limit)" :key="p.id">
          <td>
            <div class="row">
              <AssetImage :file="p.avatar" :name="p.name" />
              <strong>{{ p.name }}</strong>
            </div>
          </td>
          <td>{{ p.id }}</td>
          <td>{{ p.department || '—' }}</td>
          <td>
            <template v-if="!admin.locked">
              <button data-do="person" class="link" :data-i="i" @click="edit(p)">编辑</button>
              <button data-do="delPerson" class="link dim" :data-i="i" @click="removing = p">
                删除
              </button>
            </template>
          </td>
        </tr>
      </DataTable>
      <div v-if="max" class="footer pager">
        <button data-do="prev" :disabled="!page" @click="page--">上一页</button>
        <span>{{ page + 1 }} / {{ max + 1 }}</span>
        <button data-do="next" :disabled="page === max" @click="page++">下一页</button>
      </div>
    </div>
  </section>
  <EditorDialog
    v-if="draft"
    :title="original ? '编辑人员' : '添加人员'"
    ok="保存"
    :submit="save"
    @close="draft = undefined"
  >
    <label class="field">
      <span>员工编号</span>
      <input name="id" required v-model="draft.id" />
    </label>
    <label class="field">
      <span>姓名</span>
      <input name="name" required v-model="draft.name" />
    </label>
    <label class="field">
      <span>部门</span>
      <input name="department" v-model="draft.department" />
    </label>
    <label class="field">
      <span>头像</span>
      <input name="avatar" type="file" :accept="imageType" />
    </label>
    <label v-if="draft.avatar" class="row">
      <input name="clear" type="checkbox" />
      移除头像
    </label>
  </EditorDialog>
  <EditorDialog
    v-if="removing"
    title="删除人员"
    ok="删除"
    :submit="remove"
    @close="removing = undefined"
  >
    <p>确定删除「{{ removing.name }}」？</p>
  </EditorDialog>
  <EditorDialog
    v-if="batch"
    title="导入名单"
    ok="确认导入"
    :submit="apply"
    @close="batch = undefined"
  >
    <p>
      新增 {{ batch.added }} 人，按编号更新 {{ batch.updated }} 人。导入后共
      {{ batch.people.length }} 人。
    </p>
    <DataTable :heads="['员工编号', '姓名', '部门']">
      <tr v-for="p in batch.incoming.slice(0, 8)" :key="p.id">
        <td>{{ p.id }}</td>
        <td>{{ p.name }}</td>
        <td>{{ p.department || '—' }}</td>
      </tr>
    </DataTable>
    <small v-if="batch.incoming.length > 8">仅预览前 8 行</small>
  </EditorDialog>
  <EditorDialog
    v-if="avatars"
    title="批量头像"
    ok="确认导入"
    :submit="upload"
    @close="avatars = undefined"
  >
    <p>
      匹配 {{ avatars.matched.length }} 张，未匹配 {{ avatars.missed }} 张。已匹配人员的头像将更新。
    </p>
  </EditorDialog>
</template>
