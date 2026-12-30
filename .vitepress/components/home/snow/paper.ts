import { LEAF } from '../../shared/leaf'

// 剪纸风的雪：米白色块、不描边，背光一侧用淡紫颗粒带过去。雪球、雪人、冰屋、雪车都在这里画，
// 首页的雪景和滑雪小游戏共用。

export type Ctx = CanvasRenderingContext2D
type RGB = [number, number, number]

export interface Paper {
  snow: string
  grain: RGB // 背光面的颗粒
  cap: string // 标题上的积雪，和底下垫的影子
  under: string
  brick: string // 冰屋的砖缝
  door: string
  ink: string // 眼睛
  twig: string
  nose: string
  glass: string
  trim: string // 雪车腰线、轮毂
  flake: string
  scarves: [string, string][] // [围巾, 垂下来那段]
}

export const papers: Record<'dark' | 'light', Paper> = {
  dark: {
    snow: '#e6e5e1',
    grain: [194, 195, 214],
    cap: '#e6e5e1',
    under: 'rgba(38, 44, 84, 0.7)',
    brick: '#c9c9d6',
    door: '#1c1e29',
    ink: '#2b2b2b',
    twig: '#6f665e',
    nose: '#e5754c',
    glass: '#9fb6cc',
    trim: '#e5754c',
    flake: '#e4e6ec',
    scarves: [
      ['#e5754c', '#c75a35'],
      ['#d9728c', '#b4516e'],
      ['#e9a45c', '#c88243'],
      ['#6f97cf', '#4f76ad']
    ]
  },
  // 白天是印在纸上的：雪比纸深一点，才看得见
  light: {
    snow: '#d6dff0',
    grain: [146, 166, 208],
    cap: '#fbfcff',
    under: 'rgba(27, 50, 102, 0.6)',
    brick: '#a9b9da',
    door: '#1b3266',
    ink: '#1b3266',
    twig: '#6b7ca6',
    nose: '#cf4460',
    glass: '#8fb0e6',
    trim: '#cf4460',
    flake: '#8ba1c9',
    scarves: [
      ['#cf4460', '#a93049'],
      ['#2a57b8', '#1f4490'],
      ['#e08a4a', '#bd6d33'],
      ['#566893', '#3f4f78']
    ]
  }
}

const TAU = Math.PI * 2
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
export const rand = (min: number, max: number) => min + Math.random() * (max - min)
export const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
/** 冲过头再弹回来，用在五官和车轮冒出来的时候。 */
export const pop = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2)

// —— 颗粒 ——

/** 成团的噪点，数值均匀分布在 0–1；四边无缝。 */
const NOISE = 256
let noise: Float32Array | undefined
function speckle() {
  if (noise) return noise
  const raw = Float32Array.from({ length: NOISE * NOISE }, () => Math.random())
  const soft = new Float32Array(raw.length)
  const at = (x: number, y: number) => raw[((y + NOISE) % NOISE) * NOISE + ((x + NOISE) % NOISE)]
  for (let y = 0; y < NOISE; y++) {
    for (let x = 0; x < NOISE; x++) {
      soft[y * NOISE + x] = at(x, y) * 1.4 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1) + 0.6 * (at(x + 1, y + 1) + at(x - 1, y - 1))
    }
  }
  const rank = [...soft.keys()].sort((a, b) => soft[a] - soft[b])
  noise = new Float32Array(raw.length)
  rank.forEach((index, i) => (noise![index] = i / rank.length))
  return noise
}

