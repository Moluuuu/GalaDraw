<script setup lang="ts">
import { ref, watch } from 'vue'
import { channel } from '../../services/live.js'
import { useActivity } from '../activity'
import AppIcon from './AppIcon.vue'
const admin = useActivity()
const url = ref(''),
  expanded = ref(false)
watch(
  () => {
    const state = admin.live
    return state && ['spin', 'reveal', 'turn', 'result'].includes(state.phase)
      ? state.session
      : null
  },
  (session, _, cleanup) => {
    if (!session) return
    const bus = channel(admin.event.id)
    let stale: number
    function clear() {
      if (url.value) URL.revokeObjectURL(url.value)
      url.value = ''
    }
    function request() {
      if (!document.hidden) bus.postMessage({ type: 'preview-request', session })
    }
    bus.onmessage = ({ data }) => {
      if (
        data.type !== 'preview' ||
        data.session !== session ||
        data.phase !== admin.live?.phase ||
        data.revision !== admin.live?.revision
      )
        return
      clear()
      url.value = URL.createObjectURL(data.blob)
      window.clearTimeout(stale)
      stale = window.setTimeout(() => {
        if (!admin.live?.paused) clear()
      }, 2500)
    }
    request()
    const timer = window.setInterval(request, 260)
    cleanup(() => {
      bus.close()
      clearInterval(timer)
      clearTimeout(stale)
      clear()
    })
  },
  { immediate: true },
)
</script>
<template>
  <div class="panel live-card" :class="{ expanded }" @keydown.esc="expanded = false">
    <div class="tagline">
      <h2>
        <i :class="{ online: admin.live }"></i>
        大屏预览
      </h2>
      <span id="signal"><slot name="signal" /></span>
      <button
        class="link"
        :aria-label="expanded ? '缩小预览' : '放大预览'"
        @click="expanded = !expanded"
      >
        <AppIcon :name="expanded ? 'close' : 'expand'" />
      </button>
    </div>
    <div class="feed">
      <img v-if="url" :src="url" alt="大屏画面" />
      <template v-else>
        <strong>
          {{
            admin.live?.phase === 'end' ? '恭喜获奖同事' : admin.event.headline || admin.event.title
          }}
        </strong>
        <span v-if="admin.live?.phase === 'idle'">
          {{ admin.event.people.length }} 人参与 · {{ admin.event.prizes.length }} 种好礼
        </span>
        <span v-else-if="admin.live?.phase === 'end'">共送出 {{ admin.wins.length }} 份好礼</span>
        <span v-else>{{ admin.live ? '等待画面' : '大屏未连接' }}</span>
      </template>
    </div>
    <div class="caption">
      <strong class="ellipsis"><slot name="heading" /></strong>
      <slot />
    </div>
  </div>
</template>
