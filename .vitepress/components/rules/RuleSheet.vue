<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { data as stats } from '../../rules.data'
import { useLocale } from '../shared/locale'
import { calm, cssVar, fit } from '../shared/wire'
import { copies } from './copy'
import DomainCheck from './DomainCheck.vue'
import { allRules, type Answer, type Rule } from './sheet'

// 整份规则的缩印：一条规则一段墨，墨条长度就是域名各段的长度，粗细跟着底图走，合起来印成总条数。
// 查到的规则会被点亮；鼠标划过可以看是第几条、哪一类。

type Bar = Rule & { x: number; y: number; w: number }

const INKS = ['#eef1f8', '#8fb2ff', '#f5a3b0']
const NOTE_INKS = ['#1b3266', '#2a57b8', '#cf4460']

const { key } = useLocale()
const copy = computed(() => copies[key.value])
const count = stats.ads + stats.privacy + stats.unwelcome
const counts = [stats.ads, stats.privacy, stats.unwelcome]

const sheet = ref<HTMLElement>()
const base = ref<HTMLCanvasElement>()
const top = ref<HTMLCanvasElement>()
const blank = ref(false)
let bars: Bar[] = []
let unit = 3
let rowHeight = 10
let tone: (x: number, y: number) => number = () => 1
let found: Bar[] | null = null
let note: { bar: Bar; text: string; mono?: boolean } | null = null

/** 底图：把总条数写成大字，有字处印粗，空白处印细。窄屏把数字拉高，填满版面。 */
function plate(width: number, height: number) {
  const scale = 2
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(width / scale), height: Math.ceil(height / scale) })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const { width: w, height: h } = canvas
  const text = String(bars.length)
  const font = (size: number) => (ctx.font = `600 ${size}px ${cssVar('--awa-serif')}`)
  ctx.fillStyle = '#fff'
  ctx.filter = 'blur(1px)'
  font(100)
  const probe = ctx.measureText(text)
  font(100 * Math.min((w * 0.94) / probe.width, (h * 0.84) / probe.actualBoundingBoxAscent))
  const box = ctx.measureText(text)
  ctx.translate(w / 2, h / 2)
  ctx.scale(1, Math.min(1.7, (h * 0.84) / box.actualBoundingBoxAscent))
  ctx.fillText(text, -box.width / 2, (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2)
  const { data } = ctx.getImageData(0, 0, w, h)
  return (x: number, y: number) => data[(Math.min(h - 1, Math.floor(y / scale)) * w + Math.min(w - 1, Math.floor(x / scale))) * 4 + 3] / 255
}

const barWidth = (rule: Rule) => rule.lengths.reduce((sum, n) => sum + n * unit, 0) + (rule.lengths.length - 1) * unit * 0.7

function trace(path: Path2D, bar: Bar, thick?: number) {
  let x = bar.x
  const middle = bar.y + rowHeight / 2
  for (const n of bar.lengths) {
    const end = x + n * unit
    for (let p = x; p < end; p += 1.5) {
      const t = rowHeight * (thick ?? 0.13 + 0.69 * tone(p, middle))
      path.rect(p, middle - t / 2, Math.min(1.55, end - p), t)
    }
    x = end + unit * 0.7
  }
}

function paint() {
  const width = sheet.value?.clientWidth
  if (!width) return
  const gap = 2.8
  const wanted = width * (width < 700 ? 0.8 : 0.46)
  const length = bars.reduce((sum, bar) => sum + bar.lengths.reduce((a, b) => a + b, 0) + (bar.lengths.length - 1) * 0.7 + gap, 0)
  unit = Math.sqrt((width * wanted) / (length * 3.1))
  rowHeight = unit * 3.1

  // 排版：一行放满就换行，行内两端对齐
  let row: Bar[] = []
  let used = 0
  let y = 0
  const flush = (last?: boolean) => {
    const space = last ? unit * gap : (width - row.reduce((sum, bar) => sum + bar.w, 0)) / Math.max(1, row.length - 1)
    let x = 0
    for (const bar of row) {
      bar.x = x
      bar.y = y
      x += bar.w + space
    }
    row = []
    used = 0
    y += rowHeight
  }
  for (const bar of bars) {
    bar.w = barWidth(bar)
    if (used + bar.w > width) flush()
    row.push(bar)
    used += bar.w + unit * gap
  }
  flush(true)

  for (const canvas of [base.value!, top.value!]) canvas.style.height = `${Math.ceil(y + 1)}px`
  tone = plate(width, y)
  const { ctx } = fit(base.value!)
  const paths = INKS.map(() => new Path2D())
  for (const bar of bars) trace(paths[bar.kind], bar)
  paths.forEach((path, i) => {
    ctx.fillStyle = INKS[i]
    ctx.fill(path)
  })
  light()
}

