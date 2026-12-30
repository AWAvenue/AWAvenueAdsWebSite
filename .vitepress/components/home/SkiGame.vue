<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { LEAF } from '../shared/leaf'
import type { Skier } from './seasons'
import { AMBER } from './skiProps'
import { createRun, SHIELD_COST } from './skiRun'
import { SkiScene } from './skiScene'
import { papers } from './snow/paper'

// 冬日限定小游戏「滑雪大逃亡」：点雪人旁边的滑雪板进来。规则在 skiRun.ts，画面在 skiScene.ts 与 skiProps.ts，这里管操作、计分牌和文案。
const props = defineProps<{ skier: Skier; lang: string }>()
const emit = defineEmits<{ close: [] }>()

const copies = {
  'zh-CN': {
    title: '滑雪大逃亡',
    place: '枫叶崖',
    tips: {
      start: '点按或按空格起跳，从上面踩扁弹窗就算拦截',
      cliff: '前面是断崖！冲出去按住不放，能连翻好几圈',
      flip: '空中按住可以后空翻，稳稳落地会加速',
      eagle: '跳起来搭上老鹰，按住往上飞，松开往下滑',
      wire: '跳到电线上，能一路滑过去',
      clear: '吃到这个叉，眼前的弹窗全部关掉',
      shield: '枫叶攒满了，下次撞上弹窗不会摔'
    },
    blocked: '拦截',
    flips: '空翻',
    leap: '冲出断崖',
    wire: '踩上电线',
    cloud: '踏云而行',
    grind: '一路滑过',
    eagle: '搭上老鹰',
    flown: '飞行',
    leaves: '枫叶',
    distance: '距离',
    cleared: '全部关闭',
    saved: '枫叶挡下',
    passed: '超过最佳',
    paused: '歇一会儿',
    resume: '接着滑',
    over: '被广告淹没了',
    ranks: ['先热热身', '拦得漂亮', '弹窗克星', '雪山传说'],
    best: '最佳',
    record: '新纪录！',
    again: '再滑一次',
    close: '回首页',
    ads: { plain: ['恭喜中奖', '立即下载', '红包到账', '一键加速', '限时秒杀', '内存不足'], shake: '摇一摇', float: '领取红包', splash: '开屏广告', skip: '跳过' }
  },
  'zh-TW': {
    title: '滑雪大逃亡',
    place: '楓葉崖',
    tips: {
      start: '點一下或按空白鍵起跳，從上面踩扁彈窗就算攔截',
      cliff: '前面是斷崖！衝出去按住不放，可以連翻好幾圈',
      flip: '在空中按住可以後空翻，穩穩落地會加速',
      eagle: '跳起來搭上老鷹，按住往上飛，放開往下滑',
      wire: '跳到電線上，可以一路滑過去',
      clear: '吃到這個叉，眼前的彈窗全部關掉',
      shield: '楓葉集滿了，下次撞上彈窗不會摔倒'
    },
    blocked: '攔截',
    flips: '空翻',
    leap: '衝出斷崖',
    wire: '踩上電線',
    cloud: '踏雲而行',
    grind: '一路滑過',
    eagle: '搭上老鷹',
    flown: '飛行',
    leaves: '楓葉',
    distance: '距離',
    cleared: '全部關閉',
    saved: '楓葉擋下',
    passed: '超越最佳',
    paused: '休息一下',
    resume: '繼續滑',
    over: '被廣告淹沒了',
    ranks: ['先暖暖身', '攔得漂亮', '彈窗剋星', '雪山傳說'],
    best: '最佳',
    record: '新紀錄！',
    again: '再滑一次',
    close: '回首頁',
    ads: { plain: ['恭喜中獎', '立即下載', '好禮相送', '一鍵加速', '限時特賣', '空間不足'], shake: '搖一搖', float: '領取好禮', splash: '開屏廣告', skip: '略過' }
  },
  'en-US': {
    title: 'Ski Escape',
    place: 'Maple Bluffs',
    tips: {
      start: 'Tap or press Space to jump. Stomp a popup from above to block it',
      cliff: 'Cliff ahead! Fly off and keep holding for a string of flips',
      flip: 'Hold in the air to backflip. Land it clean for a speed boost',
      eagle: 'Jump to grab the eagle. Hold to climb, let go to glide',
      wire: 'Jump onto the power line and ride it',
      clear: 'Grab the X to close every popup in sight',
      shield: 'Leaves are full: the next crash is on them'
    },
    blocked: 'Blocked',
    flips: 'Flips',
    leap: 'Off the cliff',
    wire: 'On the wire',
    cloud: 'Cloud ride',
    grind: 'Long slide',
    eagle: 'Eagle ride',
    flown: 'Flown',
    leaves: 'Leaves',
    distance: 'Distance',
    cleared: 'All closed',
    saved: 'Saved by maple',
    passed: 'New best distance',
    paused: 'Paused',
    resume: 'Keep skiing',
    over: 'Buried in ads',
    ranks: ['Just warming up', 'Nicely blocked', 'Popup crusher', 'Mountain legend'],
    best: 'Best',
    record: 'New record!',
    again: 'Ski again',
    close: 'Back to home',
    ads: {
      plain: ['You won!', 'Download', 'Free gift', 'Boost now', 'Flash sale', 'Low storage'],
      shake: 'Shake me',
      float: 'Claim gift',
      splash: 'Splash ad',
      skip: 'Skip'
    }
  }
} as const
type Tip = keyof (typeof copies)['zh-CN']['tips']

