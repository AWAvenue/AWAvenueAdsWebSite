// 一根会振动的线，以及几个画布小工具。订阅区的三根电线和页首那根进度线共用。

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** 按显示尺寸和像素密度重设画布，返回画笔与 CSS 尺寸。 */
export function fit(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect()
  const ratio = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  return { ctx, width, height }
}

/** 两端固定的弦，离散成 n 个点解波动方程。 */
export class Wire {
  private y: Float32Array
  private v: Float32Array

  constructor(private n = 48) {
    this.y = new Float32Array(n)
    this.v = new Float32Array(n)
  }

  /** 在 k（0–1）处拨一下，拨开 d 像素。 */
  hit(k: number, d: number) {
    const last = this.n - 1
    const at = Math.max(2, Math.min(last - 2, k * last))
    for (let i = 0; i <= last; i++) this.y[i] += d * Math.pow(i < at ? i / at : (last - i) / (last - at), 1.6)
  }

  /** 走 dt 秒，返回还剩多大的振幅；归零就是停稳了。 */
  step(dt: number, speed = 190, damping = 2) {
    const { n, y, v } = this
    const count = Math.max(1, Math.ceil(dt * speed * 1.3)) // 步长要够小，否则会抖散
    const h = dt / count
    let peak = 0
    for (let k = 0; k < count; k++) {
      for (let i = 1; i < n - 1; i++) v[i] += (speed * speed * (y[i - 1] - 2 * y[i] + y[i + 1]) - v[i] * damping) * h
      for (let i = 1; i < n - 1; i++) {
        y[i] += v[i] * h
        peak = Math.max(peak, Math.abs(y[i]))
      }
    }
    if (dt && peak < 0.04) {
      y.fill(0)
      v.fill(0)
      return 0
    }
    return peak
  }

  at(k: number) {
    const f = Math.max(0, Math.min(1, k)) * (this.n - 1)
    const i = Math.min(this.n - 2, Math.floor(f))
    return this.y[i] + (this.y[i + 1] - this.y[i]) * (f - i)
  }
}
