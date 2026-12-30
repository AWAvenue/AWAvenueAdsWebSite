import type { Popup } from './skiRun'
import { type Ctx, leafPath } from './snow/paper'

// 「滑雪大逃亡」里的东西：弹窗、松树、雪檐断崖、云、老鹰、路牌。只管画，位置由 skiScene.ts 给。

export interface AdCopy {
  plain: readonly string[]
  shake: string
  float: string
  splash: string
  skip: string
}

const TAU = Math.PI * 2
export const PINK = '#d9728c'
export const AMBER = '#ffb52e'
const accents = [PINK, '#2f66b0', '#e5754c', '#7a6690', '#c9435f', '#3f8f7a']
export const font = (size: number) => `700 ${size}px system-ui, sans-serif`
const path = (d: string) => (typeof Path2D === 'undefined' ? undefined : new Path2D(d))

/** 固定的伪随机：同一个位置每帧画出来都一样。 */
export const hash = (n: number) => {
  const value = Math.sin(n * 127.1) * 43758.5453
  return value - Math.floor(value)
}

/** 随天色变的几种颜色。 */
export interface Tones {
  snow: string // 雪面
  deep: string // 雪往下沉的颜色
  pine: string
  cap: string // 树上、牌子上的雪
  rock: string
  crack: string
}

// —— 弹窗 ——

export function cross(ctx: Ctx, x: number, y: number, size: number, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x - size, y - size)
  ctx.lineTo(x + size, y + size)
  ctx.moveTo(x + size, y - size)
  ctx.lineTo(x - size, y + size)
  ctx.stroke()
}

/** 底边中点为原点。 */
function paintPopup(ctx: Ctx, { kind, w, h, label }: Pick<Popup, 'kind' | 'w' | 'h' | 'label'>, ads: AdCopy) {
  const accent = accents[label]
  const card = (x: number, y: number, width: number, height: number, radius: number | number[], color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, radius)
    ctx.fill()
  }
  const text = (value: string, y: number, size: number, color: string) => {
    ctx.font = font(size)
    ctx.fillStyle = color
    ctx.fillText(value, 0, y, w - 10)
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  card(-w / 2 + 3, -h + 3, w, h - 3, kind === 'float' ? h / 2 : 7, 'rgba(8, 12, 26, 0.35)') // 纸片的影子
  if (kind === 'float') {
    card(-w / 2, -h, w, h - 3, h / 2, accent)
    text(ads.float, -h / 2 - 1, 13, '#fff')
    ctx.fillStyle = '#fbfafc'
    ctx.beginPath()
    ctx.arc(w / 2 - 6, -h + 5, 7, 0, TAU)
    ctx.fill()
    cross(ctx, w / 2 - 6, -h + 5, 2.4, '#4a4a5c', 1.5)
    return
  }
  card(-w / 2, -h, w, h - 1, 7, '#fbfafc')
  if (kind === 'splash') {
    card(-w / 2, -h, w, h * 0.66, [7, 7, 0, 0], accent)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h, w, h * 0.66, [7, 7, 0, 0])
    ctx.clip()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
    for (let i = 0; i < 9; i++) {
      // 放射状的光芒，越俗越好
      ctx.beginPath()
      ctx.moveTo(0, -h * 0.6)
      ctx.arc(0, -h * 0.6, 90, (i / 9) * TAU, (i / 9 + 0.05) * TAU)
      ctx.fill()
    }
    ctx.restore()
    text(ads.splash, -h * 0.58, 17, '#fff')
    card(-w * 0.34, -30, w * 0.68, 18, 9, accent)
    return
  }
  card(-w / 2, -h, w, 14, [7, 7, 0, 0], accent)
  cross(ctx, w / 2 - 9, -h + 7, 2.6, '#fff', 1.7)
  if (kind === 'shake') {
    text(ads.shake, -h * 0.36, 14, '#262736')
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    for (const side of [-1, 1]) {
      for (const far of [0, 6]) {
        ctx.beginPath()
        ctx.arc(side * (w / 2 - 14 + far), -h * 0.36, 6, side > 0 ? -0.8 : Math.PI - 0.8, side > 0 ? 0.8 : Math.PI + 0.8)
        ctx.stroke()
      }
    }
    return
  }
  text(ads.plain[label], h > 60 ? -h * 0.55 : -h * 0.35, 12.5, '#262736')
  if (h > 60) card(-w * 0.32, -23, w * 0.64, 13, 6.5, accent)
}