const copy = computed(() => copies[props.lang as keyof typeof copies] || copies['zh-CN'])
const dialog = ref<HTMLDialogElement>()
const canvas = ref<HTMLCanvasElement>()
const hud = reactive({
  metres: 0,
  points: 0,
  charge: 0,
  shield: false,
  times: 1,
  combo: 0,
  comboLeft: 0,
  best: 0,
  tip: '' as Tip | '',
  paused: false,
  over: false,
  record: false
})
const end = reactive({ score: 0, rows: [] as [string, string][], rank: '' })
const bestKey = 'awa-ski-best'
const farKey = 'awa-ski-far'

let run = createRun()
let scene: SkiScene
let holding = false
let frame = 0
let last = 0
let rest = 0
let clock = 0
let endedAt = 0
let far = 0 // 以前滑得最远多少米
let passed = false
let tipLeft = 0
const told = new Set<Tip>()

const load = (key: string) => {
  try {
    return Number(localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}
const save = (key: string, value: number) => {
  try {
    localStorage.setItem(key, String(value))
  } catch {}
}

function tell(tip: Tip, seconds = 3.4) {
  if (told.has(tip) || (hud.tip && tip !== 'start')) return
  told.add(tip)
  hud.tip = tip
  tipLeft = seconds
}

function restart() {
  run = createRun()
  scene.reset(run)
  far = load(farKey)
  holding = passed = false
  endedAt = rest = 0
  Object.assign(hud, { over: false, record: false, paused: false, metres: 0, points: 0, tip: '' })
  tell('start', 5)
  canvas.value?.focus()
}

function finish() {
  const { state } = run
  endedAt = clock
  end.score = run.score()
  end.rank = copy.value.ranks[[600, 2200, 6000].filter(line => end.score >= line).length]
  end.rows = [
    [copy.value.distance, `${run.metres()} m`],
    [copy.value.blocked, String(state.blocked)],
    [copy.value.flips, String(state.flips)],
    [copy.value.flown, `${Math.round(state.flown / 40)} m`],
    [copy.value.leaves, String(state.leaves)]
  ]
  hud.record = end.score > hud.best
  if (hud.record) save(bestKey, (hud.best = end.score))
  if (run.metres() > far) save(farKey, run.metres())
  hud.tip = ''
  hud.over = true
}

function press() {
  if (hud.over || hud.paused) return
  holding = true
  run.press()
}

function pause() {
  if (hud.over) return
  holding = false
  hud.paused = true
}

function resume() {
  hud.paused = false
  canvas.value?.focus()
}

function onKey(event: KeyboardEvent) {
  if (event.code === 'KeyP' && !event.repeat) return hud.paused ? resume() : pause()
  if (!['Space', 'ArrowUp', 'KeyW'].includes(event.code) || (event.target as HTMLElement).closest('button')) return
  event.preventDefault()
  if (event.repeat) return
  if (hud.paused) resume()
  else if (hud.over) clock - endedAt > 0.6 && restart()
  else press()
}

const release = () => (holding = false)

function react() {
  const { state } = run
  const snow = papers.dark.snow
  for (const { type, gain, count, x, y } of state.events.splice(0)) {
    const plus = gain ? ` +${gain}` : ''
    if (type === 'land') scene.burst(x, y, 8, snow, 120, state.speed * 0.5)
    if (type === 'crash') {
      scene.burst(x, y - 10, 30, snow, 260)
      scene.shake = 0.35
    }
    if (type === 'block' || type === 'smash') {
      scene.burst(x, y - 10, 14, type === 'smash' ? '#f0b4c0' : '#8ab4f0', 220, state.speed * 0.5)
      scene.note(x, y - 70, copy.value.blocked + plus)
    }
    if (type === 'flip') {
      scene.burst(x, y, 20, AMBER, 170, state.speed * 0.5)
      scene.note(x, y - 96, `${copy.value.flips}${count > 1 ? ` ×${count}` : ''}${plus}`, count > 1)
    }
    if (type === 'leap' || type === 'wire' || type === 'cloud' || type === 'grind') scene.note(x, y - 78, copy.value[type] + plus)
    if (type === 'cloud') scene.burst(x, y, 12, '#ffffff', 130, state.speed * 0.4)
    if (type === 'eagle') {
      scene.burst(x, y - 60, 16, '#fbf7ee', 190, state.speed * 0.6)
      scene.note(x, y - 130, copy.value.eagle + plus, true)
    }
    if (type === 'leaf') scene.burst(x + 10, y - 40, 3, '#d9728c', 90, state.speed)
    if (type === 'shield') {
      scene.burst(x, y - 40, 18, '#d9728c', 180, state.speed)
      tell('shield')
    }
    if (type === 'save') {
      scene.burst(x, y - 40, 34, '#d9728c', 300)
      scene.note(x, y - 90, copy.value.saved, true)
    }
    if (type === 'clear') {
      scene.flash = 1
      scene.note(x, y - 110, copy.value.cleared + plus, true)
    }
    if (type === 'over') finish()
  }
}

function update(dt: number) {
  rest += dt
  while (rest >= 1 / 120) {
    run.step(1 / 120, holding)
    rest -= 1 / 120
  }
  react()
  scene.update(run, dt)
  const { state } = run
  Object.assign(hud, {
    metres: run.metres(),
    points: state.points,
    charge: state.charge,
    shield: state.shield,
    combo: state.combo,
    times: run.times(),
    comboLeft: state.comboLeft / 2.8
  })
  if (state.over) return
  if (!passed && far > 60 && hud.metres > far) {
    passed = true
    scene.note(state.x, state.y - 110, copy.value.passed, true)
  }
  if (hud.tip && (tipLeft -= dt) <= 0) hud.tip = ''
  const near = (x: number) => x > state.x && x < state.x + 1000
  if (state.cliffs.some(cliff => near(cliff.from))) tell('cliff')
  if (state.eagles.some(eagle => near(eagle.x))) tell('eagle', 5)
  if (state.ledges.some(ledge => ledge.kind === 'wire' && near(ledge.x))) tell('wire')
  if (state.closers.some(item => near(item.x))) tell('clear')
  if (state.x > 6000 && !state.flips) tell('flip')
}

function draw() {
  const el = canvas.value!
  const ratio = Math.min(devicePixelRatio || 1, 2)
  const width = el.clientWidth
  const height = el.clientHeight
  if (el.width !== Math.round(width * ratio) || el.height !== Math.round(height * ratio)) {
    el.width = Math.round(width * ratio)
    el.height = Math.round(height * ratio)
  }
  scene.draw(run, width, height, ratio, far)
}

function tick(now: number) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
  last = now
  clock += dt
  if (!hud.paused) {
    update(dt)
    draw()
  }
  frame = requestAnimationFrame(tick)
}

function wake() {
  cancelAnimationFrame(frame)
  if (document.hidden) return pause()
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

onMounted(() => {
  hud.best = load(bestKey)
  document.documentElement.style.overflow = 'hidden'
  dialog.value!.showModal()
  scene = new SkiScene(canvas.value!.getContext('2d')!, copy.value.ads, props.skier, copy.value.place)
  // 滑过几次的人不用再看操作说明
  if (hud.best > 1500) for (const tip of ['start', 'cliff', 'flip', 'eagle', 'wire'] as const) told.add(tip)
  restart()
  document.addEventListener('visibilitychange', wake)
  addEventListener('blur', pause)
  wake()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  document.documentElement.style.overflow = ''
  document.removeEventListener('visibilitychange', wake)
  removeEventListener('blur', pause)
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

    <div v-if="!hud.over" class="hud" aria-hidden="true">
      <p class="far">{{ hud.metres }}<small>m</small></p>
      <p class="points">{{ hud.points }}</p>
      <!-- 枫叶外圈是攒了多少，攒满亮起来 -->
      <svg class="maple" :class="{ full: hud.shield }" viewBox="0 0 44 44">
        <circle cx="22" cy="22" r="19" />
        <circle class="fill" cx="22" cy="22" r="19" pathLength="1" :stroke-dasharray="`${hud.shield ? 1 : hud.charge / SHIELD_COST} 1`" />
        <path :d="LEAF" transform="translate(10 10) scale(0.24)" />
      </svg>
    </div>
    <div v-if="hud.combo > 1 && !hud.over" class="combo" aria-hidden="true">
      <b :key="hud.combo">×{{ hud.times }}</b>
      <i><span :style="{ scale: `${Math.max(0, hud.comboLeft)} 1` }"></span></i>
    </div>
    <div class="tools">
      <button
        v-if="!hud.over"
        type="button"
        :aria-label="hud.paused ? copy.resume : copy.paused"
        :title="hud.paused ? copy.resume : copy.paused"
        @click="hud.paused ? resume() : pause()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="hud.paused ? 'M8 5v14l11-7Z' : 'M8.5 5.5v13M15.5 5.5v13'" /></svg>
      </button>
      <button type="button" :aria-label="copy.close" :title="copy.close" @click="dialog?.close()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" /></svg>
      </button>
    </div>

    <Transition name="tip">
      <p v-if="hud.tip && !hud.over && !hud.paused" :key="hud.tip" class="tip">{{ copy.tips[hud.tip] }}</p>
    </Transition>

    <div v-if="hud.paused && !hud.over" class="card">
      <h2>{{ copy.paused }}</h2>
      <div class="acts">
        <button class="main" type="button" @click="resume">{{ copy.resume }}</button>
        <button type="button" @click="dialog?.close()">{{ copy.close }}</button>
      </div>
    </div>
    <div v-if="hud.over" class="card" role="status">
      <p class="why">{{ copy.over }}</p>
      <h2>{{ end.rank }}</h2>
      <p class="score">{{ end.score }}</p>
      <p :class="{ record: hud.record }">{{ hud.record ? copy.record : `${copy.best} ${hud.best}` }}</p>
      <dl>
        <div v-for="[name, value] in end.rows" :key="name">
          <dt>{{ name }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
      <div class="acts">
        <button class="main" type="button" @click="restart">{{ copy.again }}</button>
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
  background: #1c78a4;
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
  top: 18px;
  left: 24px;
  display: grid;
  grid-template-columns: auto auto;
  gap: 0 18px;
  align-items: center;
  pointer-events: none;
}

.hud p,
.combo b {
  font-family: var(--awa-pixel);
  -webkit-font-smoothing: none;
  text-shadow: 0 2px 0 rgba(4, 32, 42, 0.6);
}

.far {
  font-size: 48px;
  line-height: 44px;
}

.far small {
  margin-left: 4px;
  font-size: 24px;
}

.points {
  grid-row: 2;
  color: #ffd23c;
  font-size: 24px;
  line-height: 28px;
}

.maple {
  grid-row: 1;
  grid-column: 2;
  width: 44px;
  height: 44px;
  fill: #f4f3f1;
}

.maple path {
  opacity: 0.55;
  transition:
    opacity 0.3s,
    fill 0.3s;
}

.maple circle {
  fill: rgba(4, 32, 42, 0.5);
  stroke: rgba(244, 243, 241, 0.25);
  stroke-width: 3;
}

.maple .fill {
  fill: none;
  stroke: #f0a0b2;
  rotate: -90deg;
  transform-origin: center;
  transition: stroke-dasharray 0.2s;
}

.maple.full path {
  fill: #f0a0b2;
  opacity: 1;
}

.combo {
  position: absolute;
  top: 20px;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 10px;
  translate: -50% 0;
  pointer-events: none;
}

.combo b {
  color: #ffd23c;
  font-size: 36px;
  font-weight: 400;
  line-height: 36px;
  animation: hit 0.22s ease-out;
}

@keyframes hit {
  from {
    scale: 1.5;
  }
}

.combo i {
  width: 150px;
  height: 10px;
  border-radius: 5px;
  overflow: hidden;
  background: rgba(4, 32, 42, 0.55);
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.7);
}

.combo span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #ffd23c, #ff7a2e 60%, #e2372e);
  transform-origin: left;
}

.tools {
  position: absolute;
  top: 14px;
  right: 16px;
  display: flex;
}

.tools button {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 4px;
}

.tools button:hover {
  background: rgba(4, 32, 42, 0.4);
}

.tools svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.tip {
  position: absolute;
  inset: auto 24px 9%;
  width: fit-content;
  max-width: 40em;
  margin: 0 auto;
  border-radius: 4px;
  padding: 11px 20px;
  background: rgba(4, 32, 42, 0.84);
  font-weight: 600;
  line-height: 1.6;
  text-align: center;
  text-wrap: balance;
  word-break: keep-all;
  pointer-events: none;
}

.tip-enter-active,
.tip-leave-active {
  transition:
    opacity 0.25s,
    translate 0.25s;
}

.tip-enter-from,
.tip-leave-to {
  opacity: 0;
  translate: 0 10px;
}

.card {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(380px, calc(100% - 40px));
  border-radius: 4px;
  padding: 30px 32px 28px;
  background: #ece9e4;
  color: #1b2338;
  text-align: center;
  translate: -50% -50%;
  animation: card-in 0.3s ease-out;
}

@keyframes card-in {
  from {
    opacity: 0;
    translate: -50% -46%;
  }
}

.card h2 {
  font: 600 27px/1.4 var(--awa-serif);
}

.card p {
  margin: 0;
  color: #5b6378;
  font-size: 15px;
  line-height: 1.7;
}

.card .score {
  margin: 10px 0 4px;
  color: #b3403f;
  font: 72px/66px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.card .record {
  color: #b3403f;
  font-weight: 700;
}

.card dl {
  margin: 16px 0 0;
  border-top: 1px solid rgba(27, 35, 56, 0.35);
}

.card dl div {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid rgba(27, 35, 56, 0.14);
  padding: 5px 2px;
  font-size: 15px;
}

.card dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.acts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 20px;
}

.acts button {
  min-height: 46px;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(27, 35, 56, 0.45);
  font-weight: 600;
}

.acts .main {
  background: #1b2338;
  color: #f4f3f1;
}

button:focus-visible {
  outline: 2px solid var(--awa-stamp);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .hud {
    top: 14px;
    left: 16px;
    gap: 0 12px;
  }

  .far {
    font-size: 36px;
    line-height: 34px;
  }

  .combo {
    top: 74px;
  }

  .tools {
    top: 8px;
    right: 6px;
  }
}

/* 横屏手机很矮：操作说明移到天上，免得盖住迎面来的弹窗；结算卡收紧一点 */
@media (max-height: 520px) {
  .tip {
    inset: 14px 170px auto;
  }

  .combo {
    top: 92px;
  }

  .card {
    width: min(560px, calc(100% - 40px));
    padding: 14px 24px;
  }

  .card .score {
    margin: 0;
    font-size: 48px;
    line-height: 48px;
  }

  .card dl {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
  }

  .card dl div {
    display: block;
    border: 0;
  }

  .acts {
    margin-top: 10px;
  }
}
</style>
