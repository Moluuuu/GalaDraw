<script setup lang="ts">
import { ref } from 'vue'
import type { DrawEvent } from '../../core'
import { useActivity, type Files } from '../activity'
import { imageType, setImage } from '../files'
import EditorDialog from './EditorDialog.vue'
const props = defineProps<{ current?: DrawEvent }>()
const emit = defineEmits<{ close: [] }>()
const admin = useActivity()
const title = ref(props.current?.title ?? '')
const headline = ref(props.current?.headline ?? '')
async function submit(data: FormData) {
  const files: Files = new Map()
  const values = {
    title: title.value,
    headline: headline.value,
    logo: await setImage(data, 'logo', props.current?.logo, files),
  }
  if (props.current) await admin.save(values, files)
  else await admin.create({ ...values, id: crypto.randomUUID(), people: [], prizes: [] }, files)
}
</script>
<template>
  <EditorDialog
    :title="current ? '编辑活动' : '新建活动'"
    ok="保存"
    :submit="submit"
    @close="emit('close')"
  >
    <label class="field">
      <span>活动名称</span>
      <input name="title" v-model="title" required maxlength="60" />
    </label>
    <label class="field">
      <span>大屏主标题</span>
      <input
        name="headline"
        v-model="headline"
        placeholder="留空时显示正在抽取的人数"
        maxlength="36"
      />
    </label>
    <label class="field">
      <span>企业 Logo</span>
      <input type="file" name="logo" :accept="imageType" />
    </label>
    <label v-if="current?.logo" class="row">
      <input name="clear" type="checkbox" />
      移除现有 Logo
    </label>
  </EditorDialog>
</template>
