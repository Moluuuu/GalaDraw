<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch } from 'vue'
import { activeScene } from '../../scenes'
import type { Prize } from '../../core'
import { useActivity, type Files, message } from '../activity'
import { imageType, setImage } from '../files'
import EditorDialog from './EditorDialog.vue'
const props = defineProps<{ prize?: Prize }>()
const emit = defineEmits<{ close: [] }>()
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
watch(placement, paint)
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
  version++
})
async function submit(data: FormData) {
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
}
</script>
<template>
  <EditorDialog
    :title="p ? '编辑奖品' : '添加奖品'"
    ok="保存"
    wide
    :submit="submit"
    @close="emit('close')"
  >
    <div class="prize-editor">
      <div>
        <label class="field">
          <span>奖品名称</span>
          <input name="name" v-model="name" required maxlength="48" />
        </label>
        <div class="two">
          <label class="field">
            <span>奖品数量</span>
            <input type="number" min="1" name="quantity" v-model.number="quantity" required />
          </label>
          <label class="field">
            <span>每次抽取人数</span>
            <input type="number" min="1" name="batchSize" v-model.number="batchSize" required />
          </label>
        </div>
        <label class="field">
          <span>奖品图片</span>
          <input ref="input" name="image" type="file" :accept="imageType" @change="update" />
        </label>
        <label v-if="p?.image" class="row">
          <input v-model="clear" name="clear" type="checkbox" @change="update" />
          移除图片
        </label>
      </div>
      <div>
        <canvas ref="canvas" class="preview" :hidden="!activeScene.preview"></canvas>
        <p v-if="warning" class="alert">{{ warning }}</p>
        <label class="field">
          <span>图片大小</span>
          <input v-model.number="placement.scale" name="scale" type="range" min="10" max="250" />
        </label>
        <div class="two">
          <label class="field">
            <span>水平位置</span>
            <input v-model.number="placement.x" name="x" type="range" min="-100" max="100" />
          </label>
          <label class="field">
            <span>垂直位置</span>
            <input v-model.number="placement.y" name="y" type="range" min="-100" max="100" />
          </label>
        </div>
      </div>
    </div>
  </EditorDialog>
</template>
