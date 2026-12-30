<script setup lang="ts">
import { computed } from 'vue'
import { groups } from '../../core'
import { useActivity } from '../activity'
import { label } from '../prizePlan'
import AssetImage from './AssetImage.vue'
const admin = useActivity()
const blocks = computed(() => groups(admin.event.prizes))
</script>
<template>
  <div v-for="(block, i) in blocks" :key="block.items[0].id" class="flow">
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
        <template v-if="block.group">
          {{ label(block) }} · 合并开奖 · 共 {{ block.quantity }} 人
        </template>
        <template v-else>
          每次 {{ block.size }} 人{{
            block.quantity % block.size ? '，最后一次 ' + (block.quantity % block.size) + ' 人' : ''
          }}
        </template>
      </div>
    </div>
    <span class="tag">{{ block.times }} 次</span>
  </div>
  <div v-if="!blocks.length" class="empty">
    请先设置奖品
    <br />
    <button data-do="prizes" @click="admin.tab = 'prizes'">奖品管理</button>
  </div>
</template>
