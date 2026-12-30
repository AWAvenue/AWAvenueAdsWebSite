<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { sources } from '../../SubData'
import { data as stats } from '../../rules.data'
import { copyText } from '../shared/clipboard'
import { LEAF } from '../shared/leaf'
import { useLocale } from '../shared/locale'
import { countCopy } from '../shared/track'
import { calm } from '../shared/wire'
import { choice, linkOf, pickCard, restoreChoice, saveChoice, shareChoice, toolName, total, variant } from './choice'
import { copies, importOf } from './copy'
import DonateNote from './DonateNote.vue'
import { RequestLine } from './lines'
import { cards, guideOf } from './tools'

// 订阅三步：选工具、定范围、复制链接。首页和订阅页共用；share 表示把选择写进地址栏。
const props = defineProps<{ share?: boolean }>()

const { key, path } = useLocale()
const copy = computed(() => copies[key.value])
const kinds = ['ads', 'privacy', 'unwelcome'] as const
type Kind = (typeof kinds)[number]

const card = computed(() => cards.find(item => item.id === choice.card)!)
const nameOf = (id: string, name: string) => copy.value.names?.[id] ?? name
const cardName = computed(() => nameOf(card.value.id, card.value.name))
const single = computed(() => choice.format === 'adguardReplenish')
const link = computed(() => linkOf(choice.format))
const guide = computed(() => path(guideOf(card.value, choice.format)))
const steps = computed(() => importOf(copy.value, choice.card, choice.format))
const isOn = (kind: Kind) => kind === 'ads' || choice[kind]

// 条数滚到新值
const shown = ref(total.value)
let rollFrame = 0
watch(total, target => {
  cancelAnimationFrame(rollFrame)
  const from = shown.value
  const start = performance.now()
  const roll = (now: number) => {
    const t = calm() ? 1 : Math.min(1, Math.max(0, now - start) / 420)
    shown.value = Math.round(from + (target - from) * (1 - (1 - t) ** 3))
    if (t < 1) rollFrame = requestAnimationFrame(roll)
  }
  roll(start)
})

// 电线
const board = ref<HTMLElement>()
const canvases = ref<HTMLCanvasElement[]>([])
const gate = ref(74)
let lines: RequestLine[] = []
let frame = 0
let last = 0

function toggle(kind: Exclude<Kind, 'ads'>) {
  choice[kind] = !choice[kind]
  lines[kinds.indexOf(kind)]?.kick(choice[kind])
}

const draw = (dt: number) => {
  const font = getComputedStyle(document.body).fontFamily
  for (const line of lines) line.draw(dt, font)
}

function tick(now: number) {
  draw(Math.min(0.04, (now - last) / 1000))
  last = now
  frame = requestAnimationFrame(tick)
}

function resize() {
  for (const line of lines) line.resize()
  gate.value = RequestLine.gate(canvases.value[0]?.clientWidth ?? 0) * 100
  draw(0)
}

// 复制
const button = ref<HTMLButtonElement>()
const state = ref<'idle' | 'copied' | 'failed'>('idle')
let stateTimer: ReturnType<typeof setTimeout> | undefined

async function take() {
  state.value = (await copyText(link.value)) ? 'copied' : 'failed'
  clearTimeout(stateTimer)
  stateTimer = setTimeout(() => (state.value = 'idle'), state.value === 'copied' ? 1800 : 6000)
  if (state.value !== 'copied') return
  countCopy(toolName())
  if (!calm()) dropLeaves()
}

/** 复制成功：几片枫叶从按钮上飘下来。 */
function dropLeaves() {
  const from = button.value!
  for (let i = 0; i < 5; i++) {
    const leaf = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    leaf.setAttribute('viewBox', '0 0 100 100')
    leaf.innerHTML = `<path d="${LEAF}"/>`
    leaf.style.cssText = `position:absolute;width:20px;height:20px;fill:var(--awa-cut);pointer-events:none;left:${from.offsetLeft + from.offsetWidth * (0.18 + 0.16 * i)}px;top:${from.offsetTop - 8}px`
    from.parentElement!.append(leaf)
    leaf.animate(
      [
        { transform: 'none', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: `translate(${-30 - Math.random() * 60}px, ${70 + Math.random() * 40}px) rotate(${-160 - Math.random() * 200}deg)`, opacity: 0 }
      ],
      { duration: 1100 + i * 90, easing: 'cubic-bezier(.3,.1,.6,1)' }
    ).onfinish = () => leaf.remove()
  }
}

let resizer: ResizeObserver | undefined
let viewer: IntersectionObserver | undefined
let themeWatcher: MutationObserver | undefined

