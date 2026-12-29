<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { createRun, ground, slopeAt } from './skiRun'
import { drawArms, drawLook, LEAF } from './snowman'

// 冬日限定小游戏「滑雪大逃亡」：点首页的雪人进来。规则在 skiRun.ts，这里只管画面和操作。
const props = defineProps<{ look: number; lang: string }>()
const emit = defineEmits<{ close: [] }>()

const copies = {
  'zh-CN': {
    title: '滑雪大逃亡',
    tip: '点按或空格起跳，空中按住后空翻。踩扁弹窗算拦截。',
    blocked: '已拦截',
    over: '被广告淹没了',
    score: '得分',
    best: '最佳',
    record: '新纪录！',
    flips: '空翻',
    again: '再滑一次',
    close: '回首页',
    ads: ['恭喜中奖', '立即下载', '开屏 5 秒', '摇一摇', '红包到账', '一键加速']
  },
  'zh-TW': {
    title: '滑雪大逃亡',
    tip: '點一下或按空白鍵起跳，在空中按住可以後空翻。踩扁彈窗就算攔截。',
    blocked: '已攔截',
    over: '被廣告淹沒了',
    score: '得分',
    best: '最佳',
    record: '新紀錄！',
    flips: '空翻',
    again: '再滑一次',
    close: '回首頁',
    ads: ['恭喜中獎', '立即下載', '倒數 5 秒', '搖一搖', '限時優惠', '一鍵加速']
  },
  'en-US': {
    title: 'Ski Escape',
    tip: 'Tap or press Space to jump, hold in the air to backflip. Stomp a popup to block it.',
    blocked: 'Blocked',
    over: 'Buried in ads',
    score: 'Score',
    best: 'Best',
    record: 'New record!',
    flips: 'Flips',
    again: 'Ski again',
    close: 'Back to home',
    ads: ['You won!', 'Download', 'Skip in 5s', 'Shake me', 'Free gift', 'Boost now']
  }
} as const

const copy = computed(() => copies[props.lang as keyof typeof copies] || copies['zh-CN'])
const dialog = ref<HTMLDialogElement>()
const canvas = ref<HTMLCanvasElement>()
const hud = reactive({ metres: 0, blocked: 0, leaves: 0, flips: 0, score: 0, best: 0, over: false, record: false, tip: true })
const bestKey = 'awa-ski-best'

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  color: string
}

let run = createRun()
let holding = false
let frame = 0
let last = 0
let rest = 0
let clock = 0
let endedAt = 0
let camera = 0 // 镜头纵向位置，跟随时稍微滞后
let shake = 0
let bits: Bit[] = []
let notes: { x: number; y: number; text: string; t: number }[] = []

const TAU = Math.PI * 2
const rand = (min: number, max: number) => min + Math.random() * (max - min)
/** 固定的伪随机：同一个位置每帧画出来都一样。 */
const hash = (n: number) => {
  const value = Math.sin(n * 127.1) * 43758.5453
  return value - Math.floor(value)
}
const stars = Array.from({ length: 70 }, (_, i) => [hash(i + 1), hash(i + 101) * 0.6, 0.5 + hash(i + 201) * 0.9])
const flakes = Array.from({ length: 60 }, (_, i) => [hash(i + 301), hash(i + 401), 0.6 + hash(i + 501)])

function restart() {
  run = createRun()
  camera = run.state.y
  holding = false
  endedAt = rest = shake = 0
  bits = []
  notes = []
  Object.assign(hud, { over: false, record: false, tip: true, metres: 0, blocked: 0, leaves: 0, flips: 0 })
  canvas.value?.focus()
}

function finish() {
  endedAt = clock
  hud.score = run.score()
  hud.flips = run.state.flips
  hud.record = hud.score > hud.best
  if (hud.record) {
    hud.best = hud.score
    try {
      localStorage.setItem(bestKey, String(hud.best))
    } catch {}
  }
  hud.over = true
}

function press() {
  if (hud.over) return
  holding = true
  if (run.press()) hud.tip = run.state.x < 1600
}

function onKey(event: KeyboardEvent) {
  if (!['Space', 'ArrowUp', 'KeyW'].includes(event.code) || (event.target as HTMLElement).closest('button')) return
  event.preventDefault()
  if (event.repeat) return
  if (hud.over && clock - endedAt > 0.6) restart()
  else press()
}

const release = () => (holding = false)

