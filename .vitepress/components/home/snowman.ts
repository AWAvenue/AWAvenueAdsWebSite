// 雪人的几种打扮。首页叠出来的雪人和滑雪小游戏共用。

export const LEAF =
  'M45 61.5 23.3 56.6 36.4 54.7 24.8 43.4C27.5 42.6 29.3 41 29.5 38 29.8 33.5 27.6 30 25.8 26.7 30 30 35.5 34.6 39.6 33.2 41.3 32.6 41.8 31.4 42.3 30.2L48 39 54 24.2C56.5 27.2 61 27.6 65 23.6L69.3 18.7C68 23.2 66.6 28.6 68.3 31.8 69.4 33.6 71 34 73 34.2L62.7 47.3 73 47.5C71.2 50 71.3 52 74 53.8L84.5 60.3C79 61.5 73.4 63 71.8 66.6L70.8 69.3 55 65.3 59.3 76Z'

/** 圣诞帽，画在 124×100 的框里：[颜色, 路径]。 */
export const SANTA_HAT = [
  ['#c9435f', 'M20 76C22 44 38 12 66 9c24-2 41 14 45 38-8-8-16-10-23-7 8 12 11 24 11 36Z'],
  ['#a02f4b', 'M88 40c-7-9-17-13-29-12 13 4 23 14 28 26 3 8 4 15 4 22h8c0-12-3-24-11-36Z'],
  ['#e8ebf4', 'M14 72c-6 5-5 17 3 20 27 5 59 5 86 0 8-3 8-15 2-20-29 5-62 5-91 0Z'],
  ['#cfd5e6', 'M12 85c1 4 3 6 5 7 27 5 59 5 86 0 3-1 5-4 6-7-30 6-67 6-97 0Z'],
  ['#e8ebf4', 'M101 53a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z'],
  ['#cfd5e6', 'M102 57a11 11 0 0 0 21-3c-5 6-14 7-21 3Z']
]

/** 圣诞装扮只戴到 1 月 6 日。 */
export const isChristmas = (now = new Date()) => now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6)

const INK = '#262736'
const TAU = Math.PI * 2
type Ctx = CanvasRenderingContext2D

function shape(ctx: Ctx, color: string, path: string) {
  ctx.fillStyle = color
  ctx.fill(new Path2D(path))
}

function line(ctx: Ctx, color: string, width: number, path: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(path))
}

function dots(ctx: Ctx, color: string, r: number, points: number[][]) {
  ctx.fillStyle = color
  for (const [x, y] of points) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }
}

function placed(ctx: Ctx, x: number, y: number, turn: number, scale: number, draw: () => void) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.scale(scale, scale)
  draw()
  ctx.restore()
}

const eyes = (ctx: Ctx) => dots(ctx, INK, 2, [[-6, -3], [6, -3]]) // prettier-ignore
const smile = (ctx: Ctx) => dots(ctx, INK, 0.95, [[-6, 8], [-2.5, 10.4], [1.5, 11], [5.5, 9.6]]) // prettier-ignore
const nose = (ctx: Ctx) => shape(ctx, '#e8925a', 'M-1 0 13 4-1 5Z')
const scarf = (ctx: Ctx, main: string, dark: string) => {
  shape(ctx, dark, 'M-13 17-21 33-13 35-6 20Z')
  shape(ctx, main, 'M-17 13C-8 20 8 20 17 13L18 19C8 26-8 26-18 19Z')
}