onMounted(() => {
  restoreChoice()
  // 带着选择进来的，地址栏先补齐，直接复制就能发给别人
  if (props.share && (location.search || choice.card !== 'adguard' || !choice.privacy || !choice.unwelcome)) shareChoice()
  watch(
    choice,
    () => {
      saveChoice()
      if (props.share) shareChoice()
      if (calm()) requestAnimationFrame(() => draw(0))
    },
    { deep: true }
  )

  lines = canvases.value.map((canvas, i) => new RequestLine(canvas, i, () => copy.value.kinds[kinds[i]].rides, () => isOn(kinds[i])))
  resizer = new ResizeObserver(resize)
  resizer.observe(board.value!)
  if (calm()) {
    // 不动的画面只在换深浅色时重画
    themeWatcher = new MutationObserver(() => draw(0))
    themeWatcher.observe(document.documentElement, { attributeFilter: ['class'] })
    return
  }
  viewer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (!entry.isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
  viewer.observe(board.value!)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  cancelAnimationFrame(rollFrame)
  clearTimeout(stateTimer)
  resizer?.disconnect()
  viewer?.disconnect()
  themeWatcher?.disconnect()
})
</script>

<template>
  <div class="subscribe">
    <div class="bar">
      <span class="awa-step">1</span>
      <h3>{{ copy.pick.title }}</h3>
      <span class="note">{{ copy.pick.note }}</span>
    </div>
    <div class="picks" role="group" :aria-label="copy.pick.title">
      <button v-for="item in cards" :key="item.id" type="button" :aria-pressed="item.id === choice.card" @click="pickCard(item.id)">
        <i><img v-if="item.icon" :src="`/tools/${item.icon}`" alt="" width="40" height="40" /><template v-else>{{ item.mark }}</template></i>
        {{ nameOf(item.id, item.name) }}
      </button>
    </div>

    <div class="bar">
      <span class="awa-step">2</span>
      <h3>{{ copy.scope.title }}</h3>
      <span class="note">{{ copy.scope.note }}</span>
    </div>
    <div ref="board" class="board">
      <div class="legend" aria-hidden="true">
        <div></div>
        <div>
          <span style="left: 14px">{{ copy.request }}</span>
          <span class="mid" :style="{ left: `${gate}%` }">{{ copy.tool }}</span>
          <span style="right: 16px">{{ copy.server }}</span>
        </div>
      </div>
      <div v-for="kind in kinds" :key="kind" class="line">
        <component
          :is="kind === 'ads' ? 'div' : 'button'"
          class="switch"
          :class="{ off: !isOn(kind) }"
          v-bind="kind === 'ads' ? {} : { type: 'button', role: 'switch', 'aria-checked': isOn(kind), 'aria-label': copy.block(copy.kinds[kind].name) }"
          @click="kind !== 'ads' && toggle(kind)"
        >
          <span v-if="kind === 'ads'" class="always">{{ copy.always }}</span>
          <span v-else class="awa-switch" :class="{ on: isOn(kind) }"></span>
          <b>{{ copy.kinds[kind].name }}</b>
          <em>{{ stats[kind] }}</em>
          <small>{{ copy.kinds[kind].help }}</small>
        </component>
        <canvas
          ref="canvases"
          aria-hidden="true"
          @pointermove="lines[kinds.indexOf(kind)]?.touch($event)"
          @pointerleave="lines[kinds.indexOf(kind)]?.leave()"
        ></canvas>
      </div>
    </div>

    <div class="bar">
      <span class="awa-step">3</span>
      <h3>{{ copy.take.title }}</h3>
    </div>
    <div class="out">
      <div class="card">
        <div class="sum">
          <strong>{{ copy.plans[single ? 'single' : variant] }}</strong>
          <template v-if="!single">
            <span class="total">{{ shown }}</span>
            <span class="unit">{{ copy.unit }}</span>
          </template>
        </div>
        <div v-if="card.formats.length > 1" class="awa-seg" role="group" :aria-label="copy.formatLabel">
          <button v-for="format in card.formats" :key="format" type="button" :aria-pressed="format === choice.format" @click="choice.format = format">
            {{ copy.formats[format] }}
          </button>
        </div>
        <code class="url">{{ link }}</code>
        <button ref="button" class="take" type="button" @click="take">{{ state === 'copied' ? copy.copied : copy.copy }}</button>
        <p v-if="state === 'failed'" class="failed" role="alert">{{ copy.copyFailed }}</p>
        <span class="awa-sr" role="status">{{ state === 'copied' ? copy.copied : '' }}</span>
        <div class="awa-seg" role="group" :aria-label="copy.sourceLabel">
          <button v-for="source in sources" :key="source.id" type="button" :aria-pressed="source.id === choice.source" @click="choice.source = source.id">
            {{ copy.sources[source.id] }}
          </button>
        </div>
      </div>
      <div class="next">
        <h3>{{ copy.importTo(cardName) }}</h3>
        <ol>
          <li v-for="step in steps.steps" :key="step"><span>{{ step }}</span></li>
        </ol>
        <p v-if="steps.tip" class="tip">{{ steps.tip }}</p>
        <a :href="guide">{{ copy.guideOf(cardName) }}</a>
      </div>
    </div>
    <!-- 复制完链接，下一眼就是它 -->
    <DonateNote />
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 14px;
  border-top: 1px solid var(--awa-line);
  padding: 16px 0 14px;
}

.bar h3 {
  font-size: 19px;
  white-space: nowrap;
}

