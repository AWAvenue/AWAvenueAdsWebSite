<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useLocale } from '../shared/locale'
import { calm } from '../shared/wire'
import { useScene, type Scene } from './useScene'
import sky from './layers/sky2.webp'
import mask from './layers/mask2.webp'
import fore from './layers/fore2.webp'
import sway from './layers/sway2.webp'

// 页尾：logo 的原照片。走到这里时先描出枫叶，再把名字一笔一画竖着写出来，写完起一阵风。
const props = defineProps<{ label: string }>()

const LEAF = { x: 806, y: 742, size: 520 } // 枫叶在照片里的中心与边长（画面单位）
const LEAF_TIME = 2100 // 描完枫叶才开始写字，和下面样式里的延迟一致

const { key } = useLocale()
const area = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const leaf = ref<SVGSVGElement>()
const sign = ref<HTMLElement>()
const state = ref<'wait' | 'draw' | 'done'>('wait')
const name = shallowRef('')
let scene: Scene | undefined
let windTimer: ReturnType<typeof setTimeout> | undefined
let watcher: IntersectionObserver | undefined

function place() {
  if (!scene || !area.value || !leaf.value) return
  const { view } = scene
  const height = area.value.offsetHeight
  const size = Math.min((LEAF.size * view.W) / (view.w * 1387), innerWidth * 0.8, height * 0.74)
  const [x, y] = scene.project(LEAF.x, LEAF.y)
  leaf.value.style.cssText = `width:${size}px;height:${size}px;transform:translate(${x - size / 2}px,${y - size / 2}px)`

  // 名字竖写在枫叶左边：窄屏放在枫叶与屏幕边缘正中，宽屏离枫叶一个固定的距离
  const svg = sign.value?.firstElementChild as SVGSVGElement | null
  if (!svg) return
  const box = svg.viewBox.baseVal
  const room = x - size * 0.32
  const narrow = innerWidth < height * 1.25
  const tall = narrow ? Math.min(height * 0.66, (room * 0.74 * box.height) / box.width) : height * 0.7
  const wide = (tall * box.width) / box.height
  const center = narrow ? room / 2 + 4 : x - size * 0.77
  svg.style.cssText = `width:${wide}px;height:${tall}px;transform:translate(${center - wide / 2}px,${height * 0.455 - tall / 2}px)`
}

function wind(delay: number) {
  clearTimeout(windTimer)
  const writing = Number((sign.value?.firstElementChild as SVGSVGElement | null)?.dataset.ms ?? 0)
  windTimer = setTimeout(() => scene?.breeze(1.7), delay + writing)
}

function draw() {
  if (state.value !== 'wait') return
  state.value = 'draw'
  wind(LEAF_TIME)
}

/** 点名字：重写一遍。 */
function rewrite() {
  if (state.value !== 'draw' || calm()) return
  for (const animation of sign.value!.getAnimations({ subtree: true })) animation.currentTime = LEAF_TIME
  wind(0)
}

useScene({
  canvas,
  area,
  layers: { sky, mask, fore, sway },
  options: () => ({ road: false, origin: [829, 700], y0: 0.1, y1: 0.2, cx: 0.5977, onframe: place }),
  progress: () => 1 - area.value!.getBoundingClientRect().top / innerHeight,
  lazy: true,
  ready: created => {
    scene = created
    place()
  }
})

onMounted(async () => {
  if (calm()) state.value = 'done'
  const module = key.value === 'zh_TW' ? await import('./name-tc.svg?raw') : await import('./name-sc.svg?raw')
  if (!area.value) return
  name.value = module.default
  requestAnimationFrame(place)
  watcher = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio <= 0.45) return
      watcher?.disconnect()
      draw()
    },
    { threshold: [0.45, 0.5] }
  )
  watcher.observe(area.value)
})

onBeforeUnmount(() => {
  clearTimeout(windTimer)
  watcher?.disconnect()
})
</script>

<template>
  <section ref="area" class="end" :class="state">
    <canvas ref="canvas" role="img" :aria-label="props.label"></canvas>
    <svg ref="leaf" class="leaf" viewBox="0 0 100 100" aria-hidden="true">
      <path
        pathLength="1"
        d="M45 61.5 23.3 56.6 36.4 54.7 24.8 43.4C27.5 42.6 29.3 41 29.5 38 29.8 33.5 27.6 30 25.8 26.7 30 30 35.5 34.6 39.6 33.2 41.3 32.6 41.8 31.4 42.3 30.2L48 39 54 24.2C56.5 27.2 61 27.6 65 23.6L69.3 18.7C68 23.2 66.6 28.6 68.3 31.8 69.4 33.6 71 34 73 34.2L62.7 47.3 73 47.5C71.2 50 71.3 52 74 53.8L84.5 60.3C79 61.5 73.4 63 71.8 66.6L70.8 69.3 55 65.3 59.3 76Z"
      />
      <path class="vein" pathLength="1" d="M45 61.5Q39 74 31.3 80.8M45 61.5 36.8 39M45 61.5 57.5 39.4M45 61.5 66.6 57.2" />
    </svg>
    <div ref="sign" class="sign" @click="rewrite" v-html="name"></div>
  </section>
</template>

<style scoped>
.end {
  position: relative;
  height: 92vh;
  height: 92svh;
  min-height: 560px;
  overflow: hidden;
  background: linear-gradient(#eef1f6, #f6eef0 58%, var(--awa-bg) 64%);
}

.dark .end {
  background: linear-gradient(#22405f, #6d7f9d 40%, #a08ea3 55%, var(--awa-bg) 64%);
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.6s;
  touch-action: pan-y;
}

canvas.ready {
  opacity: 1;
}

.end :deep(svg) {
  position: absolute;
  left: 0;
  top: 0;
  overflow: visible;
  fill: none;
  stroke: var(--awa-ink);
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.dark .end :deep(svg) {
  stroke: #fff;
}

.leaf {
  stroke-width: 2.5;
}

.leaf path {
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
}

.wait .leaf path {
  stroke-dashoffset: 1;
}

.draw .leaf path {
  transition: stroke-dashoffset 1.7s 0.25s cubic-bezier(0.5, 0.1, 0.3, 1);
}

.draw .leaf .vein {
  transition: stroke-dashoffset 0.8s 1.7s ease-out;
}

/* 白天的名字压在网点上，垫一圈纸色 */
.sign :deep(.halo) {
  stroke: var(--awa-bg);
  stroke-width: 250;
  opacity: 0.82;
}

.dark .sign :deep(.halo) {
  display: none;
}

.sign {
  cursor: default;
}

.wait .sign :deep(.pen) {
  opacity: 0;
}

.draw .sign :deep(.pen) {
  stroke-dasharray: 1 2;
  animation: pen var(--t) calc(2.1s + var(--d)) cubic-bezier(0.4, 0.1, 0.45, 1) both;
}

@media (max-width: 760px) {
  .end {
    height: 64svh;
    min-height: 420px;
  }
}
</style>

<style>
/* 笔画：先藏着，轮到它时沿中线露出来 */
@keyframes pen {
  0% {
    opacity: 0;
    stroke-dashoffset: 1;
  }

  1%,
  100% {
    opacity: 1;
  }

  100% {
    stroke-dashoffset: 0;
  }
}
</style>
