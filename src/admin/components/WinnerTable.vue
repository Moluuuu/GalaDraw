<script setup lang="ts">
import type { Card } from '../../core'
import DataTable from './DataTable.vue'
import AssetImage from './AssetImage.vue'
defineProps<{ rows: (Card & { drawnAt: number })[] }>()
</script>
<template>
  <DataTable v-if="rows.length" :heads="['姓名', '员工编号', '部门', '实际奖品', '开奖时间']">
    <tr v-for="({ person, prize, drawnAt }, i) in rows" :key="i">
      <td>
        <div class="row">
          <AssetImage :file="person.avatar" :name="person.name" />
          <strong>{{ person.name }}</strong>
        </div>
      </td>
      <td>{{ person.id }}</td>
      <td>{{ person.department || '—' }}</td>
      <td>{{ prize.name }}</td>
      <td>{{ new Date(drawnAt).toLocaleString('zh-CN') }}</td>
    </tr>
  </DataTable>
  <div v-else class="empty">暂无中奖记录</div>
</template>
