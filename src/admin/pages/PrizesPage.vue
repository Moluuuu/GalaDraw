<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import type { Prize } from '../../core'
import { useActivity } from '../activity'
import { removePrize } from '../prizePlan'
import AssetImage from '../components/AssetImage.vue'
import DataTable from '../components/DataTable.vue'
import EditorDialog from '../components/EditorDialog.vue'
import PageHeading from '../components/PageHeading.vue'
import PrizeEditor from '../components/PrizeEditor.vue'
const admin = useActivity()
const editing = ref<number>(),
  removing = shallowRef<Prize>()
function remove() {
  return admin.save({ prizes: removePrize(admin.event.prizes, removing.value!) })
}
</script>
<template>
  <PageHeading>
    <button v-if="!admin.locked" data-do="prize" class="primary" @click="editing = -1">
      ＋ 添加奖品
    </button>
  </PageHeading>
  <div class="panel">
    <DataTable
      v-if="admin.event.prizes.length"
      :heads="['奖品', '数量', '每次抽取', admin.locked ? '' : '操作']"
    >
      <tr v-for="(p, i) in admin.event.prizes" :key="p.id">
        <td>
          <div class="row">
            <AssetImage :file="p.image" :name="p.name" kind="prize" />
            <strong>{{ p.name }}</strong>
          </div>
        </td>
        <td>{{ p.quantity }} 份</td>
        <td>{{ p.group ? '合并开奖' : p.batchSize + ' 人' }}</td>
        <td>
          <template v-if="!admin.locked">
            <button data-do="prize" :data-i="i" class="link" @click="editing = i">编辑</button>
            <button data-do="delPrize" :data-i="i" class="link dim" @click="removing = p">
              删除
            </button>
          </template>
        </td>
      </tr>
    </DataTable>
    <div v-else class="empty">
      尚未添加奖品
      <br />
      <button data-do="prize" @click="editing = -1">添加奖品</button>
    </div>
  </div>
  <PrizeEditor
    v-if="editing !== undefined"
    :prize="admin.event.prizes[editing]"
    @close="editing = undefined"
  />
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
