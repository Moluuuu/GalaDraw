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
function list() {
  admin.run(async () => {
    history.value = (await admin.repository().list()).sort(
      (a, b) => (b.created || 0) - (a.created || 0),
    )
  })
}
function choose(e: DrawEvent) {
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
  <aside>
    <div class="brand">
      <svg
        viewBox="0 0 40 40"
        width="34"
        height="34"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
      >
        <path
          d="M4 16h32v6H4zM7 22v13h26V22M20 16v19M20 16C3 17 5 2 13 6q4 2 7 10Zm0 0C37 17 35 2 27 6q-4 2-7 10Z"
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
        @click="admin.tab = key"
      >
        <AppIcon :name="key" />
        {{ label }}
      </button>
    </nav>
    <div class="aside-foot">
      <i></i>
      本机存储
    </div>
  </aside>
  <div class="shell">
    <header>
      <button id="switch" class="switch" data-do="history" @click="list">
        <AppIcon name="folder" />
        <span>{{ admin.event.title }}</span>
        <AppIcon name="down" />
      </button>
      <div class="tools">
        <button data-do="new" :disabled="admin.busy" @click="creating = true">＋ 新建活动</button>
        <button
          id="launch"
          class="primary"
          data-do="launch"
          :disabled="!!admin.live || admin.busy"
          @click="admin.run(admin.launch)"
        >
          {{
            admin.live && admin.live.revision >= admin.event.revision ? '大屏已连接' : '进入大屏 ↗'
          }}
        </button>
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