/** 按 density(x, y) 的疏密撒颗粒，返回一张贴图。 */
function sprinkle(width: number, height: number, color: RGB, alpha: number, density: (x: number, y: number) => number) {
  const grain = speckle()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const amount = clamp((density(x, y) - grain[(y % NOISE) * NOISE + (x % NOISE)]) * 7, 0, 1)
      const i = (y * width + x) * 4
      image.data.set(color, i)
      image.data[i + 3] = amount * alpha * 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

const cache = new Map<string, HTMLCanvasElement>()
function cached(key: string, make: () => HTMLCanvasElement) {
  let canvas = cache.get(key)
  if (!canvas) cache.set(key, (canvas = make()))
  return canvas
}

/** 一团圆形的背光面，右下角最密。大小按档位存，巨型雪球放大着用。 */
function shade(paper: Paper, r: number) {
  const size = Math.min(132, Math.ceil(r / 4) * 4)
  return cached(`${paper.snow}-${size}`, () =>
    sprinkle(size * 2, size * 2, paper.grain, 0.5, (px, py) => {
      const x = (px + 0.5) / size - 1
      const y = (py + 0.5) / size - 1
      const d = Math.hypot(x, y)
      if (d > 0.985) return -1
      return 0.8 * smooth(0.02, 1.05, x * 0.5 + y * 0.72 + d * d * 0.12)
    })
  )
}

/** 积雪表面：斜向的几道明暗，一侧边缘清楚、另一侧用颗粒散开；四边无缝。 */
export function snowField(paper: Paper) {
  const width = 768
  const height = 256
  return cached(`${paper.snow}-field`, () =>
    sprinkle(width, height, paper.grain, 0.3, (x, y) => {
      const turn = (x / width) * TAU
      const wave = (3 * x) / width - y / height + 0.16 * Math.sin(turn) + 0.09 * Math.sin(turn * 2 + 1) + 0.02 * Math.sin((y / height) * TAU * 4)
      const band = wave - Math.floor(wave)
      return (0.06 + 0.62 * smooth(0.95, 0.1, band)) * Math.min(1, band * 40)
    })
  )
}

// —— 雪球 ——

/** 单位圆上的几种手剪轮廓，不太圆，滚起来才看得出在转。 */
const outlines =
  typeof Path2D === 'undefined'
    ? []
    : [0, 1, 2, 3, 4].map(seed => {
        const points = Array.from({ length: 15 }, (_, i) => {
          const a = (i / 15) * TAU
          const r = 1 + 0.022 * Math.sin(a * 2 + seed * 1.7) + 0.02 * Math.sin(a * 3 + seed * 2.9) + 0.013 * Math.sin(a * 5 + seed * 4.3)
          return [Math.cos(a) * r, Math.sin(a) * r]
        })
        return closed(points)
      })

/** 过各点中点的圆滑闭合曲线。 */
function closed(points: number[][]) {
  const path = new Path2D()
  const last = points[points.length - 1]
  path.moveTo((last[0] + points[0][0]) / 2, (last[1] + points[0][1]) / 2)
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]
    path.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
  })
  path.closePath()
  return path
}

export const leafPath = typeof Path2D === 'undefined' ? undefined : new Path2D(LEAF)

export function drawBall(ctx: Ctx, paper: Paper, x: number, y: number, r: number, angle: number, shape: number, print = false) {
  ctx.save()
  ctx.translate(x, y)
  ctx.save()
  ctx.rotate(angle)
  ctx.scale(r, r)
  ctx.fillStyle = paper.snow
  ctx.fill(outlines[shape % outlines.length])
  // 粘在表面的几道雪痕跟着转
  ctx.strokeStyle = `rgba(${paper.grain}, 0.55)`
  ctx.lineWidth = Math.min(0.06, 2 / r)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, 0.62, 3.5, 3.95)
  ctx.moveTo(Math.cos(5.3) * 0.4, Math.sin(5.3) * 0.4)
  ctx.arc(0, 0, 0.4, 5.3, 5.75)
  ctx.moveTo(Math.cos(1.5) * 0.7, Math.sin(1.5) * 0.7)
  ctx.arc(0, 0, 0.7, 1.5, 1.8)
  ctx.stroke()
  if (print) {
    // 滚到整屏大：雪面上压出一片枫叶
    ctx.scale(0.016, 0.016)
    ctx.translate(-50, -50)
    ctx.fillStyle = `rgba(${paper.grain}, 0.6)`
    ctx.fill(leafPath!)
  }
  ctx.restore()
  ctx.drawImage(shade(paper, r), -r, -r, r * 2, r * 2)
  ctx.restore()
}

// —— 雪人 ——

export interface Man {
  x: number // 最底下那颗的球心
  y: number
  radii: number[] // 从下往上
  lean: number // 整个人歪了多少，弧度
  look: { x: number; y: number } // 看向哪里，-1–1
  grow: number // 脸和手长出来多少，0–1
  blink?: number // 1 是闭眼
  scarf: number // 围巾花色；两颗球的雪人没有围巾
  wrapped?: boolean // 两颗球也围上（滑雪时）
  shapes?: number[]
  cheer?: number // 手往上举多少
  goggles?: boolean // 雪镜
  flutter?: number // 围巾往后飘，值是飘动的相位；不给就垂着
}

