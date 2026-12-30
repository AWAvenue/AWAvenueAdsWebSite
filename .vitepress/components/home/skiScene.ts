import {
  type AdCopy,
  AMBER,
  cross,
  drawBoard,
  drawCloud,
  drawEagle,
  drawEave,
  drawGantry,
  drawLeaf,
  drawPine,
  drawPopup,
  drawRock,
  drawSign,
  font,
  hash,
  PINK
} from './skiProps'
import { type createRun, type Ledge, ledgeAt, type Popup } from './skiRun'
import { clamp, type Ctx, drawMan, papers, rand } from './snow/paper'

// 「滑雪大逃亡」的画面：日出从山背后一道道射出来，前面是墨绿的尖峰和奶油色的雪坡。
// 天色跟着距离走：日出、晚霞、月夜轮流来。

type Run = ReturnType<typeof createRun>

const TAU = Math.PI * 2
const paper = papers.dark

// —— 天色 ——

const HOUR = 800 // 一种天色滑多少米
const hours = [
  {
    core: '#fff31a',
    glow: '#ecdf2e',
    mid: '#9dbb5f',
    far: '#46989a',
    edge: '#1c78a4',
    peak: '#02303a',
    peakRim: '#3c8f92',
    hill: '#07485a',
    hillRim: '#5fa9ac',
    snow: '#fffbec',
    deep: '#3c86a0',
    pine: '#1c4a38',
    cap: '#e6e8f8',
    rock: '#2b2e49',
    crack: '#4a4f74',
    star: 0
  },
  {
    core: '#ffd35a',
    glow: '#ff9d4d',
    mid: '#e2606c',
    far: '#8a4a8c',
    edge: '#3a3478',
    peak: '#231a42',
    peakRim: '#96527f',
    hill: '#38295c',
    hillRim: '#b8719a',
    snow: '#fff3e4',
    deep: '#7a62a4',
    pine: '#2c3550',
    cap: '#f6dfe6',
    rock: '#2d2140',
    crack: '#59406c',
    star: 0.2
  },
  {
    core: '#e4f6f2',
    glow: '#8cc9cf',
    mid: '#3f8aa3',
    far: '#1d5478',
    edge: '#0c2548',
    peak: '#051826',
    peakRim: '#2c6b84',
    hill: '#0b2c42',
    hillRim: '#3f8199',
    snow: '#eef7fa',
    deep: '#2d6188',
    pine: '#0f3034',
    cap: '#cfdff0',
    rock: '#171c33',
    crack: '#343c5e',
    star: 1
  }
]
type Hour = (typeof hours)[number]

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
const fade = (hex: string, alpha: number) => `rgba(${[0, 1, 2].map(i => channel(hex, i)).join(',')},${alpha})`
const mix = (a: string, b: string, t: number) =>
  `#${[0, 1, 2]
    .map(i =>
      Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`

function hourAt(metres: number) {
  const at = metres / HOUR
  const from = hours[Math.floor(at) % hours.length]
  const to = hours[(Math.floor(at) + 1) % hours.length]
  const t = clamp((at - Math.floor(at) - 0.7) / 0.3, 0, 1) // 前七成不变，后三成过渡
  if (!t) return from
  const step = Math.round(t * 48) / 48 // 分成小步，贴图不用每帧重画
  return Object.fromEntries(
    Object.entries(from).map(([key, value]) => {
      const next = to[key as keyof Hour]
      return [key, typeof value === 'string' ? mix(value, next as string, step) : value + ((next as number) - value) * step]
    })
  ) as Hour
}

// —— 远山 ——

