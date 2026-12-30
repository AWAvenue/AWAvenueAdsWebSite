import { clamp, type Ctx, type Paper, rand, snowField } from './paper'

// 首页标题的笔画上也积雪：按标题实际渲染的位置和字体重画一遍，逐列找出最上面的笔画边缘，
// 平缓的地方积得住。快速扫过会抖落。

const MARGIN = 20

/** 笔画上能积雪的一小段，坐标以标题画布左上角为原点。 */
interface Cap {
  x: number
  tops: number[] // 每 4px 一个笔画上缘
  width: number
  size: number // 积满时多厚
  amount: number // 0–1
  tilt: number
}

function findCaps(heading: HTMLElement, origin: { left: number; top: number }) {
  const caps: Cap[] = []
  const scale = 2
  const mask = document.createElement('canvas')
  const ctx = mask.getContext('2d', { willReadFrequently: true })!
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const range = document.createRange()

  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const style = getComputedStyle(node.parentElement!)
    const unit = parseFloat(style.fontSize) / 150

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
      mask.width = width * scale
      mask.height = Math.ceil(chars[0].rect.height + pad * 2) * scale
      ctx.scale(scale, scale)
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const baseline = pad + ctx.measureText('秋').fontBoundingBoxAscent
      for (const { text, rect } of chars) ctx.fillText(text, rect.left - left, baseline)
      const { data } = ctx.getImageData(0, 0, mask.width, mask.height)

      let run: number[] = []
      const finish = (end: number) => {
        const length = run.length
        if (length >= 13 * unit) {
          const at = (x: number) => {
            const near = run.slice(Math.max(0, Math.round(x) - 5), Math.round(x) + 6)
            return near.reduce((sum, y) => sum + y, 0) / near.length + top - origin.top
          }
          const parts = Math.max(3, Math.round(length / 4))
          const tops = Array.from({ length: parts + 1 }, (_, i) => at((i / parts) * (length - 1)))
          caps.push({
            x: left - origin.left + end - length,
            tops,
            width: length,
            size: Math.min(15 * unit, (4 + length * 0.12) * (0.4 + 0.6 * unit)),
            amount: 0,
            tilt: rand(-0.35, 0.35)
          })
        }
        run = []
      }
      for (let x = 0; x < width; x++) {
        let y = 0
        while (y < mask.height && data[(y * mask.width + x * scale) * 4 + 3] < 128) y++
        if (y === mask.height) finish(x)
        else {
          if (run.length && Math.abs(y / scale - run[run.length - 1]) > 1.6) finish(x)
          run.push(y / scale)
        }
      }
      finish(width)
    }
  }
  return caps
}

export class TitleSnow {
  caps: Cap[] = []
  private box = { x: 0, y: 0, width: 0, height: 0 } // 画布在页面里的位置

  constructor(
    private heading: HTMLElement,
    readonly canvas: HTMLCanvasElement
  ) {}

  measure(origin: DOMRect, ratio: number) {
    const rect = this.heading.getBoundingClientRect()
    this.box = { x: rect.left - MARGIN, y: rect.top - MARGIN + scrollY, width: rect.width + MARGIN * 2, height: rect.height + MARGIN * 2 }
    const { x, y, width, height } = this.box
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    Object.assign(this.canvas.style, { left: `${x - origin.left}px`, top: `${y - scrollY - origin.top}px`, width: `${width}px`, height: `${height}px` })
    const before = this.caps
    this.caps = findCaps(this.heading, { left: x, top: y - scrollY })
    if (before.length === this.caps.length) this.caps.forEach((cap, i) => (cap.amount = before[i].amount))
  }

  /** 开场先有一层薄的。 */
  fill(level: number) {
    for (const cap of this.caps) cap.amount = Math.max(cap.amount, clamp(level * rand(0.6, 1.3), 0, 1))
  }

  /** 一片雪花从 before 落到 y，落在笔画上就接住。 */
  catch(x: number, before: number, y: number) {
    const tx = x - this.box.x
    const ty = y - this.box.y + scrollY
    if (tx < 0 || tx > this.box.width || ty < 0 || ty > this.box.height) return false
    const cap = this.caps.find(item => {
      const surface = item.tops[Math.round(((tx - item.x) / item.width) * (item.tops.length - 1))]
      return surface !== undefined && ty >= surface && ty - (y - before) < surface
    })
    if (!cap || Math.random() < 0.4) return false
    cap.amount = Math.min(1, cap.amount + 0.2)
    return true
  }

  /** 快速扫过时，附近笔画上的雪抖落下来，每一小撮交给 drop。 */
  shake(x: number, y: number, radius: number, drop: (x: number, y: number) => void) {
    const top = this.box.y - scrollY
    for (const cap of this.caps) {
      const cx = this.box.x + cap.x + cap.width / 2
      const cy = top + cap.tops[cap.tops.length >> 1]
      if (cap.amount < 0.15 || Math.abs(cx - x) > radius + cap.width / 2 || Math.abs(cy - y) > radius) continue
      for (let i = 0; i < Math.min(7, 1 + (cap.width * cap.amount) / 7); i++) drop(cx + rand(-0.5, 0.5) * cap.width, cy - 2)
      cap.amount = 0
    }
  }

  /** 巨型雪球塌下来，盖住圈里的标题。 */
  bury(x: number, y: number, radius: number) {
    for (const cap of this.caps) if (Math.hypot(this.box.x + cap.x - x, this.box.y - scrollY + cap.tops[0] - y) < radius) cap.amount = 1
  }

  get visible() {
    return this.box.y + this.box.height > scrollY && this.box.y < scrollY + innerHeight
  }

  draw(ctx: Ctx, paper: Paper, ratio: number) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, this.box.width, this.box.height)
    const all = new Path2D()
    for (const cap of this.caps) if (cap.amount > 0.05) all.addPath(shape(cap))
    // 标题本身接近白色，雪底下垫一层影子才分得出来
    ctx.translate(0.8, 2)
    ctx.fillStyle = paper.under
    ctx.fill(all)
    ctx.translate(-0.8, -2)
    ctx.fillStyle = paper.cap
    ctx.fill(all)
    ctx.fillStyle = ctx.createPattern(snowField(paper), 'repeat')!
    ctx.fill(all)
  }
}

/** 一小条面包：上面鼓、两头圆，比笔画略宽。 */
function shape({ x, tops, width, size, amount, tilt }: Cap) {
  const path = new Path2D()
  const last = tops.length - 1
  const thick = size * amount ** 0.7
  const over = Math.min(3, thick * 0.3)
  const at = (i: number) => x - over + ((width + over * 2) * i) / last
  const points: number[][] = [[at(0), tops[0] + 1.5]]
  for (let i = 0; i <= last; i++) {
    const p = i / last
    const round = Math.min(1, (Math.min(p, 1 - p) * width + 0.8) / Math.min(width / 2, 6 + thick))
    points.push([at(i), tops[i] - thick * Math.sqrt(1 - (1 - round) ** 2) * (1 + tilt * (p - 0.5)) + 0.5])
  }
  points.push([at(last), tops[last] + 1.5])
  for (let i = last - 1; i > 0; i--) points.push([at(i), tops[i] + 1.6 + thick * 0.1 * Math.sin(i * 1.3 + tilt * 9)])
  const end = points[points.length - 1]
  path.moveTo((end[0] + points[0][0]) / 2, (end[1] + points[0][1]) / 2)
  points.forEach(([px, py], i) => {
    const next = points[(i + 1) % points.length]
    path.quadraticCurveTo(px, py, (px + next[0]) / 2, (py + next[1]) / 2)
  })
  path.closePath()
  return path
}