export const JOINT = 0.72 // 上下两颗球心的距离占半径之和的比例

/** 每颗球的球心。 */
export function spine({ x, y, radii, lean }: Pick<Man, 'x' | 'y' | 'radii' | 'lean'>) {
  const points = [{ x, y }]
  for (let i = 1; i < radii.length; i++) {
    const gap = (radii[i - 1] + radii[i]) * JOINT
    x += Math.sin(lean) * gap
    y -= Math.cos(lean) * gap
    points.push({ x, y })
  }
  return points
}

function arms(ctx: Ctx, paper: Paper, r: number, grow: number, cheer: number) {
  ctx.strokeStyle = paper.twig
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side * r, r)
    ctx.translate(0.72, -0.2)
    ctx.rotate(-0.32 - cheer * 0.75)
    ctx.scale(grow, grow)
    ctx.lineWidth = 0.09
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0.6, 0)
    ctx.moveTo(0.38, 0)
    ctx.lineTo(0.56, -0.22)
    ctx.moveTo(0.4, 0)
    ctx.lineTo(0.58, 0.16)
    ctx.stroke()
    ctx.restore()
  }
}

function face(ctx: Ctx, paper: Paper, r: number, man: Man) {
  const { look, grow, blink = 0 } = man
  const turn = clamp(look.x, -1, 1)
  const nod = clamp(look.y, -1, 1)
  ctx.save()
  ctx.scale(r, r)
  // 眼睛：头转过去时靠边那只挤近一点
  const open = pop(clamp(grow * 2.2, 0, 1))
  ctx.fillStyle = paper.ink
  for (const side of [-1, 1]) {
    const x = Math.sin(turn * 0.42 + side * 0.36)
    ctx.beginPath()
    ctx.ellipse(x, -0.2 + nod * 0.13, 0.112 * open, 0.112 * open * Math.max(0.12, 1 - blink), 0, 0, TAU)
    ctx.fill()
  }
  if (man.goggles) {
    ctx.fillStyle = paper.ink
    ctx.fillRect(-0.97, -0.4, 1.94, 0.26)
    ctx.beginPath()
    ctx.roundRect(turn * 0.3 - 0.56, -0.52, 1.12, 0.52, 0.2)
    ctx.fill()
    ctx.fillStyle = paper.trim
    ctx.beginPath()
    ctx.roundRect(turn * 0.3 - 0.47, -0.44, 0.94, 0.36, 0.14)
    ctx.fill()
    ctx.fillStyle = 'rgba(255, 236, 200, 0.75)'
    ctx.beginPath()
    ctx.roundRect(turn * 0.3 - 0.36, -0.38, 0.3, 0.1, 0.05)
    ctx.fill()
  }
  // 胡萝卜：正对着看是个圆头，转过去才显出长度
  const long = clamp(Math.hypot(turn, nod * 0.7), 0, 1)
  const size = pop(clamp(grow * 2.2 - 1, 0, 1))
  ctx.translate(turn * 0.2, 0.09 + nod * 0.12)
  ctx.rotate(Math.atan2(nod * 0.55 - Math.abs(turn) * 0.24, turn || 0.001))
  ctx.scale(size, size)
  const tip = 0.14 + 0.62 * long
  ctx.fillStyle = paper.nose
  ctx.beginPath()
  ctx.moveTo(-0.05, -0.12)
  ctx.quadraticCurveTo(tip * 0.62, -0.16, tip, -0.035)
  ctx.quadraticCurveTo(tip + 0.05, 0.02, tip - 0.03, 0.05)
  ctx.quadraticCurveTo(tip * 0.5, 0.17, -0.05, 0.13)
  ctx.quadraticCurveTo(-0.13, 0.005, -0.05, -0.12)
  ctx.fill()
  ctx.restore()
}

