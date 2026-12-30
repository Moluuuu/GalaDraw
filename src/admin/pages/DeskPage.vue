<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { screen } from '../../core'
import { quality, qualityKey } from '../../engine/quality'
import { activeScene } from '../../scenes'
import { useActivity } from '../activity'
import PageHeading from '../components/PageHeading.vue'
import MixerControl from '../components/MixerControl.vue'
import WinnerTable from '../components/WinnerTable.vue'
const admin = useActivity()
const mode = ref(quality())
watch(mode, (v) => localStorage.setItem(qualityKey, v))
const titles = {
  idle: '待机',
  spin: activeScene.spinTitle || '抽奖中',
  reveal: '正在揭晓',
  turn: '正在翻页',
  result: '中奖定格',
  end: '已谢幕',
  error: '大屏异常',
}
const view = computed(() => screen(admin.event))
const phase = computed(() => admin.live?.phase)
const ready = computed(
  () => admin.live && !admin.live.busy && admin.live.revision === admin.event.revision,
)
const advance = computed(() => ready.value && ['idle', 'spin', 'result'].includes(phase.value!))
const replay = computed(() => ready.value && phase.value === 'result')
const next = computed(() => {
  if (!admin.live) return '等待连接'
  if (phase.value === 'idle') return '开始抽奖'
  if (phase.value === 'spin') return '喊停揭晓'
  if (phase.value === 'end') return '已结束'
  const v = view.value
  if (phase.value !== 'result' || v.phase !== 'result') return '请稍候'
  return v.complete ? '结束谢幕' : v.page + 1 < v.pages ? '下一页' : '下一批'
})
const warning = computed(() => {
  const state = admin.live
  if (!state) return ''
  if (state.revision < admin.event.revision) return '活动配置已更新，请刷新大屏'
  if (state.phase === 'error') return '请检查大屏提示并刷新'
  return (
    state.sound?.warning ||
    (state.sound?.blocked ? '浏览器限制自动播放，请在大屏按 M 开启声音' : '')
  )
})
const headline = computed(() => {
  const v = view.value
  if (phase.value === 'end') return '恭喜获奖同事'
  if (v.phase === 'spin') return v.items?.map((p) => p.name).join(' · ') || '请先配置奖品'
  return [...new Set(v.cards.map((c) => c.prize.name))].join(' · ')
})
function shortcut(e: KeyboardEvent) {
  if (
    admin.busy ||
    e.repeat ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    document.querySelector('dialog[open]') ||
    (e.target as Element).closest('input,textarea,select')
  )
    return
  if (e.code !== 'Space' && e.code !== 'KeyR') return
  e.preventDefault()
  if (e.code === 'Space' && advance.value) admin.command('next')
  if (e.code === 'KeyR' && replay.value) admin.command('replay')
}
onMounted(() => window.addEventListener('keydown', shortcut))
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>
<template>
  <PageHeading>
    <label class="row">
      画质
      <select id="quality" v-model="mode">
        <option value="auto">自动</option>
        <option value="smooth">流畅</option>
        <option value="hd">高清</option>
      </select>
    </label>
  </PageHeading>
  <div class="panel live-card">
    <div class="tagline wrap">
      <span id="signal">
        {{ admin.live ? (admin.live.paused ? '已暂停' : titles[admin.live.phase]) : '大屏未连接' }}
      </span>
      <span>
        已抽 {{ admin.event.history.length }} / {{ admin.counts.times }} 批&emsp;·&emsp;{{
          admin.wins.length
        }}
        / {{ admin.counts.count }} 份
      </span>
    </div>
    <h2 id="headline">{{ headline }}</h2>
    <p id="detail">
      <template v-if="view.phase === 'spin'">本批 {{ view.count || 0 }} 位</template>
      <template v-else-if="phase === 'end'">全部奖品已送出</template>
      <template v-else-if="view.count === 1">{{ view.winner?.name }}</template>
      <template v-else>
        第 {{ view.page + 1 }} / {{ view.pages }} 页&emsp;·&emsp;本页
        {{ view.cards.length }} 位&emsp;·&emsp;本批 {{ view.count }} 位
      </template>
    </p>
    <div class="row">
      <button data-do="advance" class="gold" :disabled="!advance" @click="admin.command('next')">
        {{ next }}
      </button>
      <button data-do="replay" class="ghost" :disabled="!replay" @click="admin.command('replay')">
        重播
      </button>
    </div>
  </div>
  <div class="panel pad tagline wrap">
    <span>空格推进&emsp;·&emsp;R 重播</span>
    <MixerControl />
  </div>
  <p id="message" class="alert" role="status">{{ warning }}</p>
  <section class="panel">
    <div class="pad tagline">
      <h2>最近中奖</h2>
      <button data-do="wins" class="link" @click="admin.tab = 'wins'">全部名单 →</button>
    </div>
    <WinnerTable :rows="admin.wins.slice(-5).reverse()" />
  </section>
</template>