/** 一排山头叠出来的轮廓，返回某处离底多高。每座山的位置、胖瘦、高矮只算一次。 */
function skyline(seed: number, low: number, high: number, wide: number) {
  const peaks = new Map<number, [centre: number, half: number, size: number]>()
  const peak = (i: number) => {
    let one = peaks.get(i)
    if (!one)
      peaks.set(i, (one = [i + 0.5 + (hash(i + seed) - 0.5) * 0.5, wide * (0.75 + hash(i + seed + 50) * 0.5), low + (high - low) * hash(i + seed + 99) ** 1.3]))
    return one
  }
  return (x: number) => {
    let sum = 0
    const cell = Math.floor(x)
    for (let i = cell - 2; i <= cell + 2; i++) {
      const [centre, half, size] = peak(i)
      sum += (size * Math.exp(-(Math.abs((x - centre) / half) ** 1.9))) ** 2 // 平方和再开方：平滑地取大，山谷是圆的
    }
    return Math.sqrt(sum)
  }
}
const farPeaks = skyline(3, 0.42, 1.12, 0.33)
const nearHills = skyline(31, 0.03, 0.36, 0.44)

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  color: string
}

const SHRINK = 5
const skiPath = typeof Path2D === 'undefined' ? undefined : new Path2D('M-34-2H29Q37-3 40-11')

export class SkiScene {
  camera = 0 // 镜头纵向位置，跟随时稍微滞后
  shake = 0
  flash = 0
  private level = 0 // 更慢的一条跟随线，远山据此上下错开，掉下去才有高度
  private high = 0 // 0 贴着雪面，1 飞得很高：人往画面上方挪，镜头拉远
  private clock = 0
  private small: HTMLCanvasElement[] = []
  private bits: Bit[] = []
  private notes: { x: number; y: number; text: string; t: number; big: boolean }[] = []
  private trail: { x: number; y: number; t: number; hot: number }[] = []

  constructor(
    private ctx: Ctx,
    private ads: AdCopy,
    private skier: { scarf: number; balls: number },
    private place: string // 起点牌子上的名字
  ) {}

  reset(run: Run) {
    this.camera = this.level = run.state.y
    this.shake = this.flash = this.high = 0
    this.bits = []
    this.notes = []
    this.trail = []
  }

  burst(x: number, y: number, count: number, color: string, power = 220, vx = 0) {
    for (let i = 0; i < count && this.bits.length < 260; i++) {
      this.bits.push({ x, y, vx: rand(-power, power) + vx, vy: rand(-power * 1.3, 40), r: rand(1.4, 4.4), life: rand(0.4, 0.9), color })
    }
  }

  note(x: number, y: number, text: string, big = false) {
    this.notes.push({ x, y, text, t: 0, big })
  }

  update(run: Run, dt: number) {
    const { state } = run
    this.clock += dt
    this.camera += (state.y - this.camera) * Math.min(1, dt * 8)
    this.level += (this.camera - this.level) * Math.min(1, dt * 0.7)
    // 快到崖边就先把下面露出来
    const edge = state.cliffs.find(cliff => cliff.lip > state.x)
    const near = edge ? clamp(1 - (edge.lip - state.x) / 620, 0, 1) * 0.55 : 0
    const aim = Math.max(near, clamp((run.surface(state.x) - state.y) / 560, 0, 1))
    this.high += (aim - this.high) * Math.min(1, dt * 2.6)
    this.shake = Math.max(0, this.shake - dt)
    this.flash = Math.max(0, this.flash - dt * 2.4)

    for (const point of this.trail) point.t += dt
    this.trail = this.trail.filter(point => point.t < 0.75)
    if (state.air || state.eagle > 0 || state.boost > 0 || state.ledge) {
      const hot = state.boost > 0 || state.eagle > 0 ? (run.times() > 3 ? 2 : 1) : 0
      this.trail.push(state.eagle > 0 ? { x: state.x - 62, y: state.y - 90, t: 0, hot } : { x: state.x - 8, y: state.y - 14, t: 0, hot })
    }
    if (!state.over && Math.random() < dt * 70) {
      if (state.ledge?.kind === 'wire')
        this.bits.push({
          x: state.x - 10,
          y: state.y,
          vx: state.speed * 0.5 + rand(-60, 60),
          vy: rand(-160, 60),
          r: rand(1, 2.4),
          life: 0.4,
          color: Math.random() < 0.6 ? AMBER : '#fff'
        })
      else if (!state.air && state.eagle <= 0)
        this.bits.push({
          x: state.x - 18,
          y: state.y,
          vx: state.speed * 0.4,
          vy: rand(-130, -20),
          r: rand(1, 4),
          life: 0.5,
          color: state.boost > 0 ? '#ffe2a0' : paper.snow
        })
    }
    for (const bit of this.bits) {
      bit.life -= dt
      bit.vy += 600 * dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
    }
    this.bits = this.bits.filter(bit => bit.life > 0)
    for (const note of this.notes) note.t += dt
    this.notes = this.notes.filter(note => note.t < 1.1)
  }