export function drawMan(ctx: Ctx, paper: Paper, man: Man) {
  const { radii, lean, grow } = man
  const points = spine(man)
  const top = radii.length - 1
  const holds = Math.max(0, top - 1) // 手长在头下面那颗
  if (grow > 0) {
    ctx.save()
    ctx.translate(points[holds].x, points[holds].y)
    ctx.rotate(lean)
    arms(ctx, paper, radii[holds], ease(grow * 1.6), man.cheer ?? 0)
    ctx.restore()
  }
  points.forEach(({ x, y }, i) => drawBall(ctx, paper, x, y, radii[i], lean, man.shapes?.[i] ?? i))
  if (grow <= 0) return

  const r = radii[top]
  ctx.save()
  ctx.translate(points[top].x, points[top].y)
  ctx.rotate(lean)
  if (top > 1 || man.wrapped) {
    const [band, tail] = paper.scarves[man.scarf % paper.scarves.length]
    const side = man.look.x < -0.15 ? -1 : 1
    const wrap = ease(grow * 1.4)
    ctx.save()
    ctx.scale(r, r)
    ctx.translate(0, 0.98)
    ctx.scale(wrap, 1)
    ctx.fillStyle = tail
    ctx.beginPath()
    if (man.flutter === undefined) {
      ctx.moveTo(side * 0.1, 0)
      ctx.lineTo(side * 0.7, 0)
      ctx.lineTo(side * 0.9, 1.18 * wrap)
      ctx.lineTo(side * 0.4, 1.34 * wrap)
    } else {
      // 迎着风，往后飘成一条波浪
      const wave = (t: number) => Math.sin(man.flutter! - t * 4.4) * 0.34 * t - t * 0.24
      for (let i = 0; i <= 8; i++) ctx.lineTo(-0.55 - (i / 8) * 2.1, wave(i / 8) - 0.2)
      for (let i = 8; i >= 0; i--) ctx.lineTo(-0.55 - (i / 8) * 2.1, wave(i / 8) + 0.24)
    }
    ctx.fill()
    ctx.fillStyle = band
    ctx.beginPath()
    ctx.roundRect(-0.88, -0.25, 1.76, 0.5, 0.2)
    ctx.fill()
    ctx.restore()
  }
  face(ctx, paper, r, man)
  ctx.restore()
}

// —— 冰屋 ——

export interface Dome {
  width: number
  height: number
  path: Path2D // 以底边中点为原点
  brick: number // 一层砖多高
}

/** 按一堆雪球的大小捏一个圆顶，边上留点不匀。 */
export function domeOf(balls: { x: number; y: number; r: number }[], centre: number, floor: number): Dome {
  const half = Math.max(...balls.map(ball => Math.abs(ball.x - centre) + ball.r)) + 3
  const height = floor - Math.min(...balls.map(ball => ball.y - ball.r))
  const seed = rand(0, TAU)
  const points: number[][] = []
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI
    const lump = 1 + 0.022 * Math.sin(i * 1.9 + seed) + 0.016 * Math.sin(i * 0.9 + seed * 2)
    points.push([Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * half * lump, -(Math.abs(Math.sin(a)) ** 0.86) * height * lump])
  }
  const path = new Path2D()
  path.moveTo(-half - 3, 3)
  points.forEach(([x, y], i) => {
    const next = points[i + 1] ?? [half + 3, 3]
    path.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2)
  })
  path.lineTo(half + 3, 3)
  path.closePath()
  return { width: half * 2, height, path, brick: balls.reduce((sum, ball) => sum + ball.r, 0) / balls.length }
}

