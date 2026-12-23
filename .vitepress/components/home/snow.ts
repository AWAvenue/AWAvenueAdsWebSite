import type { SeasonHost } from './seasons'
import { drawArms, drawLook, isChristmas, LEAF, pickLook, SANTA_HAT } from './snowman'

// 冬天的雪：雪花积在现况条顶上和窗口底部，积雪可以抓起来滚成雪球、扔出去，叠起来就是雪人；一直滚能滚到整屏大。
// 首页标题的笔画上也会积一点，鼠标快速扫过会抖落；圣诞前后 logo 戴帽子。
// 几层画布：雪花在内容后面；现况条的积雪随页面滚动；窗口底部的积雪和雪球固定在最前面。

const CELL = 4 // 积雪每格宽度（px）
const EDGE = 11 // 积雪两端圆角占几格
const GRAVITY = 1800
const MAX_BALLS = 6
const GIANT = 90 // 半径超过这个就是巨型雪球：抬不动，会把小雪球卷进去，点一下就塌

const themes = {
  dark: {
    snow: [233, 235, 242],
    shade: [218, 221, 232],
    edge: 'transparent',
    print: 'rgba(120, 138, 184, 0.3)',
    bubble: '#8ab4f0',
    bubbleText: '#0c0d16',
    capShadow: 'rgba(20, 26, 56, 0.75)',
    flakes: ['#e4e8f2', '#e4e8f2']
  },
  light: {
    snow: [250, 251, 255],
    shade: [222, 229, 243],
    edge: 'rgba(96, 118, 164, 0.38)',
    print: 'rgba(120, 146, 200, 0.3)',
    bubble: '#1e4a7f',
    bubbleText: '#ffffff',
    capShadow: 'rgba(52, 72, 124, 0.7)',
    flakes: ['#ffffff', '#8ba1c9']
  }
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

interface Flake {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  fall: number
  phase: number
  alpha: number
}

interface Chip {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  angle: number
  pile?: Pile // 正停在哪堆雪上
  on?: Ball // 叠在哪个雪球上
  look: number // 当雪人头时的打扮
  age: number // 当上雪人头多久了
  el: HTMLElement
}

/** 一堆积雪：一排高度，慢慢长到一条起伏的上限。 */
class Pile {
  left = 0
  top = 0 // 雪底所在的窗口纵坐标
  heights = new Float32Array(0)
  limits = new Float32Array(0)
  private seed = rand(0, 100)

  constructor(private rounded: boolean) {}

  get right() {
    return this.left + (this.heights.length - 1) * CELL
  }

  layout(left: number, width: number, max: number) {
    this.left = left
    const cells = Math.floor(width / CELL) + 1
    if (cells === this.heights.length) return
    const old = this.heights
    this.heights = Float32Array.from({ length: cells }, (_, i) => old[i] ?? 0)
    this.limits = Float32Array.from({ length: cells }, (_, i) => {
      const x = i * CELL * 0.01 + this.seed
      const hills = 0.72 + 0.17 * Math.sin(x * 0.83) + 0.08 * Math.sin(x * 2.1 + 1) + 0.03 * Math.sin(x * 5.3)
      const edge = Math.min(1, (Math.min(i, cells - 1 - i) + 0.5) / EDGE)
      return max * hills * (this.rounded ? Math.sqrt(1 - (1 - edge) ** 2) : 1)
    })
  }

  covers(x: number) {
    return x >= this.left && x <= this.right
  }

  height(x: number) {
    return this.heights[clamp(Math.round((x - this.left) / CELL), 0, this.heights.length - 1)] || 0
  }

  /** 在 x 处落下 area 平方像素的雪，摊成一个小鼓包。 */
  add(x: number, area: number, spread = 36) {
    const center = (x - this.left) / CELL
    const reach = spread / CELL
    const peak = area / spread
    for (let i = Math.max(0, Math.ceil(center - reach)); i <= Math.min(this.heights.length - 1, center + reach); i++) {
      const room = 1 - this.heights[i] / (this.limits[i] || 1)
      if (room <= 0) continue
      const grown = this.heights[i] + peak * (1 - Math.abs(i - center) / reach) * Math.min(1, room * 1.6)
      this.heights[i] = Math.min(grown, this.limits[i] * 1.2)
    }
  }

  /** 从 x 两侧 reach 范围刮走一部分雪，返回刮走的面积。 */
  scrape(x: number, reach: number, part: number) {
    let taken = 0
    const from = Math.max(0, Math.round((x - reach - this.left) / CELL))
    const to = Math.min(this.heights.length - 1, Math.round((x + reach - this.left) / CELL))
    for (let i = from; i <= to; i++) {
      const amount = this.heights[i] * part * (1 - (Math.abs(this.left + i * CELL - x) / (reach + CELL)) ** 2)
      this.heights[i] -= amount
      taken += amount * CELL
    }
    return taken
  }

  /** 雪面慢慢塌平；卡片上的雪两端收成圆角。 */
  relax(dt: number) {
    const h = this.heights
    const rate = Math.min(0.45, dt * 5)
    let previous = h[0]
    for (let i = 1; i < h.length - 1; i++) {
      const current = h[i]
      const curve = previous + h[i + 1] - 2 * current
      previous = current
      h[i] = Math.min(current + curve * rate, Math.max(current, this.limits[i]))
    }
    if (!this.rounded) return
    const last = h.length - 1
    for (let i = 0; i < EDGE; i++) {
      const round = Math.sqrt(1 - (1 - (i + 0.15) / EDGE) ** 2)
      h[i] += (h[EDGE] * round - h[i]) * rate
      h[last - i] += (h[last - EDGE] * round - h[last - i]) * rate
    }
  }

  trace(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const last = this.heights.length - 1
    const bulge = (i: number) => (this.rounded ? 3 * Math.min(1, this.heights[clamp(i, 6, last - 6)] / 14) : 0)
    ctx.beginPath()
    ctx.moveTo(x - bulge(0), y + bulge(0))
    for (let i = 0; i <= last; i++) {
      const side = i < 8 ? -bulge(0) * (1 - i / 8) : i > last - 8 ? bulge(last) * (1 - (last - i) / 8) : 0
      ctx.lineTo(x + i * CELL + side, y - this.heights[i])
    }
    if (!this.rounded) {
      ctx.lineTo(x + last * CELL, y + 4)
      ctx.lineTo(x, y + 4)
    } else {
      // 雪檐：下沿略微垂到卡片上，带点起伏
      ctx.lineTo(x + last * CELL + bulge(last), y + bulge(last))
      for (let i = last; i >= 0; i -= 3) ctx.lineTo(x + i * CELL, y + bulge(i) * (0.8 + 0.7 * Math.sin(i * 0.11 + this.seed)))
    }
    ctx.closePath()
  }
}

/** 标题笔画上能积雪的一小段：每像素一个表面高度。 */
interface Cap {
  x: number
  tops: number[]
  size: number // 积满时的厚度
  amount: number // 0–1
}

/** 按标题实际渲染的位置和字体重画一遍，逐列找出最上面的笔画边缘，平缓的地方才积得住。 */
function findCaps(heading: HTMLElement, origin: DOMRect) {
  const caps: Cap[] = []
  const scale = 2
  const mask = document.createElement('canvas')
  const ctx = mask.getContext('2d', { willReadFrequently: true })!
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const range = document.createRange()

  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const style = getComputedStyle(node.parentElement!)
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const unit = parseFloat(style.fontSize) / 56

    // 标题可能折行，按行分组
    const lines = new Map<number, { text: string; rect: DOMRect }[]>()
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const rect = range.getBoundingClientRect()
      const text = node.data[i]
      if (!rect.width || !text.trim()) continue
      const key = Math.round(rect.top)
      lines.set(key, [...(lines.get(key) ?? []), { text, rect }])
    }

    for (const chars of lines.values()) {
      const pad = 12 // 手写体会超出字框
      const left = chars[0].rect.left - pad
      const top = chars[0].rect.top - pad
      const width = Math.ceil(chars[chars.length - 1].rect.right - left + pad)
      const height = Math.ceil(chars[0].rect.height + pad * 2)
      mask.width = width * scale
      mask.height = height * scale
      ctx.scale(scale, scale)
      ctx.font = font
      const baseline = pad + ctx.measureText('秋').fontBoundingBoxAscent
      for (const { text, rect } of chars) ctx.fillText(text, rect.left - left, baseline)
      const { data } = ctx.getImageData(0, 0, mask.width, mask.height)

      let run: number[] = []
      const finish = (end: number) => {
        if (run.length >= 6 * unit) {
          const tops = run.map((_, i) => {
            const near = run.slice(Math.max(0, i - 2), i + 3)
            return near.reduce((sum, y) => sum + y, 0) / near.length + top - origin.top
          })
          caps.push({ x: left - origin.left + end - run.length, tops, size: Math.min(8, 3 + run.length * 0.16) * unit, amount: 0 })
        }
        run = []
      }
      for (let x = 0; x < width; x++) {
        let y = 0
        while (y < mask.height && data[(y * mask.width + x * scale) * 4 + 3] < 128) y++
        if (y === mask.height) finish(x)
        else {
          if (run.length && Math.abs(y / scale - run[run.length - 1]) > 1.3) finish(x)
          run.push(y / scale)
        }
      }
      finish(width)
    }
  }
  return caps
}

