<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { copyText } from '../shared/clipboard'
import { useLocale } from '../shared/locale'
import { countCopy } from '../shared/track'
import { choice, linkOf, total, variant } from '../subscribe/choice'
import { copies as subscribeCopies } from '../subscribe/copy'
import ChoiceBar from './ChoiceBar.vue'
import { copies } from './copy'

// Mihomo 教程的配置片段：格式、范围、线路一变，片段跟着变，改动的那几行亮一下。
// 三个按钮的 id 是对外的稳定锚点（Mihomo.html#classical 等），打开时直接选中对应格式。
const formats = { classical: 'clashClassical', mrs: 'clashMrs', yaml: 'clash' } as const
type Anchor = keyof typeof formats
const anchors = Object.keys(formats) as Anchor[]

const { key } = useLocale()
const copy = computed(() => copies[key.value])
const names = computed(() => subscribeCopies[key.value])
const anchor = ref<Anchor>('classical')

const lines = computed(() => {
  const url = linkOf(formats[anchor.value])
  return [
    'rule-providers:',
    '  awa_ads:',
    '    type: http',
    `    behavior: ${anchor.value === 'classical' ? 'classical' : 'domain'}`,
    `    format: ${anchor.value === 'mrs' ? 'mrs' : 'yaml'}`,
    `    path: ./rule_providers/${url.split('/').pop()}`,
    `    url: "${url}"`,
    '    interval: 86400',
    'rules:',
    '  - RULE-SET,awa_ads,REJECT'
  ]
})
/** 键名和其余部分分开，键名用链接色。 */
const parts = (line: string) => line.match(/^(\s*)([\w-]+)(:.*)$/)?.slice(1) ?? [line, '', '']

const changed = ref<number[]>([])
let changedTimer: ReturnType<typeof setTimeout> | undefined

function pick(name: Anchor) {
  anchor.value = name
  if (choice.card === 'clash') choice.format = formats[name]
}

function readHash() {
  const name = location.hash.slice(1) as Anchor
  if (anchors.includes(name)) pick(name)
}

const state = ref<'idle' | 'copied' | 'failed'>('idle')
let stateTimer: ReturnType<typeof setTimeout> | undefined
async function take() {
  state.value = (await copyText(lines.value.join('\n') + '\n')) ? 'copied' : 'failed'
  clearTimeout(stateTimer)
  stateTimer = setTimeout(() => (state.value = 'idle'), state.value === 'copied' ? 1800 : 6000)
  if (state.value === 'copied') countCopy(formats[anchor.value])
}

onMounted(() => {
  // 在订阅区选过 Clash 的，沿用那边的格式
  const chosen = anchors.find(name => choice.card === 'clash' && formats[name] === choice.format)
  if (chosen) anchor.value = chosen
  readHash()
  addEventListener('hashchange', readHash)
  watch(lines, (now, before) => {
    changed.value = now.flatMap((line, i) => (line === before[i] ? [] : [i]))
    clearTimeout(changedTimer)
    changedTimer = setTimeout(() => (changed.value = []), 900)
  })
})

onBeforeUnmount(() => {
  removeEventListener('hashchange', readHash)
  clearTimeout(changedTimer)
  clearTimeout(stateTimer)
})
</script>

<template>
  <div class="config">
    <ChoiceBar>
      <div class="awa-seg" role="group" :aria-label="names.formatLabel">
        <button v-for="name in anchors" :id="name" :key="name" type="button" :aria-pressed="name === anchor" @click="pick(name)">{{ names.formats[formats[name]] }}</button>
      </div>
    </ChoiceBar>
    <pre tabindex="0"><code><span v-for="(line, i) in lines" :key="i" :class="{ changed: changed.includes(i) }">{{ parts(line)[0] }}<i>{{ parts(line)[1] }}</i>{{ parts(line)[2] }}{{ '\n' }}</span></code></pre>
    <div class="foot">
      <span>{{ names.plans[variant] }} · {{ total }} {{ names.unit }}</span>
      <button type="button" @click="take">{{ state === 'copied' ? names.copied : copy.copyConfig }}</button>
      <span class="awa-sr" role="status">{{ state === 'copied' ? names.copied : '' }}</span>
      <p v-if="state === 'failed'" role="alert">{{ copy.copyFailed }}</p>
    </div>
  </div>
</template>

<style scoped>
.config {
  margin: 20px 0;
  overflow: hidden;
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  background: var(--awa-rise);
}

.awa-seg button {
  scroll-margin-top: calc(var(--vp-nav-height) + 90px);
}

pre {
  margin: 0;
  overflow-x: auto;
  border-block: 1px solid var(--awa-hair);
  padding: 20px 22px;
  font: 14px/1.75 var(--awa-mono);
}

/* 覆盖正文里行内代码的样式 */
pre code {
  padding: 0 !important;
  background: none !important;
  font-size: inherit !important;
}

pre span {
  transition: color 0.4s;
}

pre i {
  color: var(--awa-link);
  font-style: normal;
}

pre .changed,
pre .changed i {
  color: var(--awa-cut);
  transition: none;
}

.foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  padding: 12px 18px;
  color: var(--awa-soft);
  font-size: 14px;
}

.foot p {
  width: 100%;
  margin: 0;
}

.foot button {
  min-height: 40px;
  margin-left: auto;
  border-radius: 3px;
  padding: 0 20px;
  background: var(--awa-btn);
  color: var(--awa-btn-ink);
  font-size: 15px;
  font-weight: 600;
}
</style>
