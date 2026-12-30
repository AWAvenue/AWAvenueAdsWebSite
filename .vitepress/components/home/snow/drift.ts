import { clamp, type Ctx, type Paper, rand, snowField } from './paper'

// 一堆积雪：一排高度，慢慢长到一条起伏的上限；推开、压塌以后按自然坡度滑下来。

export const CELL = 4 // 每格宽度（px）
const SLOPE = 0.92 // 松雪能堆多陡
const ROUND = 11 // 卡片上的雪两端圆角占几格

export class Drift {
  left = 0
  top = 0 // 雪底所在的窗口纵坐标
  open = true // 卡片还在窗口底部以下时关上，东西先落到地上
  heights = new Float32Array(0)
  limits = new Float32Array(0)
  private steep = new Float32Array(0) // 每两格之间允许的高差
  private seed = rand(0, 100)

  /** ledge：架在页面元素上的，两端是圆的；否则铺满窗口底部。 */
  constructor(readonly ledge: boolean) {}

  get right() {
    return this.left + (this.heights.length - 1) * CELL
  }

  /** limit(x) 是离左边 x 处最多积多厚。 */
  layout(left: number, width: number, limit: (x: number) => number) {
    this.left = left
    const cells = Math.max(2, Math.floor(width / CELL) + 1)
    const old = this.heights
    if (cells !== old.length) this.heights = Float32Array.from({ length: cells }, (_, i) => old[Math.round((i / (cells - 1)) * (old.length - 1))] ?? 0)
    const round = Math.min(ROUND, cells / 4)
    this.limits = Float32Array.from({ length: cells }, (_, i) => {
      const x = i * CELL
      const p = x * 0.01 + this.seed
      const hills = 0.72 + 0.17 * Math.sin(p * 0.83) + 0.08 * Math.sin(p * 2.1 + 1) + 0.03 * Math.sin(p * 5.3)
      const edge = Math.min(1, (Math.min(i, cells - 1 - i) + 0.25) / round)
      return limit(x) * hills * (this.ledge ? Math.sqrt(1 - (1 - edge) ** 2) : 1)
    })
    this.steep = this.limits.map((h, i) => Math.max(SLOPE * CELL, Math.abs((this.limits[i + 1] ?? h) - h) * 1.05))
  }

  /** 直接积到上限的 level 成，回到页面时用。 */
  fill(level: number) {
    this.limits.forEach((limit, i) => (this.heights[i] = Math.max(this.heights[i], limit * level)))
  }

  spans(x: number) {
    return x >= this.left - 2 && x <= this.right + 2
  }

  private cell(x: number) {
    return clamp(Math.round((x - this.left) / CELL), 0, this.heights.length - 1)
  }

  height(x: number) {
    return this.heights[this.cell(x)] || 0
  }

  /** 雪面的窗口纵坐标。 */
  surface(x: number) {
    return this.top - this.height(x)
  }

  slope(x: number, reach = 10) {
    return (this.height(x + reach) - this.height(x - reach)) / (reach * 2)
  }

  /** 半径 r 的球压在 x 处：lift 是球心离雪底多高，at 是碰到雪面的位置。 */
  rest(x: number, r: number) {
    const sink = Math.min(4, r * 0.12)
    const from = this.cell(x - r * 0.9)
    const to = this.cell(x + r * 0.9)
    const step = Math.max(1, Math.floor((to - from) / 40))
    let lift = r
    let at = x
    for (let i = from; i <= to; i += step) {
      const dx = this.left + i * CELL - x
      if (Math.abs(dx) > r) continue
      const need = this.heights[i] + Math.sqrt(r * r - dx * dx)
      if (need > lift + 0.01) {
        lift = need
        at = x + dx
      }
    }
    return { lift: lift - Math.min(sink, this.height(at)), at }
  }

  /** 在 x 处落下 area 平方像素的雪，摊成一个小鼓包。 */
  add(x: number, area: number, spread = 24) {
    const centre = (x - this.left) / CELL
    const reach = Math.max(1.5, spread / CELL)
    const peak = Math.min(area / (reach * CELL), this.heights.length * CELL * 0.4) // 小按钮上堆不了一座山
    for (let i = Math.max(0, Math.ceil(centre - reach)); i <= Math.min(this.heights.length - 1, centre + reach); i++) {
      this.heights[i] += peak * (1 - Math.abs(i - centre) / reach)
    }
  }

  /** 从 x 两侧 reach 范围刮走一部分雪，返回刮走的面积。 */
  scrape(x: number, reach: number, part: number) {
    let taken = 0
    for (let i = this.cell(x - reach); i <= this.cell(x + reach); i++) {
      const amount = this.heights[i] * part * Math.max(0, 1 - (Math.abs(this.left + i * CELL - x) / (reach + CELL)) ** 2)
      this.heights[i] -= amount
      taken += amount * CELL
    }
    return taken
  }