  // —— 远景 ——

  private sky(w: number, h: number, drift: number, hour: Hour) {
    const { ctx, clock } = this
    const x = w * 0.5
    const y = h * 0.86 + drift * 0.3
    const reach = Math.hypot(w * 0.62, h)
    const sky = ctx.createRadialGradient(x, y, 0, x, y, reach)
    sky.addColorStop(0, hour.core)
    sky.addColorStop(0.17, hour.glow)
    sky.addColorStop(0.4, hour.mid)
    sky.addColorStop(0.64, hour.far)
    sky.addColorStop(1, hour.edge)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    if (hour.star > 0.02) {
      ctx.fillStyle = '#eef4fb'
      for (let i = 0; i < 70; i++) {
        ctx.globalAlpha = hour.star * (0.45 + 0.4 * Math.sin(clock * 1.5 + i * 7))
        ctx.beginPath()
        ctx.arc(hash(i + 1) * w, hash(i + 101) * h * 0.5, 0.5 + hash(i + 201), 0, TAU)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    // 光芒：一圈宽窄不一的扇形，慢慢转
    const beam = ctx.createRadialGradient(x, y, 0, x, y, reach)
    beam.addColorStop(0, fade(hour.core, 0.34))
    beam.addColorStop(0.5, fade(hour.glow, 0.17))
    beam.addColorStop(1, fade(hour.glow, 0))
    ctx.fillStyle = beam
    for (const [count, turn, wide] of [
      [13, 0.022, 0.2],
      [9, -0.014, 0.3]
    ]) {
      // 两圈疏密不同、方向相反，叠起来就不死板
      ctx.beginPath()
      for (let i = 0; i < count; i++) {
        const a = clock * turn + ((i + hash(i + count) * 0.6) / count) * TAU
        ctx.moveTo(x, y)
        ctx.arc(x, y, reach, a, a + wide * (0.25 + hash(i + 5) * 0.75))
        ctx.closePath()
      }
      ctx.fill()
    }
  }

  /**
   * 填满 top(x) 以下的一块：边缘一圈光，往里沉成底色。
   * 渐变在缩小五倍的小画布上一圈圈描出来，放大后自然柔和，也比直接描省事。
   */
  private body(layer: number, [x0, y0, x1, y1]: number[], step: number, top: (x: number) => number, edge: string, core: string, thick: number) {
    const { ctx } = this
    const line = new Path2D()
    for (let x = x0 - thick; x <= x1 + thick + step; x += step) line.lineTo(x, top(x))

    const w = Math.ceil((x1 - x0) / SHRINK)
    const h = Math.ceil((y1 - y0) / SHRINK)
    const small = (this.small[layer] ??= document.createElement('canvas'))
    if (small.width < w) small.width = w + 40
    if (small.height < h) small.height = h + 40
    const brush = small.getContext('2d')!
    brush.setTransform(1, 0, 0, 1, 0, 0)
    brush.fillStyle = core
    brush.fillRect(0, 0, w + 1, h + 1)
    brush.setTransform(1 / SHRINK, 0, 0, 1 / SHRINK, -x0 / SHRINK, -y0 / SHRINK)
    brush.lineJoin = 'round'
    const rings = Math.ceil(thick / SHRINK)
    for (let i = rings - 1; i >= 0; i--) {
      brush.strokeStyle = mix(core, edge, (1 - i / rings) ** 2)
      brush.lineWidth = ((i + 1) / rings) * thick * 2
      brush.stroke(line)
    }

    ctx.save()
    line.lineTo(x1 + thick, y1 + 20)
    line.lineTo(x0 - thick, y1 + 20)
    ctx.clip(line)
    ctx.drawImage(small, 0, 0, w, h, x0, y0, w * SHRINK, h * SHRINK)
    ctx.restore()
  }

  private backdrop(w: number, h: number, x: number, hour: Hour) {
    const { ctx } = this
    const size = Math.min(w * 1.6, Math.max(h, Math.min(w, h * 1.4) * 0.8)) // 直屏时山也别太高
    const drift = clamp((this.level - this.camera) * 0.4, -h * 0.22, h * 0.22)
    this.sky(w, h, drift, hour)

    const gap = Math.max(300, size * 0.56)
    const sea = h * 1.02 + drift * 0.5 + this.high * size * 0.08
    const far = (at: number) => sea - size * farPeaks((at + x * 0.045) / gap)
    this.body(0, [0, 0, w, h], 6, far, hour.peakRim, hour.peak, 46)
    // 背着太阳的一圈亮边
    ctx.beginPath()
    for (let at = 0; at <= w + 6; at += 6) ctx.lineTo(at, far(at))
    ctx.strokeStyle = fade(hour.glow, 0.45)
    ctx.lineWidth = 1.6
    ctx.stroke()

    const step = Math.max(240, size * 0.5)
    const base = h * 0.98 + drift + this.high * size * 0.3
    const near = (at: number) => base - size * nearHills((at + x * 0.13) / step)
    this.body(1, [0, h * 0.3, w, h], 6, near, hour.hillRim, hour.hill, 58)

    // 小山上歪着的几棵松树
    const every = 118
    for (let i = Math.floor((x * 0.13) / every) - 1; i * every - x * 0.13 < w + 40; i++) {
      if (hash(i + 700) < 0.45) continue
      const px = i * every - x * 0.13 + hash(i + 720) * 70
      ctx.save()
      ctx.translate(px, near(px) + 3)
      ctx.rotate(Math.atan2(near(px + 5) - near(px - 5), 10) * 0.55)
      const s = 0.3 + hash(i + 740) * 0.16
      ctx.scale(s, s)
      drawPine(ctx, { pine: hour.peak, cap: hour.hillRim })
      ctx.restore()
    }
  }

  // —— 坡上的东西 ——

  /** 站在雪面上画。lean 是跟着坡度歪多少。 */
  private plant(run: Run, x: number, lean: number, sink: number, paint: () => void) {
    const { ctx } = this
    ctx.save()
    ctx.translate(x, run.surface(x) + sink)
    ctx.rotate(Math.atan(run.slopeAt(x)) * lean)
    paint()
    ctx.restore()
  }

  private woods(run: Run, left: number, right: number, hour: Hour) {
    const { ctx } = this
    const { cliffs } = run.state
    for (let i = Math.floor(left / 74) - 1; i < right / 74 + 1; i++) {
      // 三五棵一丛，丛与丛之间空着
      if (hash(Math.floor(i / 5) + 60) < 0.42 || hash(i) < 0.24) continue
      const x = i * 74 + hash(i + 11) * 44
      if (Math.abs(x - 190) < 130 || cliffs.some(cliff => (x > cliff.lip - 90 && x < cliff.from + cliff.width * 0.8) || Math.abs(x - cliff.from + 130) < 60))
        continue
      const s = 0.62 + hash(i + 21) * 0.62
      this.plant(run, x, 0.25, 7, () => {
        ctx.scale(s, s)
        drawPine(ctx, hour)
      })
    }
  }

  private wire(run: Run, wire: Ledge, hour: Hour) {
    const { ctx } = this
    const gap = (wire.end - wire.x) / (wire.tops.length - 1)
    ctx.fillStyle = '#2a2230'
    wire.tops.forEach((y, i) => {
      const x = wire.x + i * gap
      ctx.fillRect(x - 4.5, y - 14, 9, run.surface(x) - y + 24)
      ctx.fillRect(x - 22, y + 3, 44, 6)
      ctx.fillRect(x - 3, y - 4, 6, 8)
    })
    ctx.fillStyle = hour.cap
    ctx.beginPath()
    wire.tops.forEach((y, i) => {
      const x = wire.x + i * gap
      ctx.roundRect(x - 6.5, y - 18, 13, 6, 3)
      ctx.roundRect(x - 22, y, 15, 4, 2)
      ctx.roundRect(x + 7, y, 15, 4, 2)
    })
    ctx.fill()
    const trace = (dy: number) => {
      ctx.beginPath()
      for (let x = wire.x; x < wire.end; x += 10) ctx.lineTo(x, ledgeAt(wire, x) + dy)
      ctx.lineTo(wire.end, ledgeAt(wire, wire.end) + dy)
      ctx.stroke()
    }
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#2a2230'
    ctx.lineWidth = 4
    trace(2)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2.6
    trace(0)
  }

  private popup(run: Run, popup: Popup) {
    const { ctx } = this
    if (popup.state !== 'up' && popup.t > 0.6) return
    const wobble = popup.kind === 'shake' && popup.state === 'up' ? Math.sin(this.clock * 34) * 0.07 : 0
    const float = popup.kind === 'float' && popup.state === 'up' ? Math.sin(this.clock * 3 + popup.x) * 3 : 0
    ctx.save()
    ctx.translate(popup.x, run.surface(popup.x) + 4 - popup.lift + float)
    ctx.rotate(Math.atan(run.slopeAt(popup.x)) + wobble)
    if (popup.state === 'flat') {
      ctx.globalAlpha = 1 - popup.t / 0.6
      ctx.scale(1 + popup.t * 0.4, Math.max(0.08, 1 - popup.t * 8))
    } else if (popup.state === 'gone') {
      ctx.globalAlpha = 1 - popup.t / 0.6
      ctx.translate(popup.t * 520, -popup.t * 420)
      ctx.rotate(popup.t * 9)
    } else if (popup.state === 'shut') {
      // 往右上角的叉里缩进去
      const left = Math.max(0, 1 - popup.t * 4)
      ctx.translate((popup.w / 2) * (1 - left), -popup.h * (1 - left))
      ctx.scale(left, left)
    }
    drawPopup(ctx, popup, this.ads)
    if (popup.kind === 'splash' && popup.state === 'up') {
      ctx.fillStyle = 'rgba(8, 12, 26, 0.55)'
      ctx.beginPath()
      ctx.roundRect(popup.w / 2 - 46, -popup.h + 5, 41, 16, 8)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = font(10)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`${Math.ceil(popup.left * 2)} ${this.ads.skip}`, popup.w / 2 - 25.5, -popup.h + 13.5, 36)
    }
    ctx.restore()
  }

  /** 身后拖出来的一道弧线：腾空是白的，加速是金的，连击高了变成蓝的。 */
  private ribbon() {
    const { ctx, trail } = this
    ctx.lineCap = 'butt' // 半透明的短线首尾相接，圆头会叠出一串珠子
    for (const inner of [false, true]) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1]
        const b = trail[i]
        if (b.x - a.x > 60 || (inner && !b.hot)) continue // 中间断过；白线不用再描亮心
        const life = 1 - b.t / 0.75
        ctx.globalAlpha = inner ? life : life * (b.hot ? 0.9 : 0.5)
        ctx.strokeStyle = inner ? '#fffbe0' : ['#ffffff', '#ffc933', '#46d3f5'][b.hot]
        ctx.lineWidth = life * (inner ? 5 : b.hot ? 15 : 5)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }

  private man(run: Run) {
    const { ctx, skier } = this
    const { state } = run
    const [band, dark] = paper.scarves[skier.scarf % paper.scarves.length]
    const carried = state.eagle > 0
    ctx.save()
    ctx.translate(state.x, state.y - 30)
    ctx.rotate(state.tumble > 0 ? state.angle - state.tumble * 9 : state.angle)
    if (carried) {
      ctx.save()
      ctx.translate(4, -62)
      ctx.scale(1.25, 1.25)
      drawEagle(ctx, this.clock * (state.vy < 0 ? 15 : 7), true)
      ctx.restore()
    }
    ctx.translate(0, 30)
    const radii = skier.balls > 2 ? [18, 14, 11.5] : [20, 15]
    const flying = state.air || carried
    if (!carried) {
      // 雪杖
      ctx.strokeStyle = paper.twig
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(18, -34)
      ctx.lineTo(-14, state.air ? -14 : -4)
      ctx.stroke()
    }
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = state.boost > 0 ? '#e58a1c' : dark
    ctx.lineWidth = 4.4
    ctx.translate(3, -2)
    ctx.stroke(skiPath!)
    ctx.translate(-3, 2)
    ctx.strokeStyle = state.boost > 0 ? '#ffd46a' : band
    ctx.stroke(skiPath!)
    const squash = flying ? 1.03 : 1
    ctx.scale(1 / squash, squash)
    drawMan(ctx, paper, {
      x: -2,
      y: -radii[0] - 3,
      radii,
      lean: flying ? 0.04 : 0.16,
      look: { x: 0.85, y: flying ? 0.35 : 0.1 },
      grow: 1,
      scarf: skier.scarf,
      wrapped: true,
      goggles: true,
      flutter: this.clock * 13,
      cheer: carried ? 1 : state.ledge ? 0.9 : state.air ? 0.7 : 0.15
    })
    ctx.restore()
    if (state.shield) {
      ctx.fillStyle = PINK
      for (let i = 0; i < 5; i++) {
        const a = this.clock * 2.4 + (i / 5) * TAU
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(a)
        drawLeaf(ctx, state.x + Math.cos(a) * 44, state.y - 34 + Math.sin(a) * 40, 17, a)
      }
      ctx.globalAlpha = 1
    }
  }