function burst(x: number, y: number, count: number, color: string, power = 220) {
  for (let i = 0; i < count; i++) {
    bits.push({ x, y, vx: rand(-power, power) + run.state.speed * 0.5, vy: rand(-power * 1.3, 40), r: rand(1.5, 4.5), life: rand(0.4, 0.9), color })
  }
}

function react() {
  const { state } = run
  for (const event of state.events.splice(0)) {
    if (event === 'land') burst(state.x, state.y, 8, '#e9ebf2', 120)
    if (event === 'crash') {
      burst(state.x, state.y - 10, 26, '#e9ebf2')
      shake = 0.35
    }
    if (event === 'block' || event === 'smash') {
      burst(state.x, state.y - 10, 14, event === 'smash' ? '#f0b4c0' : '#8ab4f0')
      notes.push({ x: state.x, y: state.y - 70, text: `${copy.value.blocked} +1`, t: 0 })
    }
    if (event === 'flip') {
      burst(state.x, state.y, 18, '#f0b4c0', 160)
      notes.push({ x: state.x, y: state.y - 90, text: `${copy.value.flips} ×${state.flips}`, t: 0 })
    }
    if (event === 'leaf') burst(state.x + 10, state.y - 40, 3, '#d9728c', 90)
    if (event === 'over') finish()
  }
}

function update(dt: number) {
  clock += dt
  rest += dt
  while (rest >= 1 / 120) {
    run.step(1 / 120, holding)
    rest -= 1 / 120
  }
  react()
  const { state } = run
  camera += (state.y - camera) * Math.min(1, dt * 7)
  shake = Math.max(0, shake - dt)
  if (!state.air && !state.over && Math.random() < dt * 60) {
    bits.push({ x: state.x - 16, y: state.y, vx: state.speed * 0.4, vy: rand(-90, -20), r: rand(1, 3), life: 0.5, color: state.boost > 0 ? '#f0b4c0' : '#e9ebf2' })
  }
  for (const bit of bits) {
    bit.life -= dt
    bit.vy += 600 * dt
    bit.x += bit.vx * dt
    bit.y += bit.vy * dt
  }
  bits = bits.filter(bit => bit.life > 0)
  for (const note of notes) note.t += dt
  notes = notes.filter(note => note.t < 1)
  hud.metres = run.metres()
  hud.blocked = state.blocked
  hud.leaves = state.leaves
  if (state.x > 2600) hud.tip = false
}

// —— 画面 ——

const leafPath = new Path2D(LEAF)
const skiPath = new Path2D('M-32-2H28Q36-3 39-10')
const treeSnow = new Path2D('M0-112 14-87Q4-93-2-86-8-92-13-88ZM-24-48Q-10-56 0-49 12-56 25-48L19-58Q0-64-19-58Z')
const treePath = new Path2D('M0-112 22-72H13L32-36H19L40 0H-40L-19-36H-32L-13-72H-22Z')

function paintPopup(ctx: CanvasRenderingContext2D, w: number, h: number, label: number) {
  const accent = ['#d9728c', '#2f66b0', '#e8925a', '#7a6690', '#c9435f', '#3f8f7a'][label]
  ctx.fillStyle = '#fbfafc'
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h, w, h, 6)
  ctx.fill()
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h, w, 13, [6, 6, 0, 0])
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  ctx.stroke(new Path2D(`M${w / 2 - 10} ${4 - h}l5 5m0-5l-5 5`))
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 12px system-ui, sans-serif'
  ctx.fillStyle = '#262736'
  ctx.fillText(copy.value.ads[label], 0, h > 60 ? -h * 0.58 : -h * 0.36, w - 8)
  if (h > 60) {
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.roundRect(-w * 0.32, -24, w * 0.64, 14, 7)
    ctx.fill()
  }
}

// 弹窗墙一次有几十张，每种只画一遍存成贴图
const sprites = new Map<string, HTMLCanvasElement>()
function drawPopup(ctx: CanvasRenderingContext2D, w: number, h: number, label: number) {
  const key = `${w}-${h}-${label}`
  let sprite = sprites.get(key)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = w * 3
    sprite.height = h * 3
    const brush = sprite.getContext('2d')!
    brush.scale(3, 3)
    brush.translate(w / 2, h)
    paintPopup(brush, w, h, label)
    sprites.set(key, sprite)
  }
  ctx.drawImage(sprite, -w / 2, -h, w, h)
}

function hills(ctx: CanvasRenderingContext2D, w: number, h: number, shift: number, base: number, size: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + 12; x += 12) {
    const p = (x + shift) / size
    ctx.lineTo(x, base - size * (0.32 * Math.abs(Math.sin(p * 1.3)) + 0.2 * Math.abs(Math.sin(p * 2.9 + 1)) + 0.05 * Math.sin(p * 9)))
  }
  ctx.lineTo(w + 12, h)
  ctx.fill()
}

