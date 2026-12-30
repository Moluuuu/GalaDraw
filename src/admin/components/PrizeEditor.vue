<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch } from 'vue'
import { activeScene } from '../../scenes'
import type { Prize } from '../../core'
import { useActivity, type Files, message } from '../activity'
import { imageType, setImage } from '../files'
import NumberField from './NumberField.vue'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ prize?: Prize }>()
const emit = defineEmits<{ close: []; saved: [id: string] }>()
const admin = useActivity()
const p = props.prize
const name = ref(p?.name ?? '')
const quantity = ref(p?.quantity ?? 1)
const batchSize = ref(p?.batchSize ?? 1)
const placement = reactive({ scale: p?.scale ?? 100, x: p?.x ?? 0, y: p?.y ?? 0 })
const canvas = ref<HTMLCanvasElement>(),
  input = ref<HTMLInputElement>()
const clear = ref(false),
  warning = ref('')
let preview: Awaited<ReturnType<NonNullable<typeof activeScene.preview>>> | undefined
let version = 0
function paint() {
  preview?.paint({ ...placement })
}
const expanded = ref(false)
const adjusting = ref(false)
function reset() {
  Object.assign(placement, { x: 0, y: 0, scale: 100 })
}
watch([placement, name, quantity, batchSize, clear], () => (admin.dirty = true))
watch(placement, paint)
let start: { x: number; y: number; left: number; top: number } | undefined
function down(e: PointerEvent) {
  canvas.value!.setPointerCapture(e.pointerId)
  start = { left: e.clientX, top: e.clientY, x: placement.x, y: placement.y }
}
function move(e: PointerEvent) {
  const c = canvas.value!
  if (!start || !preview?.dragUnit || !c.hasPointerCapture(e.pointerId)) return
  const fit = getComputedStyle(c).objectFit === 'contain' ? Math.min : Math.max
  const ratio = fit(c.clientWidth / c.width, c.clientHeight / c.height)
  const clamp = (n: number) => Math.max(-100, Math.min(100, Math.round(n)))
  placement.x = clamp(start.x + (e.clientX - start.left) / ratio / preview.dragUnit.x)
  placement.y = clamp(start.y + (e.clientY - start.top) / ratio / preview.dragUnit.y)
}
function close() {
  if (!admin.busy && admin.canLeave()) emit('close')
}
function escape(e: KeyboardEvent) {
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
  if (expanded.value) expanded.value = false
  else if (adjusting.value) adjusting.value = false
  else close()
}
onMounted(() => window.addEventListener('keydown', escape))
function pick() {
  admin.dirty = true
  clear.value = false
  void update()
}
function clearImage() {
  input.value!.value = ''
  void update()
}
async function update() {
  if (!preview) return
  const seq = ++version
  try {
    const file =
      input.value?.files?.[0] || (p?.image && !clear.value ? await admin.asset(p.image) : null)
    const next = file ? await createImageBitmap(file) : null
    try {
      if (seq !== version) return
      warning.value = ''
      preview.setImage(next)
      paint()
    } finally {
      next?.close()
    }
  } catch (err) {
    if (seq === version) warning.value = message(err)
  }
}
onMounted(async () => {
  if (!activeScene.preview) return
  try {
    preview = await activeScene.preview(canvas.value!)
    if (canvas.value) await update()
  } catch (err) {
    warning.value = message(err)
  }
})
onUnmounted(() => {
  window.removeEventListener('keydown', escape)
  const wasDirty = admin.dirty
  admin.dirty = false
  if (wasDirty) void admin.refresh()
  version++
})
function submit(e: Event) {
  const data = new FormData(e.target as HTMLFormElement)
  admin.run(async () => {
    const files: Files = new Map()
    const item = {
      ...p,
      id: p?.id ?? crypto.randomUUID(),
      name: name.value,
      quantity: quantity.value,
      batchSize: batchSize.value,
      image: await setImage(data, 'image', p?.image, files),
      ...placement,
    }
    if (item.batchSize > item.quantity) throw Error('每次抽取人数不能超过奖品数量')
    const prizes = admin.event.prizes.slice()
    if (p) prizes[prizes.indexOf(p)] = item
    else prizes.push(item)
    await admin.save({ prizes }, files)
    admin.dirty = false
    emit('saved', item.id)
  })
}
</script>
<template>
  <form class="panel prize-editor" @submit.prevent="submit">
    <div class="tagline">
      <h2>{{ p ? '编辑奖品' : '添加奖品' }}</h2>
      <button type="button" class="link dim" aria-label="关闭编辑" @click="close">
        <AppIcon name="close" />
      </button>
    </div>
    <div v-if="activeScene.preview" class="monitor" :class="{ expanded }">
      <canvas ref="canvas" class="preview" @pointerdown="down" @pointermove="move" />
      <span>大屏预览</span>
      <button
        type="button"
        :aria-label="expanded ? '收起预览' : '放大预览'"
        @click="expanded = !expanded"
      >
        <AppIcon :name="expanded ? 'close' : 'expand'" />
      </button>
    </div>
    <p v-if="warning" class="alert">{{ warning }}</p>
    <div class="picture-tools">
      <label class="row scale">
        图片大小
        <input v-model.number="placement.scale" name="scale" type="range" min="10" max="250" />
        <output>{{ placement.scale }}%</output>
      </label>
      <div class="image-tools row">
        <input hidden ref="input" name="image" type="file" :accept="imageType" @change="pick" />
        <button type="button" class="link" @click="input?.click()">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="9" cy="9" r="1.6" />
            <path d="m3 19 5-5 3 3 5-6 5 6" />
          </svg>
          {{ p?.image ? '更换图片' : '上传图片' }}
        </button>
        <button type="button" class="link" @click="reset">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
          >
            <path d="M4 10a8 8 0 1 1 0 5M4 4v6h6" />
          </svg>
          重置位置
        </button>
        <button
          type="button"
          class="link"
          :aria-expanded="adjusting"
          aria-controls="image-options"
          @click="adjusting = !adjusting"
        >
          图片选项
          <AppIcon name="down" />
        </button>
      </div>
      <div v-show="adjusting" id="image-options" class="options">
        <label v-for="axis in ['x', 'y'] as const" :key="axis" class="row">
          {{ axis === 'x' ? '水平位置' : '垂直位置' }}
          <input v-model.number="placement[axis]" :name="axis" type="range" min="-100" max="100" />
          <output>{{ placement[axis] }}</output>
        </label>
        <label class="row">
          <input v-model="clear" name="clear" type="checkbox" @change="clearImage" />
          移除图片
        </label>
      </div>
    </div>
    <label class="field">
      <span>奖品名称</span>
      <input name="name" v-model="name" required maxlength="48" />
    </label>
    <div class="two">
      <NumberField label="奖品数量" name="quantity" v-model="quantity" />
      <NumberField
        :label="p?.group ? '拆分后每次抽取' : '每次抽取'"
        name="batchSize"
        v-model="batchSize"
      />
    </div>
    <div class="footer">
      <button type="button" @click="close">取消</button>
      <button type="submit" class="primary" :disabled="admin.busy">
        {{ p ? '保存修改' : '添加奖品' }}
      </button>
    </div>
  </form>
</template>