export function drawIgloo(ctx: Ctx, paper: Paper, dome: Dome, x: number, y: number, state: { door?: number; opened: number; glow: number }) {
  const { width, height, path } = dome
  const row = dome.brick * 1.3
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = paper.snow
  ctx.fill(path)
  ctx.clip(path)
  const sheet = cached(`${paper.snow}-dome`, () => sprinkle(240, 200, paper.grain, 0.7, (px, py) => 0.9 * smooth(0.42, 1.25, (px / 240) * 0.85 + (py / 200) * 0.42)))
  ctx.drawImage(sheet, -width / 2 - 4, -height, width + 8, height + 4)
  ctx.strokeStyle = paper.brick
  ctx.lineWidth = Math.max(1.4, row * 0.075)
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i * row < height + row; i++) {
    const bottom = -i * row
    const reach = (width / 2) * Math.sqrt(Math.max(0, 1 - ((i * row) / (height * 1.05)) ** 2)) - row * 0.16
    if (reach <= 0) break
    const sag = (along: number) => bottom + (along / width) ** 2 * row * 1.1
    if (i) {
      ctx.moveTo(-reach, sag(reach))
      ctx.quadraticCurveTo(0, bottom - (sag(reach) - bottom), reach, sag(reach))
    }
    for (let k = -4; k <= 4; k++) {
      const at = (k + (i % 2 ? 0.5 : 0)) * row * 1.75
      if (Math.abs(at) > reach) continue
      ctx.moveTo(at, sag(at) - row * 0.14)
      ctx.lineTo(at + row * 0.02, sag(at) - row * 0.84)
    }
  }
  ctx.stroke()
  if (state.door !== undefined) {
    const w = clamp(width * 0.25, dome.brick * 1.3, dome.brick * 2.6)
    const h = w * 1.06 * pop(state.opened)
    const door = new Path2D()
    door.moveTo(state.door - w / 2, 4)
    door.lineTo(state.door - w * 0.49, -h * 0.55)
    door.quadraticCurveTo(state.door - w * 0.4, -h, state.door + w * 0.06, -h * 1.02)
    door.quadraticCurveTo(state.door + w * 0.44, -h * 0.98, state.door + w * 0.5, -h * 0.5)
    door.lineTo(state.door + w / 2, 4)
    ctx.fillStyle = paper.door
    ctx.fill(door)
    if (state.glow > 0) {
      // 有人在家
      const light = ctx.createRadialGradient(state.door, -h * 0.1, 0, state.door, -h * 0.1, h * 1.1)
      light.addColorStop(0, '#ffd59a')
      light.addColorStop(1, '#e58a3c')
      ctx.globalAlpha = state.glow
      ctx.fillStyle = light
      ctx.fill(door)
    }
  }
  ctx.restore()
}

// —— 雪车 ——

export const CAR = { length: 240, wheel: 27, rear: -72, front: 66, nose: 119, seat: -80 } // 车头朝右，原点在车底正中

const carBody =
  typeof Path2D === 'undefined'
    ? undefined
    : new Path2D('M-116-84C-90-90-60-84-36-82L40-80C62-80 88-74 104-66 118-58 122-44 119-32 117-20 108-14 94-14L-98-16C-112-16-119-24-119-36Z')

export interface CarState {
  build: number // 车身长出来多少，0–1，从车尾开始
  trim: number // 腰线、挡风玻璃、轮毂依次出现，0–1
  lamp: number
  spin: number
}

/** 坐在车里的雪人只露出头和围巾。 */
export function drawRiders(ctx: Ctx, paper: Paper, riders: Pick<Man, 'radii' | 'scarf' | 'look' | 'blink'>[], size: number) {
  const room = 124 / Math.max(1, riders.length)
  ctx.save()
  ctx.beginPath()
  ctx.rect(-200, -400, 400, 350)
  ctx.clip()
  riders.forEach((rider, i) => {
    const radii = rider.radii.map(r => r / size)
    const head = radii.at(-1)!
    const reach = spine({ x: 0, y: 0, radii, lean: 0 }).at(-1)!.y
    drawMan(ctx, paper, {
      ...rider,
      radii,
      x: CAR.seat + Math.min(room, 44) * (i + 0.35),
      y: -76 - head * (radii.length > 2 ? 1.45 : 0.75) - reach,
      lean: 0,
      grow: 1
    })
  })
  ctx.restore()
}