// 弹窗墙一次有几十张，每种只画一遍存成贴图
const sprites = new Map<string, HTMLCanvasElement>()
export function drawPopup(ctx: Ctx, popup: Pick<Popup, 'kind' | 'w' | 'h' | 'label'>, ads: AdCopy) {
  const { kind, w, h, label } = popup
  const key = `${ads.shake}-${kind}-${w}-${h}-${label}`
  let sprite = sprites.get(key)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = (w + 8) * 3
    sprite.height = (h + 4) * 3
    const brush = sprite.getContext('2d')!
    brush.scale(3, 3)
    brush.translate(w / 2 + 1, h + 1)
    paintPopup(brush, popup, ads)
    sprites.set(key, sprite)
  }
  ctx.drawImage(sprite, -w / 2 - 1, -h - 1, w + 8, h + 4)
}

// —— 山上的东西 ——

export function drawLeaf(ctx: Ctx, x: number, y: number, size: number, turn: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.scale(size / 100, size / 100)
  ctx.translate(-50, -50)
  ctx.fill(leafPath!)
  ctx.restore()
}

// 松树：五层枝叶从下往上叠，每层上半盖着雪、下沿露出绿色
function paintPine(ctx: Ctx, tones: Pick<Tones, 'pine' | 'cap'>) {
  ctx.fillStyle = '#4b342c'
  ctx.fillRect(-4, -20, 8, 26)
  const skirt = (half: number, top: number, low: number, teeth: number, bite: number) => {
    ctx.beginPath()
    ctx.moveTo(0, top)
    for (let i = 0; i <= teeth * 2; i++) ctx.lineTo(half - (i * half) / teeth, low + (i % 2 ? bite : 0))
    ctx.fill()
  }
  for (let i = 4; i >= 0; i--) {
    const top = -132 + i * 22
    const half = 13 + i * 6.2
    ctx.fillStyle = tones.pine
    skirt(half, top, top + 36, 4, -6)
    ctx.fillStyle = tones.cap
    skirt(half * 0.7, top - 3, top + 19, 3, 5)
    ctx.fillStyle = 'rgba(34, 48, 94, 0.2)' // 背光的半边
    ctx.beginPath()
    ctx.moveTo(0, top - 3)
    ctx.lineTo(half * 0.7, top + 19)
    ctx.lineTo(half * 0.22, top + 23)
    ctx.fill()
  }
}

const pines = new Map<string, HTMLCanvasElement>()
/** 树根在原点。颜色随天色变，只留最近用到的几张贴图。 */
export function drawPine(ctx: Ctx, tones: Pick<Tones, 'pine' | 'cap'>) {
  const key = tones.pine + tones.cap
  let sprite = pines.get(key)
  if (!sprite) {
    if (pines.size > 5) pines.clear()
    sprite = document.createElement('canvas')
    sprite.width = 90 * 3
    sprite.height = 146 * 3
    const brush = sprite.getContext('2d')!
    brush.scale(3, 3)
    brush.translate(45, 138)
    paintPine(brush, tones)
    pines.set(key, sprite)
  }
  ctx.drawImage(sprite, -45, -138, 90, 146)
}

/** 雪檐底下的岩壁。画在雪坡前面一步，下半截自然被雪坡盖住。 */
export function drawRock(ctx: Ctx, tones: Tones, from: number, lip: number, eave: (x: number) => number, ground: (x: number) => number) {
  const top = eave(lip)
  const foot = ground(lip) + 60
  const edge = Array.from({ length: 9 }, (_, i) => [lip - 12 - i * 5 - hash(i + Math.round(lip)) * 11, top + 14 + ((foot - top) * i) / 8])
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(from + 40, eave(from + 40) + 8)
  for (let x = from + 40; x < lip - 12; x += 30) ctx.lineTo(x, eave(x) + 8)
  for (const [x, y] of edge) ctx.lineTo(x, y)
  ctx.lineTo(from + 40, foot)
  ctx.closePath()
  ctx.fillStyle = tones.rock
  ctx.fill()
  ctx.clip()
  for (let i = 0; i < 16; i++) {
    // 竖着的裂面，一明一暗
    const x = lip - 16 - i * 21
    const y = top + 10 + hash(i + 3) * 70
    ctx.globalAlpha = 0.16 + hash(i + 40) * 0.34
    ctx.fillStyle = i % 2 ? tones.crack : '#0d1020'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 9 + hash(i) * 12, y + 26)
    ctx.lineTo(x + 5 + hash(i + 9) * 9, y + 110 + hash(i + 5) * 90)
    ctx.lineTo(x - 7, y + 80)
    ctx.fill()
  }
  ctx.restore()
}