/** 点亮查到的规则，并在旁边贴一张小签。 */
function light() {
  const { ctx, width } = fit(top.value!)
  base.value!.style.opacity = found ? '.26' : '1'
  const lit = found ?? (note ? [note.bar] : [])
  if (lit.length) {
    const path = new Path2D()
    for (const bar of lit) trace(path, bar, 0.82)
    ctx.fillStyle = '#fff'
    ctx.fill(path)
  }
  if (!note) return
  const { bar, text, mono } = note
  ctx.font = `15px ${mono ? cssVar('--awa-mono') : getComputedStyle(document.body).fontFamily}`
  ctx.textBaseline = 'middle'
  const w = ctx.measureText(text).width
  const x = Math.max(0, Math.min(width - w - 24, bar.x + bar.w / 2 - w / 2 - 12))
  const y = bar.y > 44 ? bar.y - 40 : bar.y + rowHeight + 8
  ctx.fillStyle = '#f8f7f5'
  ctx.fillRect(x, y, w + 24, 32)
  ctx.fillStyle = NOTE_INKS[bar.kind]
  ctx.fillText(text, x + 12, y + 17)
}

function onAnswer(answer: Answer | null) {
  found = answer?.hit ? [bars[answer.hit.rule.index]] : answer?.near.length ? answer.near.map(rule => bars[rule.index]) : null
  note = answer?.hit ? { bar: bars[answer.hit.rule.index], text: answer.hit.by, mono: true } : null
  light()
}

function onMove(event: PointerEvent) {
  if (found) return
  const box = sheet.value!.getBoundingClientRect()
  const x = event.clientX - box.left
  const y = event.clientY - box.top
  let near: Bar | null = null
  let distance = 14
  for (const bar of bars) {
    if (Math.abs(bar.y + rowHeight / 2 - y) > rowHeight * 0.6) continue
    const d = Math.max(0, bar.x - x, x - bar.x - bar.w)
    if (d < distance) {
      distance = d
      near = bar
    }
  }
  if (near === (note?.bar ?? null)) return
  note = near && { bar: near, text: copy.value.nth(near.index + 1, copy.value.kinds[near.kind]) }
  light()
}

function onLeave() {
  if (found || !note) return
  note = null
  light()
}

let resizer: ResizeObserver | undefined
let viewer: IntersectionObserver | undefined

onMounted(async () => {
  bars = allRules().map(rule => ({ ...rule, x: 0, y: 0, w: 0 }))
  if (!calm()) {
    // 第一次滚到时像打印机一样一行行印出来
    blank.value = true
    viewer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        blank.value = false
        viewer?.disconnect()
      },
      { rootMargin: '0px 0px -30% 0px' }
    )
    viewer.observe(sheet.value!)
  }
  await document.fonts.load(`600 100px ${cssVar('--awa-serif')}`, '0123456789').catch(() => {})
  if (!sheet.value) return
  let width = 0
  resizer = new ResizeObserver(() => {
    if (sheet.value!.clientWidth === width) return
    width = sheet.value!.clientWidth
    paint()
  })
  resizer.observe(sheet.value)
})

onBeforeUnmount(() => {
  resizer?.disconnect()
  viewer?.disconnect()
})
</script>

<template>
  <div class="rules">
    <DomainCheck class="find" @answer="onAnswer" />
    <div ref="sheet" class="sheet" :class="{ blank }" @pointermove="onMove" @pointerleave="onLeave">
      <canvas ref="base" class="base" role="img" :aria-label="copy.figure(count)"></canvas>
      <canvas ref="top" class="top" aria-hidden="true"></canvas>
    </div>
    <p class="key">
      <span v-for="(kind, i) in copy.kinds" :key="kind" :style="{ color: INKS[i] }"><i></i>{{ kind }} {{ counts[i] }}</span>
    </p>
  </div>
</template>

<style scoped>
.find {
  --awa-line: rgba(185, 198, 228, 0.5);
  --awa-rise: rgba(0, 0, 0, 0.16);
  --awa-soft: var(--awa-block-soft);
  margin-bottom: 26px;
}

.sheet {
  position: relative;
  aspect-ratio: 100 / 46;
  touch-action: pan-y;
}

@media (max-width: 747px) {
  .sheet {
    aspect-ratio: 100 / 80;
  }
}

canvas {
  display: block;
  width: 100%;
}

.top {
  position: absolute;
  inset: 0;
}

.base {
  clip-path: inset(0);
  transition: clip-path 1.5s steps(48);
}

.blank .base {
  clip-path: inset(0 0 100% 0);
  transition: none;
}

.key {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  margin-top: 18px;
  font-size: 14px;
}

.key i {
  display: inline-block;
  width: 18px;
  height: 3px;
  margin-right: 8px;
  background: currentColor;
  vertical-align: middle;
}
</style>