function drawSkier(ctx: CanvasRenderingContext2D) {
  const { state } = run
  ctx.save()
  ctx.translate(state.x, state.y - 30)
  ctx.rotate(state.tumble > 0 ? state.angle - state.tumble * 9 : state.angle)
  ctx.translate(0, 30)
  // 滑雪板
  ctx.strokeStyle = state.boost > 0 ? '#f0b4c0' : '#4a7fc8'
  ctx.lineWidth = 4
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.stroke(skiPath)
  for (const [y, r] of [
    [-23, 21],
    [-54, 15]
  ]) {
    // prettier-ignore
    const shade = ctx.createRadialGradient(-r * 0.3, y - r * 0.4, r * 0.3, 0, y, r)
    shade.addColorStop(0, '#ffffff')
    shade.addColorStop(1, '#c6cde2')
    if (r === 21) {
      ctx.save()
      ctx.translate(0, y)
      drawArms(ctx, r)
      ctx.restore()
    }
    ctx.fillStyle = shade
    ctx.beginPath()
    ctx.arc(0, y, r, 0, TAU)
    ctx.fill()
  }
  ctx.translate(0, -54)
  drawLook(ctx, props.look, 15)
  ctx.restore()
}

/** 追在后面的弹窗墙：一堆翻滚的弹窗裹在雪雾里。 */
function drawWall(ctx: CanvasRenderingContext2D, viewLeft: number) {
  const front = run.state.chaser
  if (front < viewLeft - 160) return
  for (let i = 0; i < 34; i++) {
    const back = hash(i + 7) ** 1.3 * 620
    const x = front - 20 - back + Math.sin(clock * 3 + i) * 12
    const lift = hash(i + 57) * Math.min(330, 60 + back * 0.9) + Math.abs(Math.sin(clock * (2 + hash(i)) + i)) * 34
    ctx.save()
    ctx.translate(x, ground(x) - lift)
    ctx.rotate(Math.sin(clock * (1.5 + hash(i + 9) * 2) + i * 2) * 0.7)
    drawPopup(ctx, 84, i % 3 ? 50 : 74, i % 6)
    ctx.restore()
  }
  ctx.fillStyle = 'rgba(233, 235, 242, 0.85)'
  for (let i = 0; i < 26; i++) {
    const x = front + 14 - hash(i + 77) * 560
    ctx.beginPath()
    ctx.arc(x, ground(x) - 6 - Math.abs(Math.sin(clock * 4 + i * 1.7)) * 26, 24 + hash(i + 33) * 30, 0, TAU)
    ctx.fill()
  }
}