  /** 追在后面的弹窗墙：一堆翻滚的弹窗裹在雪雾里。 */
  private wall(run: Run, left: number) {
    const { ctx, clock } = this
    const front = run.state.chaser
    if (front < left - 160) return
    for (let i = 0; i < 34; i++) {
      const back = hash(i + 7) ** 1.3 * 620
      const x = front - 20 - back + Math.sin(clock * 3 + i) * 12
      const lift = hash(i + 57) * Math.min(330, 60 + back * 0.9) + Math.abs(Math.sin(clock * (2 + hash(i)) + i)) * 34
      ctx.save()
      ctx.translate(x, run.surface(x) - lift)
      ctx.rotate(Math.sin(clock * (1.5 + hash(i + 9) * 2) + i * 2) * 0.7)
      const kind = i % 9 === 4 ? 'splash' : i % 7 === 3 ? 'float' : i % 5 === 1 ? 'shake' : 'plain'
      const [w, h] = { plain: i % 3 ? [78, 48] : [62, 74], shake: [70, 54], float: [74, 44], splash: [84, 122] }[kind]
      drawPopup(ctx, { kind, w, h, label: i % 6 }, this.ads)
      ctx.restore()
    }
    ctx.fillStyle = '#fbfaf6'
    ctx.globalAlpha = 0.92
    for (let i = 0; i < 26; i++) {
      const x = front + 14 - hash(i + 77) * 560
      ctx.beginPath()
      ctx.arc(x, run.surface(x) - 6 - Math.abs(Math.sin(clock * 4 + i * 1.7)) * 26, 24 + hash(i + 33) * 30, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  /** best：以前滑到过多远（米），在那里插一面旗。 */
  draw(run: Run, width: number, height: number, ratio: number, best: number) {
    const { ctx, clock, high } = this
    const { state } = run
    const hour = hourAt(run.metres())
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    this.backdrop(width, height, state.x, hour)

    // 世界坐标：雪人固定在左侧三成处，窄屏拉远一点；飞高了镜头再拉远
    const scale = clamp(Math.min(width / 1050, height / 580), 0.56, 1.3) * (1 - 0.2 * high)
    const viewW = width / scale
    const viewH = height / scale
    const left = state.x - viewW * (viewW < 800 ? 0.26 : 0.29)
    const right = left + viewW
    const top = this.camera - viewH * ((height > width ? 0.64 : 0.56) - 0.27 * high)
    const jolt = this.shake > 0 ? Math.sin(clock * 90) * this.shake * 16 : 0
    ctx.save()
    ctx.scale(scale, scale)
    ctx.translate(-left, jolt - top)
    const seen = (x: number, margin = 120) => x > left - margin && x < right + margin

    for (const ledge of state.ledges)
      if (ledge.kind === 'cloud' && ledge.x < right + 40 && ledge.end > left - 40) drawCloud(ctx, hour, ledge.x, ledge.end, x => ledgeAt(ledge, x))
    this.woods(run, left - 60, right + 60, hour)
    if (left < 320) this.plant(run, 190, 0.6, 4, () => drawBoard(ctx, hour, this.place))
    const mark = Math.max(1, Math.round((left + right) / 2 / 20000)) * 20000
    const blocked = state.cliffs.some(cliff => mark > cliff.from - 160 && mark < cliff.from + cliff.width)
    if (seen(mark) && !blocked) this.plant(run, mark, 0.4, 4, () => drawGantry(ctx, hour, `${mark / 40} m`))
    for (const sign of state.signs) if (seen(sign.x)) this.plant(run, sign.x, 0.5, 4, () => drawSign(ctx, hour, sign.kind))
    for (const ledge of state.ledges) if (ledge.kind === 'wire' && ledge.x < right + 40 && ledge.end > left - 40) this.wire(run, ledge, hour)
    if (best > 60 && seen(best * 40)) this.flag(run, best, hour)

    const cliffs = state.cliffs.filter(cliff => cliff.from < right + 40 && cliff.lip > left - 60)
    for (const { from, lip } of cliffs) drawRock(ctx, hour, from, lip, run.surface, run.ground)
    this.body(2, [left - 20, top - 20, right + 20, top + viewH + 20], 10, run.ground, hour.snow, hour.deep, 170)
    for (const { from, lip } of cliffs) drawEave(ctx, hour, from, lip, run.surface)

    ctx.fillStyle = PINK
    for (const { x, y, taken } of state.leafItems) if (!taken && seen(x, 30)) drawLeaf(ctx, x, y + Math.sin(clock * 3 + x) * 4, 38, Math.sin(clock * 2 + x) * 0.3)
    for (const { x, y, taken } of state.closers) {
      if (taken || !seen(x)) continue
      const bob = y + Math.sin(clock * 3) * 5
      ctx.fillStyle = 'rgba(255, 243, 160, 0.4)'
      ctx.beginPath()
      ctx.arc(x, bob, 32 + Math.sin(clock * 6) * 4, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fbfafc'
      ctx.beginPath()
      ctx.arc(x, bob, 21, 0, TAU)
      ctx.fill()
      cross(ctx, x, bob, 7, '#c9435f', 4.6)
    }
    for (const popup of state.popups) if (seen(popup.x)) this.popup(run, popup)
    for (const { x, y, taken } of state.eagles) {
      if (taken || !seen(x)) continue
      ctx.save()
      ctx.translate(x, y + Math.sin(clock * 5) * 7)
      ctx.scale(1.25, 1.25)
      drawEagle(ctx, clock * 9, false)
      ctx.restore()
    }

    if (!state.over) this.ribbon()
    this.man(run)
    this.wall(run, left)

    for (const bit of this.bits) {
      ctx.globalAlpha = Math.min(1, bit.life * 2.5)
      ctx.fillStyle = bit.color
      ctx.beginPath()
      ctx.arc(bit.x, bit.y, bit.r, 0, TAU)
      ctx.fill()
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    for (const note of this.notes) {
      ctx.globalAlpha = clamp((1.1 - note.t) * 2.4, 0, 1)
      ctx.font = font(note.big ? 26 : 19)
      ctx.strokeStyle = 'rgba(4, 32, 42, 0.8)'
      ctx.lineWidth = 5
      ctx.fillStyle = note.big ? AMBER : '#fff'
      const x = note.x + note.t * 200
      const y = note.y - note.t * 46
      ctx.strokeText(note.text, x, y)
      ctx.fillText(note.text, x, y)
    }
    ctx.globalAlpha = 1

    // 弹窗墙还在画面外时，在左边标出它离得多近
    if (state.chaser < left - 10 && !state.over) {
      const gap = Math.round((state.x - state.chaser) / 40)
      const close = gap < 11
      ctx.save()
      ctx.translate(left + 40, top + viewH * 0.42 + Math.sin(clock * (close ? 14 : 5)) * 3)
      ctx.fillStyle = close ? '#d8402f' : 'rgba(4, 32, 42, 0.72)'
      ctx.beginPath()
      ctx.roundRect(-24, -15, 58, 30, 4)
      ctx.moveTo(-23, -7)
      ctx.lineTo(-32, 0)
      ctx.lineTo(-23, 7)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = font(14)
      ctx.fillText(`${gap} m`, 5, 1)
      ctx.restore()
    }
    ctx.restore()

    // 零星的雪花
    ctx.fillStyle = '#fff'
    ctx.globalAlpha = 0.7
    ctx.beginPath()
    for (let i = 0; i < 30; i++) {
      const r = 0.6 + hash(i + 501)
      const x = (((hash(i + 301) * width - state.x * 0.5 * r - clock * 20) % width) + width) % width
      const y = (((hash(i + 401) * height + clock * 60 * r - this.camera * 0.3 * r) % height) + height) % height
      ctx.moveTo(x + r * 1.4, y)
      ctx.arc(x, y, r * 1.4, 0, TAU)
    }
    ctx.fill()
    ctx.globalAlpha = 1
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 246, 200, ${this.flash * 0.6})`
      ctx.fillRect(0, 0, width, height)
    }
  }

  private flag(run: Run, best: number, hour: Hour) {
    const { ctx, clock } = this
    const x = best * 40
    const y = run.surface(x)
    ctx.fillStyle = hour.rock
    ctx.fillRect(x - 2, y - 92, 4, 98)
    ctx.fillStyle = paper.scarves[this.skier.scarf % paper.scarves.length][0]
    ctx.beginPath()
    ctx.moveTo(x + 2, y - 92)
    for (let i = 0; i <= 6; i++) ctx.lineTo(x + 2 + i * 8, y - 92 + Math.sin(clock * 7 - i * 0.9) * i * 0.6)
    for (let i = 6; i >= 0; i--) ctx.lineTo(x + 2 + i * 8, y - 64 + Math.sin(clock * 7 - i * 0.9) * i * 0.6)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = font(12)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${best} m`, x + 7, y - 78, 42)
  }
}
