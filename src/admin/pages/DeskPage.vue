<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import StagePreview from '../components/StagePreview.vue'
import PrizeArt from '../components/PrizeArt.vue'
import { label } from '../prizePlan'
import { screen, groups } from '../../core'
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
const progress = computed(() => Math.round((100 * admin.wins.length) / (admin.counts.count || 1)))
const steps = computed(() => {
  let start = 0
  return groups(admin.event.prizes).map((b) => {
    const done = admin.event.history.length - start
    start += b.times
    return {
      ...b,
      done,
      current: b.items.some((p) => p.id === view.value.prize?.id) && phase.value !== 'end',
    }
  })
})
const index = computed(() =>
  Math.max(0, admin.event.history.length - (view.value.phase === 'result' ? 1 : 0)),
)
const queue = ref<HTMLElement>()
function follow() {
  const el = queue.value?.querySelector<HTMLElement>('.current')
  if (el && queue.value)
    queue.value.scrollTop = el.offsetTop - (queue.value.clientHeight - el.offsetHeight) / 2
}
watch(index, follow, { flush: 'post' })
onMounted(follow)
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
    <template #meta>{{ admin.event.people.length }} 人参与</template>
    <div class="row progress">
      已送出 {{ admin.wins.length }} / {{ admin.counts.count }} 份
      <progress :value="progress" max="100" />
      {{ progress }}%
    </div>
  </PageHeading>
  <div class="booth">
    <StagePreview>
      <template #signal>
        {{ admin.live ? (admin.live.paused ? '已暂停' : titles[admin.live.phase]) : '大屏未连接' }}
      </template>
      <template #heading>{{ headline }}</template>
      <p id="detail">
        <template v-if="view.phase === 'spin'">本批 {{ view.count || 0 }} 位</template>
        <template v-else-if="phase === 'end'">全部奖品已送出</template>
        <template v-else-if="view.count === 1">{{ view.winner?.name }}</template>
        <template v-else>
          第 {{ view.page + 1 }} / {{ view.pages }} 页&emsp;·&emsp;本页
          {{ view.cards.length }} 位&emsp;·&emsp;本批 {{ view.count }} 位
        </template>
      </p>
    </StagePreview>
    <section class="panel runbook">
      <div class="tagline">
        <h2>开奖流程</h2>
        <span>{{ Math.min(index + 1, admin.counts.times) }} / {{ admin.counts.times }}</span>
      </div>
      <div class="steps" ref="queue">
        <div
          v-for="(b, i) in steps"
          :key="b.items[0].id"
          class="step"
          :class="{ current: b.current }"
        >
          <PrizeArt :items="b.items" />
          <div class="grow">
            <strong>{{ String(i + 1).padStart(2, '0') }} {{ label(b) }}</strong>
            <div>
              {{ b.quantity }} 位
              <small v-if="b.times > 1">
                · {{ Math.max(0, Math.min(b.times, b.done)) }} / {{ b.times }} 次
              </small>
            </div>
          </div>
          <span v-if="b.current">
            {{ phase === 'spin' ? '抽取中' : phase ? titles[phase] : '待连接' }}
          </span>
          <span v-else-if="b.done >= b.times">
            <i class="online" />
            已完成
          </span>
          <span v-else>待抽取</span>
        </div>
      </div>
    </section>
  </div>
  <div class="panel transport row wrap">
    <MixerControl />
    <label class="row">
      画质
      <select id="quality" v-model="mode">
        <option value="auto">自动</option>
        <option value="smooth">流畅</option>
        <option value="hd">高清</option>
      </select>
    </label>
    <button data-do="advance" class="gold" :disabled="!advance" @click="admin.command('next')">
      <svg v-if="advance" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
        <rect v-if="phase === 'spin'" x="3" y="3" width="14" height="14" rx="2" />
        <path v-else d="M5 2l13 8-13 8z" />
      </svg>
      {{ next }}
    </button>
    <button data-do="replay" class="ghost" :disabled="!replay" @click="admin.command('replay')">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M20 10a8.5 8.5 0 1 0 0 5M20 4v6h-6" />
      </svg>
      重播
    </button>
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