function draw() {
  const el = canvas.value!
  const ctx = el.getContext('2d')!
  const ratio = Math.min(devicePixelRatio || 1, 2)
  const width = el.clientWidth
  const height = el.clientHeight
  if (el.width !== Math.round(width * ratio) || el.height !== Math.round(height * ratio)) {
    el.width = Math.round(width * ratio)
    el.height = Math.round(height * ratio)
  }
  const { state } = run
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)

  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#0c0d16')
  sky.addColorStop(0.45, '#27335f')
  sky.addColorStop(0.75, '#8d7ba6')
  sky.addColorStop(1, '#f0b4c0')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#e4e8f2'
  for (const [x, y, r] of stars) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(clock * 1.5 + x * 40)
    ctx.beginPath()
    ctx.arc(x * width, y * height, r, 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  hills(ctx, width, height, state.x * 0.06, height * 0.68, 420, '#3b4272')
  hills(ctx, width, height, state.x * 0.16 + 900, height * 0.8, 300, '#262c52')

  // 世界坐标：雪人固定在左侧三成处，窄屏拉远一点
  const scale = Math.max(0.6, Math.min(1.35, width / 1000, height / 560))
  const viewW = width / scale
  const viewH = height / scale
  const left = state.x - viewW * (viewW < 760 ? 0.3 : 0.34)
  const jolt = shake > 0 ? Math.sin(clock * 90) * shake * 16 : 0
  ctx.save()
  ctx.scale(scale, scale)
  ctx.translate(-left, viewH * 0.56 - camera + jolt)

  // 坡后面的树
  for (let i = Math.floor(left / 170) - 1; i < (left + viewW) / 170 + 1; i++) {
    if (hash(i) < 0.3) continue
    const x = i * 170 + hash(i + 11) * 90
    const s = 0.7 + hash(i + 21) * 0.9
    ctx.save()
    ctx.translate(x, ground(x) + 6)
    ctx.scale(s, s)
    ctx.fillStyle = '#151a33'
    ctx.fill(treePath)
    ctx.fillStyle = 'rgba(233, 235, 242, 0.75)'
    ctx.fill(treeSnow)
    ctx.restore()
  }

  // 雪坡
  const slope = ctx.createLinearGradient(0, camera - 40, 0, camera + viewH * 0.5)
  slope.addColorStop(0, '#f1f3fa')
  slope.addColorStop(1, '#a9b4d6')
  ctx.beginPath()
  ctx.moveTo(left - 10, camera + viewH)
  for (let x = left - 10; x <= left + viewW + 12; x += 8) ctx.lineTo(x, ground(x))
  ctx.lineTo(left + viewW + 12, camera + viewH)
  ctx.fillStyle = slope
  ctx.fill()

  ctx.fillStyle = '#d9728c'
  for (const leaf of state.leafItems) {
    if (leaf.taken) continue
    ctx.save()
    ctx.translate(leaf.x, leaf.y + Math.sin(clock * 3 + leaf.x) * 4)
    ctx.rotate(Math.sin(clock * 2 + leaf.x) * 0.3)
    ctx.scale(0.4, 0.4)
    ctx.translate(-52, -48)
    ctx.fill(leafPath)
    ctx.restore()
  }

  for (const popup of state.popups) {
    if (popup.x < left - 120 || popup.x > left + viewW + 120) continue
    if (popup.state !== 'up' && popup.t > 0.6) continue
    ctx.save()
    ctx.translate(popup.x, ground(popup.x) + 3)
    ctx.rotate(Math.atan(slopeAt(popup.x)))
    if (popup.state === 'flat') {
      ctx.globalAlpha = 1 - popup.t / 0.6
      ctx.scale(1 + popup.t * 0.4, Math.max(0.08, 1 - popup.t * 8))
    } else if (popup.state === 'gone') {
      ctx.globalAlpha = 1 - popup.t / 0.6
      ctx.translate(popup.t * 520, -popup.t * 420)
      ctx.rotate(popup.t * 9)
    }
    drawPopup(ctx, popup.w, popup.h, popup.label)
    ctx.restore()
  }

  drawSkier(ctx)
  drawWall(ctx, left)

  for (const bit of bits) {
    ctx.globalAlpha = Math.min(1, bit.life * 2.5)
    ctx.fillStyle = bit.color
    ctx.beginPath()
    ctx.arc(bit.x, bit.y, bit.r, 0, TAU)
    ctx.fill()
  }
  ctx.font = '700 17px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  for (const note of notes) {
    ctx.globalAlpha = 1 - note.t
    ctx.fillText(note.text, note.x + note.t * 120, note.y - note.t * 46)
  }
  // 弹窗墙还在画面外时，在左边标出它离得多近
  if (state.chaser < left - 10 && !state.over) {
    const gap = Math.round((state.x - state.chaser) / 40)
    ctx.globalAlpha = 1
    ctx.save()
    ctx.translate(left + 40, camera - 96 + Math.sin(clock * 6) * 3)
    ctx.fillStyle = gap < 12 ? '#c9435f' : 'rgba(12, 13, 22, 0.6)'
    ctx.beginPath()
    ctx.roundRect(-24, -15, 58, 30, 15)
    ctx.moveTo(-22, -7)
    ctx.lineTo(-31, 0)
    ctx.lineTo(-22, 7)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = '700 14px system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${gap} m`, 5, 1)
    ctx.restore()
  }
  ctx.restore()

  ctx.globalAlpha = 0.7
  ctx.fillStyle = '#fff'
  for (const [x, y, r] of flakes) {
    const fx = (((x * width - state.x * 0.5 * r - clock * 20) % width) + width) % width
    ctx.beginPath()
    ctx.arc(fx, (y * height + clock * 70 * r) % height, r * 1.5, 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function tick(now: number) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
  last = now
  update(dt)
  draw()
  frame = requestAnimationFrame(tick)
}

function wake() {
  cancelAnimationFrame(frame)
  if (document.hidden) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

onMounted(() => {
  try {
    hud.best = Number(localStorage.getItem(bestKey)) || 0
  } catch {}
  document.documentElement.style.overflow = 'hidden'
  dialog.value!.showModal()
  restart()
  document.addEventListener('visibilitychange', wake)
  addEventListener('blur', release)
  wake()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  document.documentElement.style.overflow = ''
  document.removeEventListener('visibilitychange', wake)
  removeEventListener('blur', release)
})
</script>

<template>
  <dialog ref="dialog" class="ski" :aria-label="copy.title" @close="emit('close')" @keydown="onKey" @keyup="release">
    <canvas
      ref="canvas"
      tabindex="-1"
      @pointerdown.prevent="press"
      @pointerup="release"
      @pointercancel="release"
      @pointerleave="release"
      @contextmenu.prevent
    ></canvas>
    <div class="hud" aria-hidden="true">
      <b>{{ hud.metres }}<small>m</small></b>
      <span>{{ copy.blocked }} {{ hud.blocked }}</span>
      <span class="maple"
        ><svg viewBox="22 16 64 66"><path :d="LEAF" /></svg>{{ hud.leaves }}</span
      >
    </div>
    <button class="quit" type="button" :aria-label="copy.close" :title="copy.close" @click="dialog?.close()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" /></svg>
    </button>
    <p v-if="hud.tip && !hud.over" class="tip">
      <strong>{{ copy.title }}</strong
      >{{ copy.tip }}
    </p>
    <div v-if="hud.over" class="result" role="status">
      <h2>{{ copy.over }}</h2>
      <p class="score">{{ hud.score }}</p>
      <p :class="{ record: hud.record }">{{ hud.record ? copy.record : `${copy.best} ${hud.best}` }}</p>
      <p class="detail">{{ hud.metres }} m · {{ copy.blocked }} {{ hud.blocked }} · {{ copy.flips }} {{ hud.flips }}</p>
      <div>
        <button class="again" type="button" @click="restart">{{ copy.again }}</button>
        <button type="button" @click="dialog?.close()">{{ copy.close }}</button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.ski {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  border: 0;
  padding: 0;
  overflow: hidden;
  color: #fff;
  background: #101418;
  user-select: none;
  -webkit-user-select: none;
}

.ski[open] {
  animation: ski-in 0.35s ease-out;
}

@keyframes ski-in {
  from {
    opacity: 0;
    transform: scale(1.04);
  }
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  outline: none;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}

.hud {
  position: absolute;
  top: 12px;
  left: 14px;
  display: flex;
  align-items: baseline;
  gap: 16px;
  border-radius: 4px;
  padding: 8px 14px;
  background: rgba(16, 20, 24, 0.66);
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.hud b {
  color: #ffb977;
  font: 36px/28px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.hud small {
  margin-left: 3px;
  font-size: 15px;
}

.maple svg {
  display: inline-block;
  width: 16px;
  height: 16px;
  margin-right: 5px;
  vertical-align: -2px;
  fill: #f0b4c0;
}

.quit {
  position: absolute;
  top: 12px;
  right: 14px;
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
}

.quit svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: #fff;
  stroke-width: 2;
  stroke-linecap: round;
}

.tip {
  position: absolute;
  right: 24px;
  bottom: 8%;
  left: 24px;
  margin: 0 auto;
  width: fit-content;
  max-width: 34em;
  border-radius: 4px;
  padding: 10px 18px;
  background: rgba(16, 20, 24, 0.78);
  font-size: 15px;
  line-height: 1.6;
  text-align: center;
  pointer-events: none;
}

.tip strong {
  display: block;
  color: #f0b4c0;
}

.result {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(340px, calc(100% - 40px));
  border-radius: 4px;
  padding: 26px 24px;
  background: rgba(16, 20, 24, 0.94);
  box-shadow: inset 0 0 0 1px rgba(176, 200, 222, 0.22);
  text-align: center;
  transform: translate(-50%, -50%);
}

.result h2 {
  font: 600 20px/1.5 var(--vp-font-family-base);
}

.result p {
  margin: 0;
  color: #a3b0be;
  font-size: 14px;
  line-height: 1.8;
}

.result .score {
  margin: 12px 0 8px;
  color: #ffb977;
  font: 72px/60px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.result .record {
  color: #f0b4c0;
  font-weight: 700;
}

.result div {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 18px;
}

.result button {
  min-height: 44px;
  border-radius: 3px;
  padding: 0 20px;
  box-shadow: inset 0 0 0 1px rgba(176, 200, 222, 0.4);
  font-size: 15px;
  font-weight: 600;
}

.result .again {
  background: #ece9e4;
  color: #141a20;
}

button:focus-visible {
  outline: 2px solid #ffb977;
  outline-offset: 2px;
}
</style>