/** 车头朝右、在原点画；乘客夹在前后两层之间，由 riders 画。 */
export function drawCar(ctx: Ctx, paper: Paper, state: CarState, riders?: () => void) {
  const { build, trim, lamp } = state
  if (lamp > 0) {
    ctx.save()
    ctx.globalAlpha = lamp
    const beam = ctx.createLinearGradient(112, 0, 350, 0)
    beam.addColorStop(0, 'rgba(240, 184, 96, 0.62)')
    beam.addColorStop(1, 'rgba(240, 184, 96, 0)')
    ctx.fillStyle = beam
    ctx.beginPath()
    ctx.moveTo(110, -54)
    ctx.lineTo(350, -104)
    ctx.lineTo(350, 0)
    ctx.lineTo(110, -44)
    ctx.fill()
    ctx.restore()
  }
  if (trim > 0.3) {
    const up = pop((trim - 0.3) / 0.35)
    ctx.strokeStyle = paper.glass
    ctx.lineWidth = 7
    ctx.lineCap = 'butt'
    ctx.beginPath()
    ctx.moveTo(54, -78)
    ctx.lineTo(54 - 13 * up, -78 - 34 * up)
    ctx.stroke()
  }
  riders?.()
  ctx.save()
  if (build < 1) {
    ctx.beginPath()
    ctx.rect(-130, -120, 252 * build, 130)
    ctx.clip()
  }
  ctx.fillStyle = paper.snow
  ctx.fill(carBody!)
  ctx.save()
  ctx.clip(carBody!)
  const sheet = cached(`${paper.snow}-car`, () => sprinkle(250, 80, paper.grain, 0.6, (x, y) => 0.75 * smooth(0.5, 1.2, (y / 80) * 0.85 + (x / 250) * 0.28)))
  ctx.drawImage(sheet, -125, -92)
  if (trim > 0) {
    ctx.fillStyle = paper.trim
    ctx.beginPath()
    ctx.roundRect(-114, -55, 226 * ease(trim * 2.4), 8, 3)
    ctx.fill()
  }
  ctx.restore()
  ctx.restore()
  for (const [i, x] of [CAR.rear, CAR.front].entries()) {
    if (build < (i ? 0.8 : 0.2)) continue
    drawBall(ctx, paper, x, -CAR.wheel, CAR.wheel, state.spin, i)
    const hub = pop((trim - 0.55 - i * 0.12) / 0.3)
    if (hub <= 0) continue
    ctx.save()
    ctx.translate(x, -CAR.wheel)
    ctx.rotate(state.spin)
    ctx.scale(hub, hub)
    ctx.fillStyle = paper.trim
    ctx.beginPath()
    ctx.arc(0, 0, 12, 0, TAU)
    ctx.fill()
    ctx.fillStyle = paper.snow
    ctx.scale(0.19, 0.19)
    ctx.translate(-50, -50)
    ctx.fill(leafPath!)
    ctx.restore()
  }
  if (lamp > 0) {
    const glow = ctx.createRadialGradient(111, -49, 2, 111, -49, 40)
    glow.addColorStop(0, 'rgba(255, 224, 160, 0.95)')
    glow.addColorStop(0.2, 'rgba(250, 200, 120, 0.55)')
    glow.addColorStop(1, 'rgba(240, 184, 96, 0)')
    ctx.globalAlpha = lamp
    ctx.fillStyle = glow
    ctx.fillRect(70, -90, 82, 82)
    ctx.globalAlpha = 1
  }
}

// —— 插在雪里的滑雪板 ——

/** 原点在雪面，height 是板子露出来的长度。 */
export function drawSkis(ctx: Ctx, paper: Paper, height: number, scarf: number) {
  const [band, dark] = paper.scarves[scarf % paper.scarves.length]
  ctx.save()
  ctx.scale(height / 100, height / 100)
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const side of [-1, 1]) {
    // 雪杖
    ctx.save()
    ctx.translate(side * 21, 6)
    ctx.rotate(side * 0.2)
    ctx.strokeStyle = paper.twig
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -78)
    ctx.stroke()
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(0, -70)
    ctx.lineTo(0, -80)
    ctx.stroke()
    ctx.restore()
  }
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * 6, 8)
    ctx.rotate(side * 0.07)
    ctx.fillStyle = side < 0 ? dark : band
    ctx.beginPath()
    ctx.moveTo(-5.5, 0)
    ctx.lineTo(-5.5, -92)
    ctx.quadraticCurveTo(-5, -108, 2, -110)
    ctx.quadraticCurveTo(6, -106, 5.5, -92)
    ctx.lineTo(5.5, 0)
    ctx.fill()
    ctx.fillStyle = paper.snow
    ctx.fillRect(-5.5, -52, 11, 5)
    ctx.fillRect(-5.5, -43, 11, 2.5)
    ctx.restore()
  }
  ctx.restore()
}