/** 每种打扮以头的中心为原点、头半径 20 来画，脸朝右。 */
const looks: ((ctx: Ctx) => void)[] = [
  // 头顶一片枫叶
  ctx => {
    eyes(ctx)
    nose(ctx)
    placed(ctx, 2, -25, 0.25, 0.3, () => {
      ctx.translate(-52, -48)
      shape(ctx, '#d9728c', LEAF)
    })
  },
  // 毛线帽和围巾
  ctx => {
    scarf(ctx, '#4a7fc8', '#2f66b0')
    eyes(ctx)
    nose(ctx)
    smile(ctx)
    shape(ctx, '#4a7fc8', 'M-17-11C-17-31 17-31 17-11Z')
    line(ctx, '#8ab4f0', 1.6, 'M-9-13C-9-21-6-25-4-26M0-13V-26M9-13C9-21 6-25 4-26')
    shape(ctx, '#e8ebf4', 'M-19-14C-8-18 8-18 19-14L18-7C8-11-8-11-18-7Z')
    dots(ctx, '#e8ebf4', 4.6, [[0, -29]])
  },
  // 礼帽、单片眼镜和领结
  ctx => {
    eyes(ctx)
    nose(ctx)
    line(ctx, '#d8b45c', 1.4, 'M10.8-3A4.8 4.8 0 1 1 1.2-3 4.8 4.8 0 1 1 10.8-3M10 0C13 6 13 10 11 14')
    line(ctx, INK, 1.6, 'M-5 9C-2 11 2 11 5 9')
    shape(ctx, '#a03a58', 'M0 19-10 13V25ZM0 19 10 13V25Z')
    placed(ctx, 0, -15, -0.12, 1, () => {
      shape(ctx, INK, 'M-12 0-13-22H13L12 0ZM-20-2H20V3H-20Z')
      shape(ctx, '#a892b8', 'M-12.3-7H12.3L12-2H-12Z')
    })
  },
  // 耳罩和红脸蛋
  ctx => {
    dots(ctx, 'rgba(240, 150, 170, 0.65)', 3.4, [[-10, 4], [13, 6]]) // prettier-ignore
    line(ctx, INK, 1.8, 'M-9-2C-8-5-5-5-4-2M4-2C5-5 8-5 9-2')
    nose(ctx)
    smile(ctx)
    line(ctx, '#a892b8', 3, 'M-19-2C-20-29 20-29 19-2')
    dots(ctx, '#f0b4c0', 6.4, [[-19, 0], [19, 0]]) // prettier-ignore
    dots(ctx, '#d9728c', 3, [[-19, 0], [19, 0]]) // prettier-ignore
  },
  // 墨镜
  ctx => {
    scarf(ctx, '#d9728c', '#a03a58')
    nose(ctx)
    line(ctx, INK, 1.6, 'M-4 10C0 12 5 11 8 8')
    shape(ctx, INK, 'M-17-8H17V-5H15C15 3 3 3 2-4H-1C-2 3-14 3-14-5H-17Z')
    shape(ctx, '#8ab4f0', 'M-11-5H-8L-10-1ZM5-5H8L6-1Z')
    line(ctx, '#7a5a48', 1.8, 'M-3-19C-6-25-9-27-12-28M0-20C0-27 1-29 3-32M3-19C6-24 9-25 12-25')
  },
  // 广告拦截员：制服帽和盾牌
  ctx => {
    line(ctx, INK, 1.8, 'M-10-8-3-6M10-8 3-6')
    eyes(ctx)
    nose(ctx)
    line(ctx, INK, 1.6, 'M-5 10H6')
    shape(ctx, '#1e4a7f', 'M-17-12C-24-26-10-31 0-31S24-26 17-12Z')
    shape(ctx, INK, 'M-17-15H17L24-8C12-12-8-12-17-10Z')
    placed(ctx, 0, -21, 0, 0.13, () => {
      ctx.translate(-52, -48)
      shape(ctx, '#f0b4c0', LEAF)
    })
    shape(ctx, '#4a7fc8', 'M9 21 18 18 27 21C27 32 23 37 18 40 13 37 9 32 9 21Z')
    line(ctx, '#fff', 2.2, 'M13.5 28 17 32 23 25')
  },
  // 圣诞帽（只在圣诞前后）
  ctx => {
    eyes(ctx)
    nose(ctx)
    smile(ctx)
    dots(ctx, 'rgba(240, 150, 170, 0.6)', 3, [[-11, 4], [14, 7]]) // prettier-ignore
    placed(ctx, -20, -44, -0.08, 0.36, () => SANTA_HAT.forEach(([color, path]) => shape(ctx, color, path)))
  }
]

/** 随机挑一种，尽量不和已经在场的重复。 */
export function pickLook(used: number[] = []) {
  const all = looks.map((_, i) => i).filter(i => i < looks.length - 1 || isChristmas())
  const fresh = all.filter(i => !used.includes(i))
  const pool = fresh.length ? fresh : all
  return pool[Math.floor(Math.random() * pool.length)]
}

export function drawLook(ctx: Ctx, look: number, radius: number) {
  ctx.save()
  ctx.scale(radius / 20, radius / 20)
  looks[look % looks.length](ctx)
  ctx.restore()
}

/** 树枝手臂，画在身体那个球的中心。 */
export function drawArms(ctx: Ctx, radius: number) {
  ctx.save()
  ctx.scale(radius / 26, radius / 26)
  line(ctx, '#7a5a48', 2.2, 'M-23-6-40-18M-34-14-41-11M-34-14-34-22M23-6 40-18M34-14 41-11M34-14 34-22')
  dots(ctx, INK, 1.9, [[1, -4], [2, 5]]) // prettier-ignore
  ctx.restore()
}