/** 雪檐：圆鼓鼓的一层厚雪，底下垂着几团。 */
export function drawEave(ctx: Ctx, tones: Tones, from: number, lip: number, eave: (x: number) => number) {
  const y = eave(lip)
  const under = (x: number) => {
    const out = (x - from) / (lip - from)
    const drip = 32 + 12 * Math.sin(x / 19) + 8 * Math.sin(x / 41 + lip)
    const nose = Math.max(0, 1 - (lip - x) / 60) // 靠近崖边收成一个圆头
    return eave(x) + Math.min(1, out * 2.2) * (drip + (46 - drip) * nose)
  }
  ctx.beginPath()
  ctx.moveTo(from, eave(from))
  for (let x = from; x < lip - 6; x += 14) ctx.lineTo(x, eave(x))
  ctx.quadraticCurveTo(lip + 14, y - 3, lip + 17, y + 18)
  ctx.quadraticCurveTo(lip + 18, y + 48, lip - 10, y + 46)
  for (let x = lip - 14; x > from; x -= 7) ctx.lineTo(x, under(x))
  ctx.closePath()
  ctx.fillStyle = tones.snow
  ctx.fill()
  // 下半圈压一层冷色，雪才厚
  ctx.save()
  ctx.clip()
  const shade = ctx.createLinearGradient(0, y + 8, 0, y + 58)
  shade.addColorStop(0, 'rgba(120, 134, 186, 0)')
  shade.addColorStop(1, 'rgba(120, 134, 186, 0.75)')
  ctx.fillStyle = shade
  ctx.fillRect(from, y - 40, lip - from + 30, 140)
  ctx.restore()
}

/** 一朵能踩的云：两团又薄又长的，后一团低一点。top(x) 是踩得住的那条线。 */
export function drawCloud(ctx: Ctx, tones: Tones, x: number, end: number, top: (x: number) => number) {
  const w = end - x
  const puff = (a: number, b: number, thick: number) => {
    const y = top((a + b) / 2)
    ctx.moveTo(a - 14, y + 11)
    ctx.quadraticCurveTo(a + 6, y - 3, a + (b - a) * 0.22, y - 2)
    ctx.lineTo(b - (b - a) * 0.3, y - 1)
    ctx.quadraticCurveTo(b, y + 1, b + 14, y + 10)
    ctx.quadraticCurveTo(b - 8, y + 19, b - (b - a) * 0.25, y + thick * 0.8)
    ctx.quadraticCurveTo((a + b) / 2, y + thick * 1.25, a + (b - a) * 0.24, y + thick * 0.82)
    ctx.quadraticCurveTo(a + 4, y + 22, a - 14, y + 11)
  }
  const y = top(x)
  const shade = ctx.createLinearGradient(0, y + 4, 0, y + 46)
  shade.addColorStop(0, '#ffffff')
  shade.addColorStop(1, tones.cap)
  ctx.fillStyle = shade
  ctx.beginPath()
  puff(x, x + w * 0.62, 28)
  ctx.fill()
  ctx.beginPath()
  puff(x + w * 0.36, end, 32)
  ctx.fill()
}

const eagleTail = path('M-30-6-62-13-58-6-67-3-57 2-62 8-30 5Z')
const eagleBody = path('M-36-5Q-12-16 18-12 34-10 34 0 30 10 8 12-18 12-36 5Z')
const eagleHead = path('M17-14Q30-23 43-16 50-11 48-3 36 5 22 3 14-4 17-14Z')
const eagleBeak = path('M46-13Q58-12 58-1 53-5 46-4Z')

/** 老鹰，头朝右，身体中心在原点。flap 是翅膀的相位。 */
export function drawEagle(ctx: Ctx, flap: number, holding: boolean) {
  const beat = Math.sin(flap)
  const wing = (dx: number, color: string, trim: string) => {
    const tip = -74 * beat - 14
    const bend = -34 * beat - 20
    for (const [spread, fill] of [
      [1, trim],
      [0.8, color]
    ] as const) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.moveTo(dx + 14, -6)
      ctx.quadraticCurveTo(dx + 12, bend, dx - 12, tip)
      // 翼尖几根分开的羽毛
      for (let i = 1; i <= 4; i++) {
        ctx.lineTo(dx - 12 - i * 9 * spread, tip + i * 15 * spread * (tip < 0 ? 1 : -0.35))
        ctx.lineTo(dx - 9 - i * 7 * spread, tip + (i * 15 + 6) * spread * (tip < 0 ? 1 : -0.3))
      }
      ctx.quadraticCurveTo(dx - 28, bend * 0.4, dx - 24, 3)
      ctx.fill()
    }
  }
  wing(8, '#3a2620', '#2a1a17')
  ctx.fillStyle = '#fbf7ee'
  ctx.fill(eagleTail!)
  ctx.fillStyle = '#54382c'
  ctx.fill(eagleBody!)
  ctx.strokeStyle = AMBER
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const x of [-4, 10]) {
    ctx.moveTo(x, 9)
    ctx.lineTo(x + (holding ? 0 : -9), holding ? 22 : 16)
  }
  ctx.stroke()
  ctx.fillStyle = '#fbf7ee'
  ctx.fill(eagleHead!)
  ctx.fillStyle = AMBER
  ctx.fill(eagleBeak!)
  ctx.fillStyle = '#1c1512'
  ctx.beginPath()
  ctx.arc(39, -10, 2.6, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = '#1c1512'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(33, -16)
  ctx.lineTo(44, -13)
  ctx.stroke()
  wing(0, '#6d4a39', '#3a2620')
}

