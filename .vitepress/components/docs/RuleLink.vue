<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { copyText } from '../shared/clipboard'
import { useLocale } from '../shared/locale'
import { countCopy } from '../shared/track'
import { linkOf, restoreChoice } from '../subscribe/choice'
import { copies } from '../subscribe/copy'

// 一条订阅链接加复制按钮，跟着当前选择变。tool 是 SubData.ts 里的格式名。
const props = defineProps<{ tool: string }>()

const { key } = useLocale()
const copy = computed(() => copies[key.value])
const link = computed(() => linkOf(props.tool))
const state = ref<'idle' | 'copied' | 'failed'>('idle')
let timer: ReturnType<typeof setTimeout> | undefined

async function take() {
  state.value = (await copyText(link.value)) ? 'copied' : 'failed'
  clearTimeout(timer)
  timer = setTimeout(() => (state.value = 'idle'), state.value === 'copied' ? 1800 : 6000)
  if (state.value === 'copied') countCopy(props.tool)
}

onMounted(restoreChoice)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="link">
    <code>{{ link }}</code>
    <button type="button" @click="take">{{ state === 'copied' ? copy.copied : copy.copy }}</button>
    <p v-if="state === 'failed'" role="alert">{{ copy.copyFailed }}</p>
    <span class="awa-sr" role="status">{{ state === 'copied' ? copy.copied : '' }}</span>
  </div>
</template>

<style scoped>
.link {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px 20px;
  align-items: center;
  margin: 16px 0;
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  padding: 10px 10px 10px 18px;
  background: var(--awa-rise);
}

/* 选择条里的那条是整页的主角，用铺色 */
.link.solid {
  border: 0;
  padding: 16px 18px;
  background: var(--awa-block);
  color: var(--awa-block-ink);
}

/* 覆盖正文里行内代码的样式 */
.link code {
  padding: 0 !important;
  background: none !important;
  color: inherit;
  font: 14px/1.65 var(--awa-mono) !important;
  overflow-wrap: anywhere;
}

button {
  min-height: 44px;
  border-radius: 3px;
  padding: 0 20px;
  background: var(--awa-btn);
  color: var(--awa-btn-ink);
  font-size: 15px;
  font-weight: 600;
}

.solid button {
  background: var(--awa-block-ink);
  color: var(--awa-block);
}

p {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 14px;
}

@media (max-width: 760px) {
  .link {
    grid-template-columns: minmax(0, 1fr);
    padding: 14px;
  }
}
</style>
