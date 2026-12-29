import { cssVar, fit, Wire } from '../shared/wire'

// 三根电线：App 的请求沿线走到电线杆，拦的在杆前掉下去，放行的继续走到服务器。线可以用鼠标拨。

type Rider = { text: string; x: number; y: number; vy: number; turn: number; alpha: number; width: number; state: 'ride' | 'fall' | 'pass' }

export class RequestLine {
  private wire = new Wire(56)
  private riders: Rider[] = []
  private wait: number
  private next: number
  private pointerY: number | undefined
  private size = { ctx: null as CanvasRenderingContext2D | null, width: 0, height: 0 }

  constructor(
    private canvas: HTMLCanvasElement,
    index: number,
    private texts: () => string[],
    private blocked: () => boolean
  ) {
    this.wait = 0.2 + index * 0.9
    this.next = index * 3
  }

  /** 电线杆在画布里的横向位置。 */
  static gate(width: number) {
    return width < 520 ? 0.7 : 0.74
  }

  resize() {
    this.size = fit(this.canvas)
    for (const rider of this.riders) rider.width = 0
  }

  kick(on: boolean) {
    this.wire.hit(0.72, on ? 18 : -18)
  }

  /** 鼠标穿过电线时拨它一下。 */
  touch(event: PointerEvent) {
    const box = this.canvas.getBoundingClientRect()
    const y = event.clientY - box.top
    const base = box.height * 0.6
    if (this.pointerY !== undefined && this.pointerY !== y && (this.pointerY - base) * (y - base) <= 0) {
      this.wire.hit((event.clientX - box.left) / box.width, Math.max(-15, Math.min(15, (y - this.pointerY) * 2.4)))
    }
    this.pointerY = y
  }

  leave() {
    this.pointerY = undefined
  }

  private send(narrow: boolean) {
    this.wait = narrow ? 4.6 : 3.1 + Math.random() * 1.2
    const texts = this.texts()
    this.riders.push({ text: texts[this.next++ % texts.length], x: -10, y: 0, vy: 0, turn: 0, alpha: 1, width: 0, state: 'ride' })
  }

  draw(dt: number, font: string) {
    const { ctx, width, height } = this.size
    if (!ctx || !width) return
    const narrow = width < 520
    const pole = width * RequestLine.gate(width)
    const base = height * 0.6
    const ink = cssVar('--awa-ink')
    const sag = (part: number, depth: number) => 4 * part * (1 - part) * depth
    const lineY = (x: number) => base + this.wire.at(x / width) + (x < pole ? sag(x / pole, 9) : sag((x - pole) / (width - pole), 5))

    if (dt) this.wire.step(dt, 170, 1.7)
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let x = 0; x <= width; x += 6) ctx.lineTo(x, lineY(x))
    ctx.stroke()

    // 电线杆、横担、两个绝缘子
    ctx.fillStyle = ink
    ctx.fillRect(pole - 3, 0, 6, height)
    ctx.fillRect(pole - 17, base + 5, 34, 4)
    ctx.fillRect(pole - 16, base - 3, 6, 8)
    ctx.fillRect(pole + 10, base - 3, 6, 8)

    this.wait -= dt
    if (dt && this.wait < 0) this.send(narrow)

    ctx.font = `${narrow ? 13 : 15}px ${font}`
    ctx.textBaseline = 'alphabetic'
    this.riders = this.riders.filter(rider => {
      rider.width ||= ctx.measureText(rider.text).width
      if (rider.state === 'fall') {
        rider.vy += 190 * dt
        rider.y += rider.vy * dt
        rider.turn -= dt * 0.5
        rider.alpha -= dt * 1.25
        if (rider.alpha <= 0) return false
      } else {
        rider.x += (narrow ? 52 : 78) * dt
        if (rider.state === 'ride' && rider.x >= pole - 14) {
          if (this.blocked()) {
            rider.state = 'fall'
            rider.vy = -24
            this.wire.hit(RequestLine.gate(width) - 0.02, 5)
          } else rider.state = 'pass'
        }
        if (rider.x - rider.width > width) return false
      }
      const y = lineY(Math.max(0, Math.min(width, rider.x - rider.width / 2)))
      ctx.save()
      ctx.globalAlpha = Math.max(0, rider.alpha) * Math.min(1, Math.max(0, (rider.x + 10) / 60))
      ctx.translate(rider.x, y - 9 + rider.y)
      ctx.rotate(rider.turn)
      ctx.fillStyle = rider.state === 'fall' ? cssVar('--awa-cut') : rider.state === 'pass' ? cssVar('--awa-soft') : ink
      ctx.fillText(rider.text, -rider.width, 0)
      ctx.fillRect(-3, 6, 5, 5)
      ctx.restore()
      return true
    })
  }
}