const post = (ctx: Ctx, x: number, high: number, wide = 6) => {
  ctx.fillStyle = '#3b2a26'
  ctx.fillRect(x - wide / 2, -high, wide, high + 14)
}
const cap = (ctx: Ctx, tones: Tones, x: number, y: number, w: number, h = 8) => {
  ctx.fillStyle = tones.cap
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, h / 2)
  ctx.fill()
}

/** 起点的绿牌子，写着这片雪山的名字。 */
export function drawBoard(ctx: Ctx, tones: Tones, name: string) {
  ctx.font = font(26)
  const w = ctx.measureText(name).width + 92
  post(ctx, -w / 2 + 26, 74, 8)
  post(ctx, w / 2 - 26, 74, 8)
  ctx.save()
  ctx.rotate(0.03)
  ctx.fillStyle = '#efe9da'
  ctx.beginPath()
  ctx.roundRect(-w / 2, -118, w, 52, 6)
  ctx.fill()
  ctx.fillStyle = '#17604a'
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 3, -115, w - 6, 46, 4)
  ctx.fill()
  ctx.fillStyle = '#f6f2e6'
  drawLeaf(ctx, -w / 2 + 31, -92, 30, 0)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, -w / 2 + 58, -91)
  cap(ctx, tones, -w / 2 - 4, -124, w + 8, 11)
  ctx.restore()
}

/** 每 500 米一座的里程牌。 */
export function drawGantry(ctx: Ctx, tones: Tones, text: string) {
  ctx.strokeStyle = '#3b2a26'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-42, -8)
  ctx.lineTo(42, -112)
  ctx.moveTo(42, -8)
  ctx.lineTo(-42, -112)
  ctx.stroke()
  post(ctx, -46, 122, 8)
  post(ctx, 46, 122, 8)
  ctx.fillStyle = '#211c22'
  ctx.beginPath()
  ctx.roundRect(-76, -172, 152, 56, 5)
  ctx.fill()
  ctx.fillStyle = '#f6f2e6'
  ctx.font = font(30)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, -142)
  cap(ctx, tones, -80, -179, 160, 12)
}

/** 前面有断崖的三角牌、前面有老鹰的菱形牌。 */
export function drawSign(ctx: Ctx, tones: Tones, kind: 'cliff' | 'eagle') {
  post(ctx, 0, 84)
  ctx.save()
  ctx.translate(0, -104)
  ctx.rotate(kind === 'cliff' ? -0.05 : 0.07)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 9
  ctx.beginPath()
  if (kind === 'cliff') {
    ctx.moveTo(0, -36)
    ctx.lineTo(39, 30)
    ctx.lineTo(-39, 30)
  } else {
    ctx.moveTo(0, -36)
    ctx.lineTo(36, 0)
    ctx.lineTo(0, 36)
    ctx.lineTo(-36, 0)
  }
  ctx.closePath()
  ctx.strokeStyle = kind === 'cliff' ? '#d8402f' : '#1f1a1c'
  ctx.stroke()
  ctx.fillStyle = kind === 'cliff' ? AMBER : '#f08a24'
  ctx.fill()
  ctx.fillStyle = '#1f1a1c'
  if (kind === 'cliff') {
    // 一道崖，一个正往下掉的雪球人
    ctx.beginPath()
    ctx.moveTo(-26, 24)
    ctx.lineTo(-17, 8)
    ctx.lineTo(-3, 8)
    ctx.lineTo(-7, 24)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(5, -2, 6.5, 0, TAU)
    ctx.arc(11, 8, 5, 0, TAU)
    ctx.fill()
  } else {
    ctx.scale(0.42, 0.42)
    ctx.fill(eagleBody!)
    ctx.fill(eagleTail!)
    ctx.fill(eagleHead!)
    ctx.fill(eagleBeak!)
    ctx.beginPath()
    ctx.moveTo(14, -4)
    ctx.quadraticCurveTo(6, -44, -26, -58)
    ctx.lineTo(-30, -34)
    ctx.lineTo(-20, 0)
    ctx.fill()
  }
  ctx.restore()
  cap(ctx, tones, -10, -148, 20, 8)
}
