<script setup lang="ts">
import { ref, onUnmounted, nextTick } from 'vue'
import { cueKeys, type Tracks } from '../../core'
import { cues, formats, inspectTrack } from '../../services/audio.js'
import { message, type Files, useActivity } from '../activity'
import EditorDialog from '../components/EditorDialog.vue'
import MixerControl from '../components/MixerControl.vue'
import PageHeading from '../components/PageHeading.vue'
import FilePicker from '../components/FilePicker.vue'
type Key = keyof Tracks
const admin = useActivity()
const picker = ref<InstanceType<typeof FilePicker>>()
const key = ref<Key>('idle')
const sample = ref<{ url: string; title: string; name: string }>()
const audio = ref<HTMLAudioElement>(),
  problem = ref('')
function pick(cue: Key) {
  key.value = cue
  picker.value!.open()
}
function edit(cue: Key, file?: File) {
  admin.run(async () => {
    const tracks = { ...admin.event.tracks }
    const files: Files = new Map()
    if (file) {
      await inspectTrack(file)
      const id = crypto.randomUUID()
      tracks[cue] = { key: id, name: file.name }
      files.set(id, file)
    } else delete tracks[cue]
    await admin.save({ tracks }, files)
  })
}
function listen(cue: Key) {
  admin.run(async () => {
    const track = admin.event.tracks[cue]!
    const file = await admin.asset(track.key)
    if (!file) throw Error('音频缺失')
    sample.value = { url: URL.createObjectURL(file), title: cues[cue], name: track.name }
    await nextTick()
    const player = audio.value!
    player.volume = admin.volume.volume
    player.play().catch((error) => {
      if (player === audio.value) problem.value = message(error)
    })
  })
}
function close() {
  audio.value?.pause()
  if (sample.value) URL.revokeObjectURL(sample.value.url)
  sample.value = undefined
  problem.value = ''
}
onUnmounted(close)
</script>
<template>
  <PageHeading />
  <div class="panel pad tagline wrap">
    <strong>播放音量</strong>
    <MixerControl />
  </div>
  <FilePicker ref="picker" :accept="formats.join(',')" @picked="edit(key, $event[0])" />
  <section class="panel">
    <div v-for="(cue, i) in cueKeys" :key="cue" class="flow">
      <span class="no">0{{ i + 1 }}</span>
      <div class="grow">
        <strong>{{ cues[cue] }}</strong>
        <div class="muted">
          {{ admin.event.tracks?.[cue]?.name || '未设置'
          }}{{ cue === 'idle' || cue === 'spin' ? ' · 循环' : '' }}
        </div>
      </div>
      <div class="tools">
        <button v-if="admin.event.tracks?.[cue]" data-do="listen" :data-i="i" @click="listen(cue)">
          试听
        </button>
        <template v-if="!admin.locked">
          <button data-do="track" :data-i="i" @click="pick(cue)">
            {{ admin.event.tracks?.[cue] ? '替换' : '选择音频' }}
          </button>
          <button
            v-if="admin.event.tracks?.[cue]"
            class="link dim"
            data-do="removeTrack"
            :data-i="i"
            @click="edit(cue)"
          >
            移除
          </button>
        </template>
      </div>
    </div>
  </section>
  <EditorDialog v-if="sample" :title="sample.title + ' · 试听'" @close="close">
    <p class="audition">{{ sample.name }}</p>
    <audio ref="audio" :src="sample.url" controls></audio>
    <p v-if="problem" class="alert">{{ problem }}</p>
  </EditorDialog>
</template>