.note {
  margin-left: auto;
  color: var(--awa-soft);
  font-size: 14px;
}

.picks {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 1px;
  margin-bottom: 44px;
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  background: var(--awa-line);
  overflow: hidden;
}

/* 下雪时积雪从上沿堆起来，让出一段 */
.awa-snowing .picks {
  margin-top: 34px;
  overflow: visible;
}

.awa-snowing .out {
  margin-top: 26px;
}

.picks button {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 10px;
  height: 118px;
  padding: 8px 4px;
  background: var(--awa-bg);
  font-size: 14px;
  line-height: 1.3;
  word-break: keep-all;
  transition: background-color 0.2s;
}

.picks i {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  overflow: hidden;
  border-radius: 10px;
  box-shadow: inset 0 0 0 1px var(--awa-line);
  font: normal 12px/1 var(--awa-pixel);
}

.picks [aria-pressed='true'] {
  background: var(--awa-btn);
  color: var(--awa-btn-ink);
  font-weight: 600;
}

.picks [aria-pressed='true'] i {
  box-shadow: 0 0 0 2px var(--awa-btn-ink);
}

@media (hover: hover) {
  .picks button:not([aria-pressed='true']):hover {
    background: var(--awa-rise);
  }
}

.board {
  margin-bottom: 44px;
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  background: var(--awa-rise);
}

.legend,
.line {
  display: grid;
  grid-template-columns: 272px minmax(0, 1fr);
}

.legend {
  border-bottom: 1px solid var(--awa-hair);
  color: var(--awa-soft);
  font-size: 13px;
}

.legend div {
  position: relative;
  height: 38px;
  line-height: 38px;
}

.legend span {
  position: absolute;
  white-space: nowrap;
}

.legend .mid {
  transform: translateX(-50%);
}

.line + .line {
  border-top: 1px solid var(--awa-hair);
}

.line canvas {
  display: block;
  width: 100%;
  height: 96px;
  touch-action: pan-y;
}

.switch {
  display: grid;
  grid-template: 1fr auto auto 1fr / 44px 1fr auto;
  gap: 2px 14px;
  align-items: center;
  border-right: 1px solid var(--awa-hair);
  padding: 0 18px 0 20px;
  text-align: left;
}

.switch > * {
  grid-row: 2;
}

.switch b {
  font: 600 18px/1.3 var(--awa-serif);
}

.switch em {
  font: 24px/24px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.switch small {
  grid-area: 3 / 2 / auto / 4;
  color: var(--awa-soft);
  font-size: 13px;
  line-height: 1.45;
  word-break: keep-all;
}

.switch.off :is(em, b) {
  opacity: 0.45;
}

.always {
  height: 24px;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px var(--awa-line);
  color: var(--awa-soft);
  font-size: 13px;
  line-height: 24px;
  text-align: center;
}

.out {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  overflow: hidden;
}

.card {
  position: relative;
  display: grid;
  gap: 18px;
  align-content: start;
  padding: 28px 30px 26px;
  background: var(--awa-block);
  color: var(--awa-block-ink);
}

.sum {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
}

.sum strong {
  font: 600 24px/1.3 var(--awa-serif);
}

.total {
  margin-left: auto;
  font: 36px/36px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.unit {
  color: var(--awa-block-soft);
  font-size: 14px;
}

.url {
  display: block;
  min-height: 4.95em;
  font: 14px/1.65 var(--awa-mono);
  overflow-wrap: anywhere;
}

.take {
  min-height: 58px;
  border-radius: 3px;
  background: var(--awa-block-ink);
  color: var(--awa-block);
  font-size: 17px;
  font-weight: 600;
}

.failed {
  color: var(--awa-block-soft);
  font-size: 14px;
}

.next {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 28px 30px 26px;
  background: var(--awa-rise);
  word-break: keep-all;
}

.next h3 {
  font-size: 21px;
}

.next ol {
  display: grid;
  gap: 14px;
  counter-reset: step;
}

.next li {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  counter-increment: step;
  overflow-wrap: anywhere;
}

.next li::before {
  content: counter(step);
  color: var(--awa-cut);
  font: 24px/28px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.tip {
  color: var(--awa-soft);
  font-size: 14px;
  line-height: 1.65;
}

.next > a {
  margin-top: auto;
}

@media (max-width: 1080px) {
  .picks {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .legend,
  .line {
    grid-template-columns: 240px minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .bar {
    flex-wrap: wrap;
    gap: 4px 12px;
  }

  .note {
    width: 100%;
    margin: 0;
  }

  /* 名字有一行有两行，图标从上沿对齐才在一条线上 */
  .picks button {
    height: 104px;
    align-content: start;
    padding-top: 13px;
    font-size: 12px;
  }

  .legend,
  .line,
  .out {
    grid-template-columns: minmax(0, 1fr);
  }

  .legend div:first-child {
    display: none;
  }

  .switch {
    border: 0;
    padding: 16px 16px 0;
  }

  .line canvas {
    height: 78px;
  }

  .card,
  .next {
    padding: 22px 20px;
  }

  .total {
    margin-left: 0;
  }
}
</style>
