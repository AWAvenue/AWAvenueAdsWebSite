<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useData } from 'vitepress'
import { currentSeason, type Season } from './seasons'

// 季节彩蛋的外壳：判断日期、按需加载、导航栏里的开关。系统要求减少动态效果时整个不出现。
const SkiGame = defineAsyncComponent(() => import('./SkiGame.vue'))

const { lang } = useData()
const stage = ref<HTMLElement>()
const season = shallowRef<Season>()
const active = ref(false)
const game = shallowRef<{ look: number; resume: () => void }>()
const copy = computed(() => season.value && (season.value.labels[lang.value] || season.value.labels['zh-CN']))
const label = computed(() => copy.value?.[active.value ? 'on' : 'off'])
const storageKey = computed(() => `awa-season-${season.value?.id}`)

let stop: (() => void) | undefined
let unmounted = false

async function start() {
  active.value = true
  const module = await season.value!.load()
  const layout = stage.value?.closest<HTMLElement>('.Layout')
  const shelf = layout?.querySelector<HTMLElement>('.now-strip')
  if (unmounted || stop || !active.value || !stage.value || !layout || !shelf) return
  stop = module.start({
    stage: stage.value,
    layout,
    shelf,
    hint: copy.value!.hint,
    play: (look, resume) => (game.value = { look, resume })
  })
}

function leaveGame() {
  game.value?.resume()
  game.value = undefined
}

function halt() {
  active.value = false
  stop?.()
  stop = undefined
}

function toggle() {
  if (active.value) halt()
  else start()
  try {
    localStorage.setItem(storageKey.value, active.value ? 'on' : 'off')
  } catch {}
}

onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  season.value = currentSeason()
  if (!season.value) return
  try {
    if (localStorage.getItem(storageKey.value) === 'off') return
  } catch {}
  // 等首屏忙完再开始
  const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 300))
  idle(() => {
    if (!unmounted && !stop) start()
  })
})

onBeforeUnmount(() => {
  unmounted = true
  halt()
})
</script>

<template>
  <div ref="stage" aria-hidden="true"></div>
  <SkiGame v-if="game" :look="game.look" :lang="lang" @close="leaveGame" />
  <!-- 开关放进导航栏图标那一排，位置在 Layout.vue 里预留 -->
  <Teleport v-if="season" to="#awa-season-switch">
    <button class="season-switch" :class="{ active }" type="button" :title="label" :aria-label="label" @click="toggle">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="season.icon" /></svg>
    </button>
  </Teleport>
</template>

<style scoped>
.season-switch {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  overflow: hidden;
  color: var(--vp-c-text-3);
  animation: season-switch-in 0.4s ease-out;
  transition: color 0.25s;
}

/* 出现时慢慢撑开，旁边的图标不会突然跳一下 */
@keyframes season-switch-in {
  from {
    width: 0;
    opacity: 0;
  }
}

.season-switch.active {
  color: var(--vp-c-text-2);
}

.season-switch:hover,
.season-switch:focus-visible {
  color: var(--vp-c-text-1);
}

.season-switch svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