const HAT = `<svg viewBox="0 0 124 100" aria-hidden="true" style="position:absolute;width:44%;right:-13%;top:-20%;inset-inline-start:auto;overflow:visible;stroke:none;pointer-events:none;transform-origin:45% 85%;rotate:24deg;filter:drop-shadow(0 4px 5px rgba(7,8,15,.35))">${SANTA_HAT.map(([color, path]) => `<path fill="${color}" d="${path}"/>`).join('')}</svg>`

/** 雪面质感：斜向的明暗起伏，一侧边缘清楚、另一侧用颗粒散开；四边无缝。 */
function snowTexture({ snow, shade }: (typeof themes)['dark']) {
  const tile = document.createElement('canvas')
  tile.width = 720
  tile.height = 240
  const ctx = tile.getContext('2d')!
  const image = ctx.createImageData(tile.width, tile.height)
  for (let y = 0; y < tile.height; y++) {
    for (let x = 0; x < tile.width; x++) {
      const turn = (x / tile.width) * Math.PI * 2
      const wave = (3 * x) / tile.width - y / tile.height + 0.16 * Math.sin(turn) + 0.09 * Math.sin(turn * 2 + 1) + 0.02 * Math.sin((y / tile.height) * Math.PI * 8)
      const position = wave - Math.floor(wave)
      const amount = clamp((1 - position) * 1.35 - 0.3 + rand(-0.28, 0.28), 0, 1) * Math.min(1, position * 28)
      const at = (y * tile.width + x) * 4
      for (let c = 0; c < 3; c++) image.data[at + c] = snow[c] + (shade[c] - snow[c]) * amount
      image.data[at + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return tile
}

export function start({ stage, layout, shelf, hint, play }: SeasonHost) {
  const root = document.documentElement
  const make = (css: string, tag = 'canvas') => {
    const el = document.createElement(tag)
    el.style.cssText = css
    stage.append(el)
    return el
  }
  const fade = 'pointer-events:none;opacity:0;transition:opacity .8s;'
  const grab = 'cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;'
  const skyCanvas = make(`${fade}position:fixed;inset:0;width:100%;height:100%`) as HTMLCanvasElement
  const shelfCanvas = make(`${fade}position:absolute;z-index:12`) as HTMLCanvasElement
  const frontCanvas = make(`${fade}position:fixed;z-index:13;inset:0;width:100%;height:100%`) as HTMLCanvasElement
  const titleCanvas = make(`${fade}position:absolute;z-index:12`) as HTMLCanvasElement
  const canvases = [skyCanvas, shelfCanvas, frontCanvas, titleCanvas]
  const sky = skyCanvas.getContext('2d')!
  const ledge = shelfCanvas.getContext('2d')!
  const front = frontCanvas.getContext('2d')!
  const title = titleCanvas.getContext('2d')!
  const shelfGrip = make(`${grab}position:absolute;z-index:14;height:0`, 'div')
  const groundGrip = make(`${grab}position:fixed;z-index:14;left:0;right:0;bottom:0;height:0`, 'div')

  const heading = layout.querySelector<HTMLElement>('.VPHero .heading')
  const logo = layout.querySelector<HTMLElement>('.awa-logo')
  let hat: Element | undefined
  if (logo && isChristmas()) {
    logo.insertAdjacentHTML('beforeend', HAT)
    hat = logo.lastElementChild!
    hat.animate([{ translate: '0 -60%', opacity: 0 }, { translate: '0 6%', opacity: 1, offset: 0.7 }, { translate: '0 0' }], { duration: 700, easing: 'ease-in' })
  }

  let caps: Cap[] = []
  let titleBox = { x: 0, y: 0, width: 0, height: 0 } // 标题画布在页面里的位置
  const shelfPile = new Pile(true)
  const groundPile = new Pile(false)
  const leaf = new Path2D(LEAF)
  const balls: Ball[] = []
  let chips: Chip[] = []
  let flakes: Flake[] = []
  let width = 0
  let height = 0
  let ratio = 1
  let shelfTop = 0 // 现况条顶边在页面里的位置
  let shelfRoom = 0 // 积雪画布在顶边以上的高度
  let scroll = scrollY
  let maxRadius = 36
  // dx、dy 是抓住的位置到球心的偏移；still 表示按下后还没挪动过；stack 是按下前的叠放关系
  let held: { ball: Ball; x: number; y: number; dx: number; dy: number; vx: number; vy: number; t: number; still: boolean; stack: [Ball, Ball][] } | undefined

  const tiles = new Map<object, HTMLCanvasElement>()
  let theme = themes.light
  let texture: CanvasPattern
  let flakeColor: CanvasGradient

  function paint() {
    theme = root.classList.contains('dark') ? themes.dark : themes.light
    if (!tiles.has(theme)) tiles.set(theme, snowTexture(theme))
    texture = front.createPattern(tiles.get(theme)!, 'repeat')!
    flakeColor = sky.createLinearGradient(0, height * 0.2, 0, height * 0.75)
    theme.flakes.forEach((color, i) => flakeColor.addColorStop(i, color))
    redraw = 0
  }

  const spawn = (y: number): Flake => {
    const depth = Math.random()
    return {
      x: rand(0, width),
      y,
      vx: 0,
      vy: 0,
      size: 0.8 + depth * 0.9,
      fall: 34 + depth * 34,
      phase: rand(0, 6.28),
      alpha: 0.4 + depth * 0.55
    }
  }

  function resize() {
    const strip = shelf.getBoundingClientRect()
    const small = root.clientWidth < 640
    const resized = width !== root.clientWidth || height !== innerHeight
    width = root.clientWidth
    height = innerHeight
    ratio = Math.min(devicePixelRatio || 1, 2)
    maxRadius = height * 0.52 // 直径比窗口略高
    for (const ball of balls) ball.r = Math.min(ball.r, maxRadius)
    shelfTop = strip.top + scrollY
    shelfRoom = small ? 46 : 62
    shelfPile.layout(strip.left, strip.width, small ? 36 : 50)
    groundPile.layout(0, width + CELL, small ? 30 : 48)

    const fit = (canvas: HTMLCanvasElement, w: number, h: number) => {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      canvas.getContext('2d')!.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    if (resized) {
      fit(skyCanvas, width, height)
      fit(frontCanvas, width, height)
      const count = Math.round(clamp((width * height) / 11500, 36, 190))
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? spawn(rand(-height * 0.3, height)))
    }
    fit(shelfCanvas, strip.width + 16, shelfRoom + 12)
    const origin = layout.getBoundingClientRect()
    Object.assign(shelfCanvas.style, {
      left: `${strip.left - origin.left - 8}px`,
      top: `${strip.top - origin.top - shelfRoom}px`,
      width: `${strip.width + 16}px`,
      height: `${shelfRoom + 12}px`
    })
    Object.assign(shelfGrip.style, { left: `${strip.left - origin.left}px`, width: `${strip.width}px` })
    shelfGrip.style.top = `${strip.top - origin.top}px`
    measureTitle(fit)
    paint()
  }

  function measureTitle(fit: (canvas: HTMLCanvasElement, w: number, h: number) => void) {
    if (!heading) return
    const margin = 16
    const box = heading.getBoundingClientRect()
    const origin = layout.getBoundingClientRect()
    const area = new DOMRect(box.left - margin, box.top - margin, box.width + margin * 2, box.height + margin * 2)
    titleBox = { x: area.x, y: area.y + scrollY, width: area.width, height: area.height }
    fit(titleCanvas, area.width, area.height)
    Object.assign(titleCanvas.style, {
      left: `${area.x - origin.left}px`,
      top: `${area.y - origin.top}px`,
      width: `${area.width}px`,
      height: `${area.height}px`
    })
    const before = caps
    caps = findCaps(heading, area)
    if (before.length === caps.length) caps.forEach((cap, i) => (cap.amount = before[i].amount))
  }

  /** 快速扫过标题时，附近笔画上的雪抖落下来。 */
  function shake(x: number, y: number, vx: number, radius: number) {
    const top = titleBox.y - scroll
    for (const cap of caps) {
      const cx = titleBox.x + cap.x + cap.tops.length / 2
      const cy = top + cap.tops[cap.tops.length >> 1]
      if (cap.amount < 0.15 || Math.abs(cx - x) > radius + cap.tops.length / 2 || Math.abs(cy - y) > radius) continue
      const count = Math.min(6, 1 + (cap.tops.length * cap.amount) / 7)
      for (let i = 0; i < count; i++) {
        chips.push({ x: cx + rand(-0.5, 0.5) * cap.tops.length, y: cy - 2, vx: vx * 0.12 + rand(-40, 40), vy: rand(-90, 10), r: rand(1, 2.4) })
      }
      cap.amount = 0
    }
  }

  // —— 雪球 ——

  function removeBall(ball: Ball) {
    ball.el.remove()
    balls.splice(balls.indexOf(ball), 1)
    for (const other of balls) if (other.on === ball) other.on = undefined
  }

  function shatter(ball: Ball) {
    const giant = ball.r > GIANT
    const count = Math.min(180, Math.round(8 + ball.r * 0.8))
    for (let i = 0; i < count; i++) {
      const angle = giant ? rand(0, 6.28) : rand(-Math.PI, 0)
      const speed = rand(60, 330)
      const from = ball.r * (giant ? Math.sqrt(Math.random()) * 0.95 : 0.6)
      chips.push({
        x: ball.x + Math.cos(angle) * from,
        y: ball.y + Math.sin(angle) * from,
        vx: Math.cos(angle) * speed + ball.vx * 0.3,
        vy: Math.sin(angle) * speed,
        r: rand(1.2, 2 + Math.min(12, ball.r * 0.12))
      })
    }
    const pile = shelfPile.covers(ball.x) && ball.y < shelfPile.top ? shelfPile : groundPile
    pile.add(ball.x, ball.r * ball.r * 1.6, ball.r * 2.5)
    if (giant) {
      // 塌下来的雪盖到罩住的标题和现况条上
      if (ball.y - ball.r < shelfPile.top) shelfPile.add(ball.x, ball.r * ball.r, ball.r * 1.5)
      for (const cap of caps) {
        const reach = Math.hypot(titleBox.x + cap.x - ball.x, titleBox.y - scroll + cap.tops[0] - ball.y)
        if (reach < ball.r) cap.amount = 1
      }
    }
    removeBall(ball)
  }

  function newBall(x: number, y: number): Ball {
    if (balls.length >= MAX_BALLS) {
      const loose = balls.filter(ball => !balls.some(other => other.on === ball))
      shatter(loose.reduce((small, ball) => (ball.r < small.r ? ball : small)))
    }
    const ball: Ball = { x, y, vx: 0, vy: 0, r: 8, angle: 0, look: 0, age: 0, el: make(`${grab}position:fixed;z-index:15;left:0;top:0;border-radius:50%`, 'div') }
    balls.push(ball)
    return ball
  }

  /** 球心能到多靠边。大雪球可以探出窗口，不然越大越没地方滚。 */
  const margin = (ball: Ball) => Math.min(ball.r, width * 0.2)

  /** 贴着雪面滚过 distance，沿途的雪粘到球上。 */
  function roll(ball: Ball, pile: Pile, distance: number) {
    ball.angle += distance / ball.r
    if (ball.r >= maxRadius) return
    const deep = clamp(pile.height(ball.x) / 8, 0.4, 1) // 雪薄的地方长得慢一些
    const taken = pile.scrape(ball.x, Math.min(ball.r * 0.8, 36), Math.min(0.5, Math.abs(distance) / 60) * Math.min(1, 40 / ball.r))
    // 小的时候按粘到的雪算；另外每滚一段就厚一层，来回滚半分钟左右能到整屏
    const layer = (Math.abs(distance) / (width * 0.6)) * (maxRadius / 17) * deep
    ball.r = Math.min(maxRadius, Math.sqrt(ball.r ** 2 + (taken * 0.45) / Math.PI) + layer)
    if (ball.r > GIANT) swallow(ball)
  }

  /** 巨型雪球把碰到的小雪球卷进去。 */
  function swallow(ball: Ball) {
    for (const other of [...balls]) {
      if (other === ball || other === held?.ball || other.on === ball || other.r > ball.r / 2) continue
      if (Math.hypot(other.x - ball.x, other.y - ball.y) > ball.r + other.r * 0.5) continue
      ball.r = Math.min(maxRadius, Math.sqrt(ball.r ** 2 + other.r ** 2))
      removeBall(other)
    }
  }

  function moveHeld(dt: number) {
    if (!held) return
    const { ball } = held
    const giant = ball.r > GIANT
    const x = clamp(held.x + held.dx, margin(ball), width - margin(ball))
    const want = held.y + held.dy
    const ledge = shelfPile.top + 16
    const onShelf = shelfPile.covers(x) && want < ledge && Math.min(ball.y, want) + ball.r <= ledge
    const pile = onShelf ? shelfPile : groundPile
    const floor = pile.top - pile.height(x) - ball.r + 3
    const rolling = giant || want > floor - Math.max(6, ball.r * 0.25)
    const y = rolling ? floor : want
    // 越大越沉，跟手越慢
    const pull = Math.min(1, dt * clamp(900 / ball.r, 5, 22))
    const dx = (x - ball.x) * pull
    ball.x += dx
    ball.y += (y - ball.y) * Math.min(1, dt * 22)
    if (rolling) roll(ball, pile, dx)
    else ball.angle += (dx / ball.r) * 0.25
  }

  function moveBall(ball: Ball, dt: number) {
    if (ball.on) {
      const base = ball.on
      ball.age += dt
      ball.x += (base.x - ball.x) * Math.min(1, dt * 12)
      ball.y = base.y - (base.r + ball.r) * 0.84
      ball.angle *= 1 - Math.min(1, dt * 6)
      return
    }

    const before = ball.y + ball.r
    ball.vy += GRAVITY * dt
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
    const side = margin(ball)
    if (ball.x < side || ball.x > width - side) {
      ball.x = clamp(ball.x, side, width - side)
      ball.vx *= -0.4
    }

    const pile = shelfPile.covers(ball.x) && before < shelfPile.top + 12 ? shelfPile : groundPile
    const floor = pile.top - pile.height(ball.x) + 3
    ball.pile = undefined
    if (ball.y + ball.r >= floor) {
      if (ball.vy > 1150) return shatter(ball)
      ball.pile = pile
      ball.y = floor - ball.r
      ball.vy = ball.vy > 260 ? ball.vy * -0.22 : 0
      const slope = (pile.height(ball.x + 10) - pile.height(ball.x - 10)) / 20
      if (Math.abs(slope) > 0.12 || Math.abs(ball.vx) > 30) ball.vx -= slope * 700 * dt
      ball.vx *= Math.exp(-1.5 * dt)
      if (balls.some(other => other.on === ball)) ball.vx = 0
      if (Math.abs(ball.vx) < 6) ball.vx = 0
      else roll(ball, pile, ball.vx * dt)
    } else ball.angle += (ball.vx / ball.r) * dt * 0.4

    for (const other of balls) {
      if (other === ball || other === held?.ball || other.on === ball) continue
      const dx = ball.x - other.x
      const dy = ball.y - other.y
      const gap = ball.r + other.r
      if (dx * dx + dy * dy >= gap * gap) continue
      if (ball.r > GIANT && other.r < ball.r / 2) continue // 滚过去时由 swallow 处理
      const taken = balls.some(top => top.on === other)
      if (!taken && dy < -gap * 0.55 && Math.abs(dx) < other.r * 0.7 && ball.vy < 1000) {
        // 稳稳落在另一个雪球上：粘住
        ball.on = other
        ball.look = pickLook(balls.filter(item => item !== ball && item.on).map(item => item.look))
        ball.age = 0
        ball.vx = ball.vy = other.vx = 0
        return
      }
      const side = Math.sign(dx) || 1
      const push = Math.min(4, gap - Math.abs(dx))
      ball.x += side * push
      const speed = ball.vx
      ball.vx = other.vx * 0.6 + side * 12
      if (!other.on && !taken) other.vx = speed * 0.6
    }
  }

  // —— 每帧 ——

  function step(dt: number, time: number) {
    const drag = Math.exp(-2.4 * dt)
    const breeze = Math.sin(time * 0.23) * 10 + Math.sin(time * 0.071) * 7
    for (const flake of flakes) {
      flake.vx *= drag
      flake.vy *= drag
      flake.x += (flake.vx + breeze + Math.sin(time * 0.9 + flake.phase) * 8) * dt
      const before = flake.y
      flake.y += (flake.vy + flake.fall) * dt
      // 标题笔画接住一部分雪花，其余从字后面飘过去
      const tx = flake.x - titleBox.x
      const ty = flake.y - titleBox.y + scroll
      if (tx > 0 && tx < titleBox.width && ty > 0 && ty < titleBox.height) {
        const moved = flake.y - before
        const cap = caps.find(({ x, tops }) => {
          const surface = tops[Math.floor(tx - x)]
          return surface !== undefined && ty >= surface && ty - moved < surface
        })
        if (cap && Math.random() < 0.6) {
          cap.amount = Math.min(1, cap.amount + 0.34)
          Object.assign(flake, spawn(-8))
          continue
        }
      }
      const ledgeTop = shelfPile.top - shelfPile.height(flake.x)
      const caught = shelfPile.covers(flake.x) && before <= ledgeTop + 6 && flake.y >= ledgeTop
      const pile = caught ? shelfPile : groundPile
      if (caught || flake.y >= groundPile.top - groundPile.height(flake.x)) {
        pile.add(flake.x, (caught ? 52 : 90) + flake.size * 26)
        if (caught) groundPile.add(rand(0, width), 40) // 现况条挡住了一部分，底部中段补一点
        Object.assign(flake, spawn(-8))
      } else if (flake.x < -10) flake.x = width + 8
      else if (flake.x > width + 10) flake.x = -8
    }

    moveHeld(dt)
    for (const ball of [...balls]) if (ball !== held?.ball) moveBall(ball, dt)

    chips = chips.filter(chip => {
      const above = chip.y < shelfPile.top
      chip.vy += 900 * dt
      chip.x += chip.vx * dt
      chip.y += chip.vy * dt
      const pile = above && shelfPile.covers(chip.x) ? shelfPile : groundPile
      if (chip.y < pile.top - pile.height(chip.x)) return true
      pile.add(chip.x, chip.r * chip.r * 3, 12)
      return false
    })
    shelfPile.relax(dt)
    groundPile.relax(dt)
  }

  function drawSnow(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = texture
    ctx.fill()
    ctx.strokeStyle = theme.edge
    ctx.lineWidth = 1
    ctx.stroke()
  }

  function drawCap({ x, tops, size, amount }: Cap) {
    if (amount < 0.05) return
    const last = tops.length - 1
    const thick = size * amount
    title.beginPath()
    title.moveTo(x - 1, tops[0] + 1.5)
    for (let i = 0; i <= last; i++) {
      const edge = Math.min(1, (Math.min(i, last - i) + 0.4) / Math.min(7, last / 2))
      title.lineTo(x + i, tops[i] - thick * Math.sqrt(1 - (1 - edge) ** 2) * (0.88 + 0.12 * Math.sin((x + i) * 0.33)))
    }
    title.lineTo(x + last + 1, tops[last] + 1.5)
    for (let i = last; i >= 0; i -= 2) title.lineTo(x + i, tops[i] + 1.4 + Math.sin((x + i) * 0.45) * 0.8)
    title.closePath()
    // 标题本身接近白色，雪底下压一道淡影才分得出来
    title.shadowColor = theme.capShadow
    title.shadowBlur = 2.5 * ratio
    title.shadowOffsetY = 1.5 * ratio
    title.fillStyle = `rgb(${theme.snow})`
    title.fill()
    title.shadowColor = 'transparent'
  }

  function drawBall(ball: Ball) {
    front.save()
    front.translate(ball.x, ball.y)
    front.save()
    front.rotate(ball.angle)
    front.beginPath()
    // 不是正圆，滚起来才看得出在转
    const sides = 24 + Math.round(ball.r / 4)
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2
      const r = ball.r * (1 + 0.022 * Math.sin(a * 3) + 0.018 * Math.sin(a * 5 + 1))
      front.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    front.closePath()
    drawSnow(front)
    // 背光面：沿同一条轮廓填，光源不跟着球转
    const lightX = ball.r * (-0.3 * Math.cos(ball.angle) - 0.35 * Math.sin(ball.angle))
    const lightY = ball.r * (0.3 * Math.sin(ball.angle) - 0.35 * Math.cos(ball.angle))
    const shadow = front.createRadialGradient(lightX, lightY, ball.r * 0.5, 0, 0, ball.r * 1.04)
    shadow.addColorStop(0, 'rgba(70, 86, 130, 0)')
    shadow.addColorStop(1, 'rgba(70, 86, 130, 0.22)')
    front.fillStyle = shadow
    front.fill()
    if (ball.r >= maxRadius) {
      // 滚到整屏大：雪面上压出一片枫叶
      const s = ball.r / 62
      front.scale(s, s)
      front.translate(-52, -48)
      front.fillStyle = theme.print
      front.fill(leaf)
    }
    front.restore()
    front.restore()
  }

  const isHead = (ball: Ball) => ball.on && !balls.some(other => other.on === ball)

  /** 叠在最上面的是雪人的头：打扮、手臂，刚堆好时冒一句话。 */
  function drawSnowman(head: Ball) {
    const body = head.on!
    front.save()
    front.translate(body.x, body.y)
    drawArms(front, body.r)
    front.restore()
    front.save()
    front.translate(head.x, head.y)
    drawLook(front, head.look, head.r)
    const show = Math.min(1, (head.age - 0.5) * 4, (9 - head.age) * 2)
    if (show > 0) {
      front.globalAlpha = show
      front.font = '600 14px system-ui, sans-serif'
      const half = front.measureText(hint).width / 2 + 12
      front.translate(clamp(0, half + 8 - head.x, width - half - 8 - head.x), -head.r * 2.3 - 26 + Math.sin(head.age * 4) * 3)
      front.fillStyle = theme.bubble
      front.beginPath()
      front.roundRect(-half, -16, half * 2, 30, 15)
      front.moveTo(-6, 13)
      front.lineTo(0, 21)
      front.lineTo(6, 13)
      front.fill()
      front.fillStyle = theme.bubbleText
      front.textAlign = 'center'
      front.textBaseline = 'middle'
      front.fillText(hint, 0, 0)
    }
    front.restore()
  }

  let redraw = 0
  function draw(now: number) {
    sky.clearRect(0, 0, width, height)
    sky.fillStyle = flakeColor
    for (const flake of flakes) {
      sky.globalAlpha = flake.alpha
      sky.beginPath()
      sky.ellipse(flake.x, flake.y, flake.size * 1.35, flake.size, flake.phase, 0, 6.2832)
      sky.fill()
    }

    // 积雪长得很慢，没人玩雪球时每秒画十次就够
    if (!balls.length && !chips.length && now < redraw) return
    redraw = now + 100
    ledge.clearRect(0, 0, shelfCanvas.width, shelfCanvas.height)
    shelfPile.trace(ledge, 8, shelfRoom)
    drawSnow(ledge)

    title.clearRect(0, 0, titleBox.width, titleBox.height)
    for (const cap of caps) drawCap(cap)

    front.clearRect(0, 0, width, height)
    for (const ball of balls) drawBall(ball)
    for (const ball of balls) if (isHead(ball)) drawSnowman(ball)
    groundPile.trace(front, 0, height)
    drawSnow(front)
    front.fillStyle = `rgb(${theme.snow})`
    for (const chip of chips) {
      front.beginPath()
      front.arc(chip.x, chip.y, chip.r, 0, 6.2832)
      front.fill()
    }
  }

  let gripAt = 0
  function placeGrips(now: number) {
    for (const ball of balls) {
      const size = Math.max(ball.r * 2, 28)
      ball.el.style.width = ball.el.style.height = `${size}px`
      ball.el.style.transform = `translate(${ball.x - size / 2}px, ${ball.y - size / 2}px)`
    }
    if (now < gripAt) return
    gripAt = now + 500
    const depth = (pile: Pile) => {
      const mean = pile.heights.reduce((sum, h) => sum + h, 0) / (pile.heights.length || 1)
      return mean < 5 ? 0 : Math.round(mean)
    }
    const shelfDepth = depth(shelfPile)
    shelfGrip.style.height = `${shelfDepth}px`
    shelfGrip.style.marginTop = `${-shelfDepth}px`
    groundGrip.style.height = `${depth(groundPile)}px`
  }

  let frame = 0
  let last = 0
  function tick(now: number) {
    const dt = clamp((now - last) / 1000, 0, 0.034)
    last = now
    const moved = scrollY - scroll
    scroll += moved
    shelfPile.top = shelfTop - scroll
    groundPile.top = height
    if (moved) for (const ball of balls) if (ball.pile === shelfPile && ball !== held?.ball) ball.y -= moved
    step(dt, now / 1000)
    draw(now)
    placeGrips(now)
    frame = requestAnimationFrame(tick)
  }

  let paused = false // 小游戏开着时停下
  let stopped = false
  function wake() {
    cancelAnimationFrame(frame)
    if (document.hidden || paused || stopped) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // —— 操作 ——

  /** 一阵风吹开附近的雪花。 */
  function gust(x: number, y: number, vx: number, vy: number, radius: number) {
    for (const flake of flakes) {
      const force = 1 - Math.hypot(flake.x - x, flake.y - y) / radius
      if (force <= 0) continue
      flake.vx += vx * force * force
      flake.vy += vy * force * force
    }
  }

  let pointer = { x: 0, y: 0, t: 0 }
  function onMove(event: PointerEvent) {
    const { clientX: x, clientY: y, timeStamp: t } = event
    const elapsed = (t - pointer.t) / 1000
    if (elapsed <= 0) return
    const vx = clamp((x - pointer.x) / elapsed, -1600, 1600)
    const vy = clamp((y - pointer.y) / elapsed, -1600, 1600)
    if (elapsed < 0.12) {
      gust(x, y, vx * 0.2, vy * 0.2, 110)
      if (Math.hypot(vx, vy) > 350) shake(x, y, vx, 14)
    }
    pointer = { x, y, t }
    if (held && Math.hypot(x - held.x, y - held.y) > 3) held.still = false
    if (held) Object.assign(held, { x, y, t, vx: held.vx * 0.5 + vx * 0.5, vy: held.vy * 0.5 + vy * 0.5 })
  }

  function onDown(event: PointerEvent) {
    const target = event.target as HTMLElement
    if (held || event.button || target.parentElement !== stage) return
    event.preventDefault()
    const { clientX: x, clientY: y } = event
    let ball = balls.find(item => item.el === target)
    if (!ball) {
      ball = newBall(x, y)
      ;(target === shelfGrip ? shelfPile : groundPile).scrape(x, 14, 0.5)
    }
    const stack = balls.flatMap((item): [Ball, Ball][] => (item.on && (item === ball || item.on === ball) ? [[item, item.on]] : []))
    for (const [item] of stack) item.on = undefined
    ball.pile = undefined
    held = { ball, x, y, dx: ball.x - x, dy: ball.y - y, vx: 0, vy: 0, t: event.timeStamp, still: true, stack }
    target.setPointerCapture(event.pointerId)
    root.style.cursor = target.style.cursor = 'grabbing'
  }

  function onUp(event: PointerEvent) {
    if (!held) return
    const { ball, vx, vy, t, still: tapped, stack } = held
    const still = event.timeStamp - t > 90 // 停住再松手就是放下，不是扔
    ball.vx = still ? 0 : clamp(vx, -1300, 1300) * 0.8
    ball.vy = still ? 0 : clamp(vy, -1300, 1300) * 0.8
    held = undefined
    if (tapped && event.type === 'pointerup') {
      const [link] = stack
      if (link) {
        // 点一下雪人：叠放关系还原，出发去滑雪
        for (const [item, base] of stack) item.on = base
        paused = true
        cancelAnimationFrame(frame)
        const top = balls.find(item => isHead(item) && (item === link[0] || item.on === link[0])) ?? link[0]
        play(top.look, () => {
          paused = false
          wake()
        })
      } else if (ball.r > GIANT) shatter(ball)
    }
    root.style.cursor = ''
    ;(event.target as HTMLElement).style.cursor = 'grab'
  }

  // 连点 logo 吹走枫叶时，雪花、标题上的雪和帽子都跟着动
  function onBlow() {
    gust(width / 2, height / 2, 700, -160, width)
    shake(width / 2, height / 2, 1400, Math.max(width, height))
    hat?.animate(
      [
        { transform: 'none' },
        { transform: 'translate(70%, -75%) rotate(70deg)', offset: 0.35, easing: 'ease-in-out' },
        { transform: 'translate(0, -45%) rotate(-14deg)', offset: 0.75, easing: 'ease-in' },
        { transform: 'none' }
      ],
      { duration: 1400, easing: 'ease-out' }
    )
  }

  const resizer = new ResizeObserver(resize)
  const themeWatcher = new MutationObserver(paint)
  const listeners: [EventTarget, string, (event: any) => void][] = [
    [document, 'visibilitychange', wake],
    [window, 'resize', resize],
    [window, 'pointermove', onMove],
    [window, 'pointerdown', onDown],
    [window, 'pointerup', onUp],
    [window, 'pointercancel', onUp],
    [window, 'awa-blow', onBlow]
  ]

  root.classList.add('awa-snowing')
  resize()
  resizer.observe(layout)
  resizer.observe(shelf)
  if (heading) resizer.observe(heading)
  document.fonts.ready.then(() => frame && resize()) // 标题字体到位后按新字形重新量
  themeWatcher.observe(root, { attributeFilter: ['class'] })
  for (const [target, type, run] of listeners) target.addEventListener(type, run)
  wake()
  requestAnimationFrame(() => canvases.forEach(canvas => (canvas.style.opacity = '1')))

  return () => {
    cancelAnimationFrame(frame)
    frame = 0
    stopped = true
    resizer.disconnect()
    themeWatcher.disconnect()
    for (const [target, type, run] of listeners) target.removeEventListener(type, run)
    root.classList.remove('awa-snowing')
    root.style.cursor = ''
    hat?.remove()
    for (const el of [shelfGrip, groundGrip, ...balls.map(ball => ball.el)]) el.remove()
    for (const canvas of canvases) {
      canvas.style.opacity = '0'
      setTimeout(() => canvas.remove(), 800)
    }
  }
}
