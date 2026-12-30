<script setup lang="ts">
import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import { type DrawEvent } from '../core'
import { activeScene } from '../scenes'
import { useActivity, pages, status, totals } from './activity'
import AppIcon from './components/AppIcon.vue'
import EditorDialog from './components/EditorDialog.vue'
import EventEditor from './components/EventEditor.vue'
import OverviewPage from './pages/OverviewPage.vue'
import PeoplePage from './pages/PeoplePage.vue'
import PrizesPage from './pages/PrizesPage.vue'
import PlanPage from './pages/PlanPage.vue'
import AudioPage from './pages/AudioPage.vue'
import DeskPage from './pages/DeskPage.vue'
import WinnersPage from './pages/WinnersPage.vue'
const views = {
  people: PeoplePage,
  prizes: PrizesPage,
  plan: PlanPage,
  audio: AudioPage,
  desk: DeskPage,
  wins: WinnersPage,
}
const admin = useActivity()
const creating = ref(false)
const history = shallowRef<DrawEvent[]>()
function unload(e: BeforeUnloadEvent) {
  if (admin.dirty) e.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', unload))
onUnmounted(() => window.removeEventListener('beforeunload', unload))
function list() {
  admin.run(async () => {
    history.value = (await admin.repository().list()).sort(
      (a, b) => (b.created || 0) - (a.created || 0),
    )
  })
}
function choose(e: DrawEvent) {
  if (!admin.canLeave()) return
  admin.select(e)
  history.value = undefined
}
if (activeScene.backdrop)
  document.documentElement.style.setProperty(
    '--stage-backdrop',
    'url("' + activeScene.backdrop.href + '")',
  )
onMounted(() => window.addEventListener('focus', admin.refresh))
onUnmounted(() => window.removeEventListener('focus', admin.refresh))
</script>
<template>
  <aside :class="{ night: admin.tab === 'desk' }">
    <div class="brand">
      <svg viewBox="0 0 44 40" width="40" height="38" aria-hidden="true">
        <path
          fill="currentColor"
          d="M22 16C5-7-3 7 1 17c3 7 12 4 18 2C17 24 9 31 4 32l6 5c5-4 10-12 12-18 3 8 7 13 13 18l5-5c-7-3-12-8-15-13C46 29 49 4 38 3c-5 0-12 7-16 13M18 16C1 21 2 7 7 8c4 0 9 6 11 8M26 16c16-17 20 6 0 0"
        />
      </svg>
      GalaDraw
    </div>
    <nav id="nav">
      <button
        v-for="(label, key) in pages"
        :key="key"
        :data-do="key"
        :class="{ active: key === admin.tab }"
        :disabled="admin.busy"
        :aria-current="key === admin.tab ? 'page' : undefined"
        @click="admin.tab === key || (admin.canLeave() && (admin.tab = key))"
      >
        <AppIcon :name="key" />
        {{ label }}
      </button>
    </nav>
    <div class="aside-foot">
      <i :class="{ pending: admin.dirty }"></i>
      {{ admin.dirty ? '有未保存修改' : '已保存到本机' }}
    </div>
  </aside>
  <div class="shell" :class="{ night: admin.tab === 'desk' }">
    <header>
      <button id="switch" class="switch" data-do="history" @click="list">
        <AppIcon name="folder" />
        <span>{{ admin.event.title }}</span>
        <AppIcon name="down" />
      </button>
      <div class="tools">
        <button v-if="admin.tab !== 'desk'" class="history-btn" @click="list">历史活动</button>
        <button
          data-do="new"
          v-if="admin.tab === 'home'"
          :disabled="admin.busy"
          @click="admin.canLeave() && (creating = true)"
        >
          ＋ 新建活动
        </button>
        <button
          v-if="admin.tab !== 'desk' || !admin.live"
          id="launch"
          class="primary"
          data-do="launch"
          :disabled="!!admin.live || admin.busy"
          @click="admin.canLeave() && admin.run(admin.launch)"
        >
          {{
            admin.live && admin.live.revision >= admin.event.revision ? '大屏已连接' : '进入大屏 ↗'
          }}
        </button>
        <span v-else class="row connected">
          <i class="online" />
          大屏已连接
          <AppIcon name="desk" />
        </span>
      </div>
    </header>
    <main id="content" aria-live="polite" :aria-busy="admin.busy">
      <OverviewPage v-if="admin.tab === 'home'" :key="admin.event.id" @history="list" />
      <component v-else :is="views[admin.tab]" :key="admin.event.id" />
    </main>
  </div>
  <EventEditor v-if="creating" @close="creating = false" />
  <EditorDialog v-if="history" title="全部活动" @close="history = undefined">
    <div class="history">
      <button
        v-for="(e, i) in history"
        :key="e.id"
        type="button"
        data-do="choose"
        :data-i="i"
        @click="choose(e)"
      >
        <div class="grow">
          <strong>{{ e.title }}</strong>
          <br />
          <small>
            {{ e.created ? new Date(e.created).toLocaleDateString('zh-CN') + ' · ' : ''
            }}{{ e.people.length }} 人 · {{ totals(e).count }} 份奖品
          </small>
        </div>
        <span class="tag">{{ status(e) }}</span>
      </button>
    </div>
  </EditorDialog>
  <div v-if="admin.toast" id="toast" role="status">{{ admin.toast }}</div>
</template>