  /** 指针从 x0 划到 x1，把高过 level（窗口纵坐标）的雪铲走，返回铲走的面积。 */
  dig(x0: number, x1: number, level: number, reach: number) {
    const from = this.cell(Math.min(x0, x1) - reach)
    const to = this.cell(Math.max(x0, x1) + reach)
    let taken = 0
    for (let i = from; i <= to; i++) {
      const x = this.left + i * CELL
      const outside = Math.max(0, Math.min(x0, x1) - x, x - Math.max(x0, x1)) // 两头挖得浅一些
      const keep = Math.max(0, this.top - level - Math.sqrt(Math.max(0, reach * reach - outside * outside)))
      if (this.heights[i] <= keep) continue
      taken += (this.heights[i] - keep) * CELL
      this.heights[i] = keep
    }
    return taken
  }

  /** 往上长到上限的 level 成；松雪按坡度往两边滑。 */
  settle(dt: number, level: number, rate: number) {
    const h = this.heights
    for (let i = 0; i < h.length; i++) {
      const short = this.limits[i] * level - h[i]
      if (short > 0) h[i] += Math.min(short, rate * dt)
      else if (short < -26) h[i] += (short + 26) * Math.min(1, dt * 0.14) // 堆得太高的慢慢塌平，不会一直挡着页面
    }
    const flow = Math.min(0.5, dt * 14)
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < h.length - 1; i++) {
        const gap = h[i] - h[i + 1]
        const over = Math.abs(gap) - this.steep[i]
        if (over <= 0) continue
        const move = Math.sign(gap) * over * flow
        h[i] -= move
        h[i + 1] += move
      }
    }
    // 尖的地方慢慢圆下来
    const calm = Math.min(0.45, dt * 16)
    let before = h[0]
    for (let i = 1; i < h.length - 1; i++) {
      const bend = before + h[i + 1] - 2 * h[i]
      before = h[i]
      const loose = h[i] > this.limits[i] * level + 1
      if (loose ? Math.abs(bend) > 0.3 : Math.abs(bend) > 1.2 && i > ROUND && i < h.length - ROUND)
        h[i] += (bend - Math.sign(bend) * 0.3) * (loose ? calm : calm * 0.4)
    }
    if (!this.ledge) return
    // 堆到边上的雪从两头掉下去
    const last = h.length - 1
    for (const i of [0, last]) h[i] = Math.min(h[i], this.limits[i] + 3)
  }

  private soft(i: number) {
    const h = this.heights
    const last = h.length - 1
    return (h[Math.max(0, i - 1)] + h[clamp(i, 0, last)] * 2 + h[Math.min(last, i + 1)]) / 4
  }

  /** 以窗口坐标描出雪的轮廓。架在元素上的雪下沿会垂一点到卡片上，越厚垂得越多。 */
  private trace(ctx: Ctx) {
    const { left, top } = this
    const last = this.heights.length - 1
    const lip = (i: number) => {
      let sum = 0
      for (let k = -12; k <= 12; k += 4) sum += this.heights[clamp(i + k, 0, last)]
      return Math.min(9, (sum / 7) * 0.15) * (0.85 + 0.35 * Math.sin(i * 0.1 + this.seed))
    }
    const bulge = (i: number) => (this.ledge ? Math.min(4, this.heights[clamp(i, 5, Math.max(5, last - 5))] * 0.14) : 0)
    const start = left - bulge(0)
    const under = this.ledge ? lip(0) : 4
    const curl = this.ledge ? clamp((under + this.soft(0)) * 0.7, 0.5, 7) : 0 // 两端下角也是圆的
    ctx.beginPath()
    ctx.moveTo(start + curl, top + under)
    ctx.quadraticCurveTo(start, top + under, start, top + under - curl)
    let px = start
    let py = Math.min(top - this.soft(0), top + under - curl)
    ctx.lineTo(px, py)
    for (let i = 1; i <= last; i++) {
      const side = i < 6 ? -bulge(0) * (1 - i / 6) : i > last - 6 ? bulge(last) * (1 - (last - i) / 6) : 0
      const x = left + i * CELL + side
      const y = top - this.soft(i)
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2)
      px = x
      py = y
    }
    ctx.lineTo(px, Math.min(py, top + under - curl))
    if (!this.ledge) {
      ctx.lineTo(px, top + 4)
    } else {
      ctx.quadraticCurveTo(px, top + lip(last), px - curl, top + lip(last))
      for (let i = last - 4; i > 2; i -= 4) ctx.lineTo(left + i * CELL, top + lip(i))
    }
    ctx.closePath()
  }

  draw(ctx: Ctx, paper: Paper) {
    this.trace(ctx)
    ctx.fillStyle = paper.snow
    ctx.fill()
    ctx.save()
    ctx.translate(this.left, this.top) // 纹理跟着雪走
    ctx.fillStyle = ctx.createPattern(snowField(paper), 'repeat')!
    ctx.fill()
    ctx.restore()
  }
}
