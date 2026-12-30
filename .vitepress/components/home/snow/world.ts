import type { Drift } from './drift'
import { CAR, clamp, type Dome, domeOf, JOINT, rand, spine } from './paper'

// 雪球、雪人、冰屋、雪车的规则：只算位置和碰撞，不碰画面。坐标都是窗口坐标，y 向下。
//
// 叠一颗就是雪人，三颗有围巾；雪球垒成金字塔变冰屋，从墙上抠走一颗就开了门；三颗排成一排，
// 指针从头扫到尾就是一辆雪车，附近的雪人会上车，拿雪球砸车尾就开走。

const GRAVITY = 1800
const BREAK = 1150 // 撞得比这快就碎
export const GIANT = 90 // 半径超过这个就是巨型雪球：抬不动，会把小雪球卷进去，点一下就塌
const MAX_BALLS = 26
const TAU = Math.PI * 2

export interface Ball {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
  a: number // 滚了多少
  shape: number // 用哪种手剪轮廓
  asleep: boolean
  calm: number // 停稳了多久
  touch: boolean
  pile?: Drift // 停在哪堆雪上
  row: number // 垒在第几层
  base?: Ball // 叠在谁上面
  top?: Ball
  // 以下记在最底下那颗上
  lean: number
  tip: number // 歪倒的角速度
  down: boolean // 倒下了
  rise: number // 从雪里钻出来的进度，1 是全出来了
  // 以下记在最上面那颗上
  grow: number
  look: { x: number; y: number }
  blink: number
  scarf: number
}

interface Chip {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

export interface Igloo {
  dome: Dome
  x: number
  y: number
  pile: Drift
  parts: Ball[] // 原来那堆雪球，留着当碰撞体
  t: number
  door?: number
  opened: number
  lit: boolean
  glow: number
}

interface Rider {
  radii: number[]
  scarf: number
}

interface Guest extends Rider {
  x: number
  y: number
  t: number
  wait: number
  time: number
  car: Car
}

export interface Car {
  x: number
  y: number
  dir: number // 1 朝右，-1 朝左
  size: number
  angle: number
  turn: number
  v: number
  vy: number
  spin: number
  t: number
  lamp: number
  state: 'wait' | 'go'
  air: boolean
  pile: Drift
  called: boolean // 喊过雪人上车了
  riders: Rider[]
}

export interface Sketch {
  row: Ball[]
  dir: number
  from: number
  length: number
  p: number
  idle: number
  auto: boolean
}

export interface Skis {
  root: Ball
  x: number
  y: number
  pile: Drift
  height: number
  scarf: number
  t: number
  leaving: boolean
  hover: boolean // 指针停在上面
  wave: number // 雪人举手的程度
}

export class World {
  width = 0
  maxRadius = 400
  ledges: Drift[] = []
  balls: Ball[] = []
  chips: Chip[] = []
  igloos: Igloo[] = []
  cars: Car[] = []
  guests: Guest[] = []
  sketch?: Sketch
  skis?: Skis
  held?: { ball: Ball; x: number; y: number; dx: number; dy: number; moved: boolean }
  pointer?: { x: number; y: number }
  private arrivals: (Rider & { x: number; wait: number })[] = []
  private fresh?: { ball: Ball; dir: number; idle: number } // 鼠标刚推出来的雪球，跟着鼠标滚
  private load = { amount: 0, dir: 0 }
  private settled = false
  private count = 0

  constructor(
    readonly ground: Drift,
    private burst: (x: number, y: number, r: number) => void = () => {} // 巨型雪球塌下来时通知标题
  ) {}

  // —— 叠放 ——

  root(ball: Ball) {
    while (ball.base) ball = ball.base
    return ball
  }

  /** 从 ball 往上的一串。 */
  chain(ball: Ball) {
    const list = [ball]
    while (ball.top) list.push((ball = ball.top))
    return list
  }

  /** 每个雪人最底下那颗。 */
  get men() {
    return this.balls.filter(ball => !ball.base && ball.top)
  }

  private place(root: Ball) {
    const chain = this.chain(root)
    spine({ x: root.x, y: root.y, radii: chain.map(ball => ball.r), lean: root.lean }).forEach((point, i) => i && Object.assign(chain[i], point))
  }

  private free(ball: Ball) {
    if (ball.base) ball.base.top = undefined
    ball.base = undefined
    ball.asleep = false
    ball.calm = 0
    ball.lean = ball.tip = 0
    ball.down = false
  }

  spawn(x: number, y: number, r: number): Ball {
    if (this.balls.length >= MAX_BALLS) {
      const loose = this.balls.filter(ball => !ball.base && !ball.top && ball !== this.held?.ball)
      if (loose.length) this.shatter(loose.reduce((old, ball) => (ball.id < old.id ? ball : old)))
    }
    const id = ++this.count
    const ball: Ball = {
      id,
      x,
      y,
      vx: 0,
      vy: 0,
      r,
      a: rand(0, TAU),
      shape: id % 5,
      asleep: false,
      calm: 0,
      touch: false,
      row: 0,
      lean: 0,
      tip: 0,
      down: false,
      rise: 1,
      grow: 0,
      look: { x: 0, y: 0 },
      blink: rand(-5, -1),
      scarf: 0
    }
    this.balls.push(ball)
    return ball
  }

  private drop(ball: Ball) {
    if (ball.top) this.free(ball.top)
    if (ball.base) ball.base.top = undefined
    this.balls = this.balls.filter(item => item !== ball)
    if (this.fresh?.ball === ball) this.fresh = undefined
  }

  /** 下面的东西没了，靠在上面的醒过来往下掉。 */
  private rouse(x: number, y: number, r: number) {
    for (const ball of this.balls) {
      if (!ball.asleep || ball.base || ball.y > y - r * 0.2 || Math.hypot(ball.x - x, ball.y - y) > (ball.r + r) * 1.15) continue
      ball.asleep = false
      ball.calm = 0
      this.rouse(ball.x, ball.y, ball.r)
    }
  }

  // —— 碎雪 ——

  spray(x: number, y: number, count: number, power: number, size: number, vx = 0) {
    for (let i = 0; i < count && this.chips.length < 420; i++) {
      const angle = rand(-Math.PI, 0)
      const speed = rand(0.15, 1) * power
      this.chips.push({
        x: x + rand(-size, size),
        y: y + rand(-size, size) * 0.5,
        vx: Math.cos(angle) * speed + vx,
        vy: Math.sin(angle) * speed,
        r: rand(0.8, Math.min(3.6, 0.9 + size * 0.2))
      })
    }
  }

  shatter(ball: Ball) {
    const giant = ball.r > GIANT
    const count = Math.min(170, Math.round(10 + ball.r * 0.8))
    for (let i = 0; i < count; i++) {
      const angle = giant ? rand(0, TAU) : rand(-Math.PI, 0)
      const speed = rand(50, 300)
      const from = ball.r * (giant ? Math.sqrt(Math.random()) * 0.95 : rand(0, 0.9))
      this.chips.push({
        x: ball.x + Math.cos(angle) * from,
        y: ball.y + Math.sin(angle) * from,
        vx: Math.cos(angle) * speed + ball.vx * 0.35,
        vy: Math.sin(angle) * speed,
        r: rand(1.2, 2.4 + Math.min(11, ball.r * 0.16))
      })
    }
    const pile = this.under(ball.x, ball.y)
    pile.add(ball.x, ball.r * ball.r * (giant ? 1.2 : 1.7), ball.r * (giant ? 3 : 2.2))
    if (giant) {
      for (const ledge of this.ledges)
        if (ledge !== pile && ledge.open && ledge.spans(ball.x) && Math.abs(ledge.top - ball.y) < ball.r)
          ledge.add(ball.x, Math.min(ball.r * ball.r * 0.6, (ledge.right - ledge.left) * 22), ball.r * 1.4)
      this.burst(ball.x, ball.y, ball.r)
    }
    this.drop(ball)
    this.rouse(ball.x, ball.y, ball.r)
  }

  /** x 处、底边不低于 bottom 的雪堆里最高的那个。 */
  under(x: number, bottom: number) {
    let best = this.ground
    for (const ledge of this.ledges) if (ledge.open && ledge.spans(x) && bottom <= ledge.top + 14 && ledge.top < best.top) best = ledge
    return best
  }

  // —— 滚 ——

  /** 贴着雪面滚过 distance，沿途的雪粘到球上。 */
  private roll(ball: Ball, pile: Drift, distance: number) {
    ball.a += distance / ball.r
    if (ball.r >= this.maxRadius || ball.top) return
    const deep = clamp((pile.height(ball.x) - 1) / 8, ball.r > 40 ? 0.45 : 0, 1) // 没雪的地方不长，大雪球自己沉，能压起来一点
    // 滚过一段就裹上薄薄一层，像真的滚雪球那样按周长长大
    const reach = Math.min(ball.r * 0.8, 36)
    const want = Math.abs(distance) * Math.min(7, 2 + ball.r * 0.2)
    const taken = pile.scrape(ball.x, reach, Math.min(0.6, want / (reach * 1.3 * pile.height(ball.x) + 1)))
    // 小的时候按粘到的雪算；另外每滚一段就厚一层，来回滚半分钟左右能到整屏
    const layer = (Math.abs(distance) / (this.width * 0.6)) * (this.maxRadius / 17) * deep * clamp((ball.r - 10) / 50, 0.25, 1)
    ball.r = Math.min(this.maxRadius, Math.sqrt(ball.r ** 2 + taken / Math.PI) + layer)
    if (ball.r > GIANT) this.swallow(ball)
  }

  /** 巨型雪球把碰到的东西卷进去。 */
  private swallow(ball: Ball) {
    for (const other of [...this.balls]) {
      if (other === ball || other === this.held?.ball || other.r > ball.r / 2) continue
      if (Math.hypot(other.x - ball.x, other.y - ball.y) > ball.r + other.r * 0.4) continue
      ball.r = Math.min(this.maxRadius, Math.sqrt(ball.r ** 2 + other.r ** 2))
      this.drop(other)
    }
    for (const igloo of [...this.igloos])
      if (Math.abs(igloo.x - ball.x) < ball.r + igloo.dome.width * 0.3 && Math.abs(igloo.y - ball.y) < ball.r * 1.4) this.collapse(igloo)
  }

  // —— 手 ——

  grab(ball: Ball, x: number, y: number) {
    this.rouse(ball.x, ball.y, ball.r)
    this.free(ball)
    ball.rise = 1
    ball.pile = undefined
    this.fresh = undefined
    this.held = { ball, x, y, dx: ball.x - x, dy: ball.y - y, moved: false }
  }

  release(vx: number, vy: number) {
    if (!this.held) return
    const { ball } = this.held
    ball.vx = clamp(vx, -1300, 1300) * 0.85
    ball.vy = clamp(vy, -1300, 1300) * 0.85
    ball.asleep = false
    ball.calm = 0
    this.held = undefined
  }

  private margin(r: number) {
    return Math.min(r, this.width * 0.2) // 大雪球可以探出窗口，不然越大越没地方滚
  }

  private moveHeld(dt: number) {
    const { held } = this
    if (!held) return
    const { ball } = held
    const giant = ball.r > GIANT
    const side = this.margin(ball.r)
    const wantX = clamp(held.x + held.dx, side, this.width - side)
    const wantY = held.y + held.dy
    let x = ball.x + (wantX - ball.x) * Math.min(1, dt * clamp(1100 / ball.r, 5, 30)) // 越大越沉
    const pile = this.ledges.find(ledge => ledge.open && ledge.spans(x) && wantY < ledge.top + 16 && ball.y + ball.r * 0.5 <= ledge.top + 16) ?? this.ground
    const floor = pile.top - pile.rest(x, ball.r).lift
    const rolling = giant || wantY > floor - Math.max(5, ball.r * 0.2)
    let y = Math.min(floor, ball.y + ((rolling ? floor : wantY) - ball.y) * Math.min(1, dt * 30))

    // 手里的球碰到别的东西：慢慢来就靠着它停住，硬推就把它推开
    const reach = Math.abs(wantX - ball.x) + Math.abs(wantY - ball.y)
    for (const part of this.chain(ball)) {
      const ox = part.x - ball.x
      const oy = part.y - ball.y
      for (const other of this.others(ball)) {
        if (giant && other.r < ball.r / 2) continue
        const dx = x + ox - other.x
        const dy = y + oy - other.y
        const gap = (part.r + other.r) * 0.96
        const d = Math.hypot(dx, dy) || 1
        if (d >= gap) continue
        const root = this.root(other)
        if (reach > ball.r * 1.7 && this.balls.includes(other)) {
          this.knock(root, other, -dx / d, clamp(reach * 5, 80, 420) * dt * 22)
        }
        x += (dx / d) * (gap - d)
        y = Math.min(floor, y + (dy / d) * (gap - d))
      }
    }
    if (rolling) this.roll(ball, pile, x - ball.x)
    else ball.a += ((x - ball.x) / ball.r) * 0.25
    // 按着不动，雪会一把一把压上去
    if (!held.moved && rolling && ball.r < 20 && !ball.top) ball.r += dt * 20
    const vx = (x - ball.x) / dt
    ball.vx += (vx - ball.vx) * Math.min(1, dt * 20)
    ball.vy = 0
    ball.x = x
    ball.y = y
  }

  // —— 碰撞 ——

  /** 能和 ball 相撞的每一颗，包括冰屋和停着的雪车。 */
  private others(ball: Ball) {
    const list = this.balls.filter(other => this.root(other) !== ball)
    for (const igloo of this.igloos) list.push(...igloo.parts)
    for (const car of this.cars) if (car.state === 'wait') list.push(...this.bumpers(car))
    return list
  }

  private bumpers(car: Car) {
    return [-88, -30, 30, 88].map(at => ({ ...blank, x: car.x + at * car.size * car.dir, y: car.y - 50 * car.size, r: 34 * car.size, car }))
  }

  /** 推一把：低处推着走，高处推倒。 */
  private knock(root: Ball, at: Ball, nx: number, speed: number) {
    root.asleep = false
    root.calm = 0
    if (root.top) {
      root.tip += nx * speed * 0.027 * (0.5 + (root.y - at.y) / (root.r * 2))
      root.vx += nx * speed * 0.18
    } else root.vx += nx * speed
    this.rouse(root.x, root.y, root.r)
  }

  /** 旁边有另一颗差不多高的，中间的凹口容得下它：让它滚进去，别粘在顶上。 */
  private notch(on: Ball, side: number, r: number) {
    return this.balls.some(
      ball =>
        ball !== on &&
        !ball.base &&
        !ball.top &&
        ball !== this.held?.ball &&
        Math.sign(ball.x - on.x) === side &&
        Math.abs(ball.y - on.y) < on.r * 0.8 &&
        Math.abs(ball.x - on.x) < on.r + ball.r + r * 1.5
    )
  }

  private bond(ball: Ball, on: Ball) {
    ball.base = on
    on.top = ball
    ball.vx = ball.vy = 0
    const root = this.root(on)
    root.tip += clamp((ball.x - on.x) * 0.05, -1.2, 1.2)
    root.vx = 0
    const head = this.chain(root).at(-1)!
    if (head === ball) ball.grow = Math.min(ball.grow, 0)
    head.scarf = this.men.length % 4
    this.place(root)
    this.settled = true
  }

  private collide(ball: Ball) {
    for (const part of this.chain(ball)) {
      for (const other of this.others(ball)) {
        const dx = part.x - other.x
        const dy = part.y - other.y
        const gap = (part.r + other.r) * 0.96
        const d = Math.hypot(dx, dy) || 1
        if (d >= gap) continue
        const root = this.root(other)
        const loose = this.balls.includes(other)
        const still = !loose || root.asleep || root === this.held?.ball
        if (!still && root.id < ball.id) continue // 两颗都在动，算过一次了
        if (ball.r > GIANT && loose && other.r < ball.r / 2) continue // 滚过去时由 swallow 处理
        const nx = dx / d
        const ny = dy / d
        const hit = -((ball.vx - (still ? 0 : root.vx)) * nx + (ball.vy - (still ? 0 : root.vy)) * ny)

        const car = (other as Ball & { car?: Car }).car
        if (car && hit > 110) this.start(car)
        const igloo = loose ? undefined : this.igloos.find(item => item.parts.includes(other))
        if (igloo && hit > 950 + 900 / ball.r) return this.collapse(igloo)

        // 轻轻落在另一颗顶上：粘住
        if (loose && part === ball && !other.top && ny < 0 && hit < 950 && this.chain(root).length + this.chain(ball).length <= 3) {
          const off = Math.abs(nx)
          const upright = !root.down && Math.abs(root.lean) < 0.3 && root.row === 0 && (root.asleep || root.touch) && root !== this.held?.ball
          if (upright && (off < 0.16 || (off < 0.6 && !this.notch(other, Math.sign(dx), ball.r)))) return this.bond(ball, other)
        }
        if (hit > BREAK * 0.85 && !ball.top) return this.shatter(ball)

        const share = loose ? ball.r ** 2 / (ball.r ** 2 + root.r ** 2) : 0
        if (hit > 0) {
          // 从上面轻轻放下的，不会把底下的挤开
          if (loose && root !== this.held?.ball && hit > (still ? (ny < -0.5 ? 620 : 90) : 0)) {
            if (still || root.top) this.knock(root, other, -nx, hit * Math.max(share, root.top ? 0.32 : 0) * 1.1)
            else {
              root.vx -= nx * hit * share
              root.vy -= ny * hit * share
            }
            if (hit > 260) this.spray((part.x + other.x) / 2, (part.y + other.y) / 2, 6, hit * 0.3, 6)
          }
          const back = hit * (still && hit < 70 ? 1 : 1 - share) * 1.05
          ball.vx += nx * back
          ball.vy += ny * back
        }
        const push = gap - d
        const mine = still ? 1 : 1 - share
        ball.x += nx * push * mine
        ball.y += ny * push * mine
        if (!still) {
          root.x -= nx * push * (1 - mine)
          root.y -= ny * push * (1 - mine)
        }
        if (part !== ball) ball.tip += nx * push * 0.05
        else if (ny < -0.2) {
          ball.touch = true
          ball.row = root.row + 1
          ball.pile = root.pile ?? this.under(ball.x, ball.y)
          const damp = Math.exp(-0.02)
          ball.vx *= damp
        }
      }
    }
  }

  private move(ball: Ball, dt: number) {
    const bottom = ball.y + ball.r * 0.6
    ball.vy += GRAVITY * dt
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
    ball.touch = false
    const side = this.margin(ball.r)
    if (ball.x < side || ball.x > this.width - side) {
      ball.x = clamp(ball.x, side, this.width - side)
      ball.vx *= -0.35
    }
    const pile = this.under(ball.x, bottom)
    const { lift, at } = pile.rest(ball.x, ball.r)
    const floor = pile.top - lift
    if (ball.y < floor) {
      ball.a += (ball.vx / ball.r) * dt * 0.5
      return true
    }
    if (ball.vy > BREAK) {
      for (const part of this.chain(ball).reverse()) this.shatter(part)
      return false
    }
    if (ball.vy > 240) this.spray(ball.x, floor + ball.r * 0.8, 8, ball.vy * 0.35, ball.r * 0.6)
    ball.y = floor
    ball.touch = true
    ball.pile = pile
    ball.row = 0
    // 顺着雪面的方向走，陡的地方会自己滚下去
    const nx = clamp((ball.x - at) / ball.r, -0.9, 0.9)
    const ny = -Math.sqrt(1 - nx * nx)
    const into = ball.vx * nx + ball.vy * ny
    if (into < 0) {
      // 雪是软的：砸下来会陷住，不会因为坡面就弹走
      const vx = ball.vx
      ball.vx -= nx * into
      ball.vy -= ny * into
      if (into < -60) ball.vx = vx * 0.72 + (ball.vx - vx * 0.72) * 0.12
    }
    const drag = 150 * dt
    ball.vx *= Math.exp(-(ball.top ? 6 : 1.6) * dt)
    ball.vx = Math.abs(ball.vx) < drag ? 0 : ball.vx - Math.sign(ball.vx) * drag
    if (Math.abs(ball.vx) < 22 && Math.abs(nx) < 0.66) ball.vx = 0
    if (ball.vx) this.roll(ball, pile, ball.vx * dt)
    return true
  }

  /** 雪人的重心：歪一点会自己晃回来，歪多了就整个倒下。 */
  private sway(root: Ball, dt: number, before: number) {
    const head = this.chain(root).at(-1)!
    const push = ((root.vx - before) / dt) * 0.006
    const inHand = this.held?.ball === root
    if (inHand) {
      root.down = false
      root.tip += (-80 * root.lean - 7 * root.tip - clamp(push, -40, 40)) * dt
    } else if (!root.down && Math.abs(root.lean) < 0.4) {
      root.tip += (-85 * root.lean - 6 * root.tip - clamp(push, -40, 40)) * dt
    } else {
      root.down = true
      root.tip += 15 * Math.sin(root.lean) * dt
    }
    root.lean += root.tip * dt
    if (!root.down) return
    const chain = this.chain(root)
    let length = 0
    for (let i = 1; i < chain.length; i++) length += (chain[i - 1].r + chain[i].r) * JOINT
    const flat = Math.acos(clamp((head.r - root.r) / length, -0.95, 0.95))
    if (Math.abs(root.lean) >= flat) {
      if (Math.abs(root.tip) > 2) this.spray(head.x, head.y + head.r, 14, 160, head.r * 0.7, Math.sign(root.lean) * 60)
      root.lean = Math.sign(root.lean) * flat
      root.tip *= Math.abs(root.tip) > 1 ? -0.22 : 0
    }
  }

  // —— 冰屋 ——

  /** 停稳后看看有没有垒成金字塔的：底层 n 颗，总数凑到九成就算。 */
  private gather() {
    const singles = this.balls.filter(ball => ball.asleep && !ball.base && !ball.top && ball.r <= GIANT / 2)
    const seen = new Set<Ball>()
    for (const first of singles) {
      if (seen.has(first)) continue
      const group = [first]
      seen.add(first)
      for (const ball of group) {
        for (const near of singles) {
          if (seen.has(near) || Math.hypot(near.x - ball.x, near.y - ball.y) > (near.r + ball.r) * 1.14) continue
          seen.add(near)
          group.push(near)
        }
      }
      const base = group.filter(ball => ball.row === 0)
      const tall = Math.max(...group.map(ball => ball.row))
      const need = Math.ceil((base.length * (base.length + 1) * 0.9) / 2)
      if (base.length < 3 || tall < 2 || group.length < need || !base[0].pile) continue
      const pile = base[0].pile
      const x = (Math.min(...base.map(ball => ball.x - ball.r)) + Math.max(...base.map(ball => ball.x + ball.r))) / 2
      const y = Math.max(...base.map(ball => ball.y + ball.r)) - 2
      this.balls = this.balls.filter(ball => !group.includes(ball))
      this.igloos.push({ dome: domeOf(group, x, y), x, y, pile, parts: group, t: 0, opened: 0, lit: false, glow: 0 })
      this.spray(x, y - 6, 26, 200, 40)
      return
    }
  }

  /** 从冰屋墙上抠：第一次抠出一颗雪球，留下一扇门；之后点一下开灯关灯。 */
  pluck(igloo: Igloo, x: number, y: number) {
    if (igloo.door !== undefined) {
      igloo.lit = !igloo.lit
      return
    }
    igloo.door = clamp(x - igloo.x, -igloo.dome.width * 0.22, igloo.dome.width * 0.22)
    const ball = this.spawn(x, y, igloo.dome.brick * 0.95)
    this.grab(ball, x, y)
    this.held!.moved = true
    this.spray(x, y, 14, 150, 14)
  }

  private collapse(igloo: Igloo) {
    this.igloos = this.igloos.filter(item => item !== igloo)
    for (const part of igloo.parts) this.spray(part.x, part.y, 12, 260, part.r)
    igloo.pile.add(igloo.x, igloo.dome.width * igloo.dome.height * 0.4, igloo.dome.width * 0.7)
  }

  // —— 雪车 ——

  /** 正好三颗单独的雪球，隔开一点排成一排。 */
  private rows() {
    const rows: Ball[][] = []
    for (const pile of [this.ground, ...this.ledges]) {
      const line = this.balls.filter(ball => ball.pile === pile && !ball.base && ball.asleep && ball.row === 0 && ball.r <= GIANT / 2).sort((a, b) => a.x - b.x)
      let run: Ball[] = []
      const close = () => {
        if (run.length === 3 && Math.max(...run.map(ball => ball.r)) < Math.min(...run.map(ball => ball.r)) * 2) rows.push(run)
        run = []
      }
      for (const ball of line) {
        const last = run.at(-1)
        const space = last ? ball.x - last.x - last.r - ball.r : 0
        if (ball.top) close()
        else if (last && (space > last.r * 2.8 || space < last.r * 0.1)) {
          // 挨着的是在垒冰屋，不算
          if (space < last.r * 0.1) run.push(ball, ball)
          else close()
        }
        if (!ball.top && run.at(-1) !== ball) run.push(ball)
      }
      close()
    }
    return rows
  }

  private outline(row: Ball[], dir: number, auto: boolean) {
    const from = row[0].x - row[0].r * 1.3
    const to = row[2].x + row[2].r * 1.3
    this.sketch = { row, dir, from: dir > 0 ? from : to, length: to - from, p: 0, idle: 0, auto }
  }

  /** 指针划过去：从一头扫到另一头，车身就跟着长出来。 */
  sweep(x0: number, x1: number, y: number) {
    const { sketch } = this
    if (sketch) {
      const near = Math.abs(y - sketch.row[1].y) < sketch.row[1].r * 3
      const p = ((x1 - sketch.from) * sketch.dir) / sketch.length
      if (near && p > sketch.p) {
        sketch.p = Math.min(1, p)
        sketch.idle = 0
      }
      return
    }
    if (this.balls.length < 3 || x0 === x1) return
    const dir = Math.sign(x1 - x0)
    for (const row of this.rows()) {
      const first = dir > 0 ? row[0] : row[2]
      const at = (x1 - first.x) * dir
      if (at > -first.r * 1.6 && at < first.r * 0.6 && Math.abs(y - first.y) < first.r * 1.7) return this.outline(row, dir, false)
    }
  }

  /** 点一下：巨型雪球塌掉，雪人晃一晃；三颗排成一排时点中间那颗也能长成雪车（手机上没有“扫过去”）。 */
  tap(ball: Ball) {
    const root = this.root(ball)
    if (ball.r > GIANT) return this.shatter(ball)
    if (root.top && !root.down) root.tip += (this.pointer && this.pointer.x < ball.x ? 1 : -1) * 2.4
    const row = this.rows().find(item => item[1] === ball)
    if (row) this.outline(row, row[1].x > this.width / 2 ? -1 : 1, true)
  }

  private build({ row, dir, length }: Sketch) {
    const pile = row[0].pile!
    const x = (row[0].x + row[2].x) / 2
    for (const ball of row) this.drop(ball)
    this.sketch = undefined
    this.cars.push({
      x,
      y: pile.surface(x) + 2,
      dir,
      size: clamp(length / 250, 0.34, 1.5),
      angle: 0,
      turn: 0,
      v: 0,
      vy: 0,
      spin: 0,
      t: 0,
      lamp: 0,
      state: 'wait',
      air: false,
      pile,
      called: false,
      riders: []
    })
  }

  /** 附近的雪人蹦上车。 */
  private call(car: Car) {
    car.called = true
    const near = this.men
      .filter(root => !root.down && root.pile === car.pile && Math.abs(root.x - car.x) < 620 && root !== this.held?.ball)
      .sort((a, b) => Math.abs(a.x - car.x) - Math.abs(b.x - car.x))
      .slice(0, 5)
    near.forEach((root, i) => {
      const chain = this.chain(root)
      this.guests.push({
        radii: chain.map(ball => ball.r),
        scarf: chain.at(-1)!.scarf,
        x: root.x,
        y: root.y,
        t: 0,
        wait: i * 0.35,
        time: 0.75 + Math.abs(root.x - car.x) / 500,
        car
      })
      for (const ball of chain.reverse()) this.drop(ball)
    })
  }

  start(car: Car) {
    if (car.state === 'go' || car.t < 1.1 || this.guests.some(guest => guest.car === car)) return
    car.state = 'go'
    this.spray(car.x - car.dir * 100 * car.size, car.y - 8, 16, 220, 10, -car.dir * 120)
  }

  private drive(car: Car, dt: number) {
    const { size, dir } = car
    car.v = Math.min(560, car.v + 620 * dt)
    car.x += dir * car.v * dt
    car.spin += ((car.v / (CAR.wheel * size)) * dt) as number
    car.vy += GRAVITY * 0.62 * dt
    const y = car.y + car.vy * dt
    const pile = this.under(car.x, car.y - 6)
    const back = car.x + dir * CAR.rear * size
    const front = car.x + dir * CAR.front * size
    const rear = pile.spans(back) ? pile.surface(back) : pile.surface(car.x)
    const nose = pile.spans(front) ? pile.surface(front) : pile.surface(car.x)
    const floor = (rear + nose) / 2 + 2
    if (y >= floor) {
      if (car.air && (car.vy > 420 || Math.abs(car.angle) > 0.7)) return this.crash(car, pile)
      car.air = false
      car.vy = clamp((floor - car.y) / dt, -420, 200)
      car.y = floor
      const slope = clamp(Math.atan2(nose - rear, (CAR.front - CAR.rear) * size), -0.7, 0.7)
      car.angle += (slope - car.angle) * Math.min(1, dt * 14)
      car.turn = 0
      if (Math.random() < dt * 50) this.spray(back, rear - 2, 1, 130, 5, -dir * 90)
    } else {
      car.air = y < floor - 6 || car.air
      car.y = y
      car.turn += 2.6 * dt
      car.angle += car.turn * dt
    }
    car.pile = pile
    // 路上的雪球和雪人都撞开
    for (const ball of this.balls) {
      const root = this.root(ball)
      if (root === this.held?.ball || Math.abs(ball.x - car.x - dir * 60 * size) > 70 * size + ball.r || Math.abs(ball.y - car.y + 40 * size) > 45 * size + ball.r)
        continue
      if (!root.top) root.vy = Math.min(root.vy, -260)
      this.knock(root, ball, dir, 34)
      root.vx = dir * Math.max(car.v * 0.9, 240)
    }
    if (car.x < -180 * size || car.x > this.width + 180 * size) this.unload(car, dir > 0 ? this.width * 0.86 : this.width * 0.14, 1.4)
  }

  private crash(car: Car, pile: Drift) {
    this.spray(car.x, car.y - 24 * car.size, 90, 330, 22 * car.size, car.dir * car.v * 0.25)
    pile.add(car.x, 900 * car.size, 60 * car.size)
    this.unload(car, car.x, 0.75)
  }

  /** 车没了，乘客一个个从雪里钻出来。 */
  private unload(car: Car, x: number, wait: number) {
    this.cars = this.cars.filter(item => item !== car)
    const sizes = car.riders.map(rider => rider.radii[0] * 2.3)
    const total = sizes.reduce((sum, size) => sum + size, 0)
    let at = clamp(x - total / 2, 10, Math.max(10, this.width - total - 10))
    car.riders.forEach((rider, i) => {
      this.arrivals.push({ ...rider, x: at + sizes[i] / 2, wait: wait + i * 0.28 })
      at += sizes[i]
    })
  }

  private arrive(rider: Rider & { x: number }) {
    const pile = this.ground
    let below: Ball | undefined
    for (const r of rider.radii) {
      const ball = this.spawn(rider.x, 0, r)
      ball.asleep = true
      ball.pile = pile
      ball.scarf = rider.scarf
      ball.grow = 1
      if (below) {
        ball.base = below
        below.top = ball
      } else {
        ball.y = pile.top - pile.rest(rider.x, r).lift
        ball.rise = 0
      }
      below = ball
    }
    this.place(this.root(below!))
    this.spray(rider.x, pile.surface(rider.x), 10, 130, 10)
  }

  // —— 推雪 ——

  /** 鼠标划过积雪（没按键）：把雪往前推，快了会扬起来，慢慢推能滚出一颗雪球。 */
  brush(x0: number, y0: number, x1: number, y1: number, speed: number) {
    const { fresh } = this
    let touched = !!fresh
    const dir = Math.sign(x1 - x0)
    if (fresh) {
      const { ball } = fresh
      const lost = !this.balls.includes(ball) || (dir && dir !== fresh.dir) || Math.abs(ball.y - y1) > ball.r + 60 || Math.abs(ball.x - x1) > ball.r + 70
      if (lost) this.fresh = undefined
      else if (dir && (ball.x - x1) * dir < ball.r + 8 && ball.pile) {
        // 推着它走：前面的雪也铲平，都滚到球上
        fresh.idle = 0
        ball.asleep = false
        ball.calm = 0
        const taken = ball.pile.dig(x1, x1 + dir * (ball.r * 2 + 8), y1, 8)
        if (ball.r < 36) ball.r = Math.sqrt(ball.r ** 2 + (taken * 0.16) / Math.PI)
        const x = clamp(x1 + dir * (ball.r + 8), ball.r, this.width - ball.r)
        ball.a += (x - ball.x) / ball.r
        ball.x = x
        ball.vx = dir * clamp(speed, 40, 420)
      }
    }
    for (const pile of [this.ground, ...this.ledges]) {
      if (!pile.open || (!pile.spans(x0) && !pile.spans(x1)) || y1 > pile.top + 7 || y1 < Math.min(pile.surface(x0), pile.surface(x1)) - 9) continue
      const taken = pile.dig(x0, x1, y1, 8)
      if (taken < 3) continue
      touched = true
      if (dir !== this.load.dir) this.load = { amount: 0, dir }
      this.load.amount += taken
      if (this.fresh?.ball.pile === pile) continue
      const fling = clamp((speed - 260) / 1500, 0, 0.65)
      const ahead = x1 + (dir || rand(-1, 1)) * 17
      if (ahead > pile.left + 4 && ahead < pile.right - 4) pile.add(ahead, taken * (1 - fling), 24)
      else this.spray(x1, y1, 3, 60, 7, dir * 60)
      const flung = Math.min(9, (taken * fling) / 10)
      for (let i = 0; i < flung; i++)
        this.chips.push({ x: x1 + rand(-6, 10) * dir, y: y1 - rand(0, 8), vx: dir * speed * rand(0.15, 0.6), vy: -rand(60, 120 + speed * 0.2), r: rand(0.9, 2.8) })
      this.rouse(x1, pile.top, 40)
      if (dir && speed > 12 && speed < 300 && this.load.amount > 1100 && !this.fresh && pile.height(ahead) > 12) {
        const ball = this.spawn(ahead + dir * 4, pile.surface(ahead) + 5, 9)
        pile.scrape(ahead, 14, 0.7)
        ball.pile = pile
        this.fresh = { ball, dir, idle: 0 }
        this.load.amount = -1400 // 下一颗要多推一会儿
      }
    }
    return touched
  }

  // —— 每帧 ——

  /** 雪堆挪了位置（页面滚动、窗口变宽），待在上面的东西跟着走。 */
  shift(pile: Drift, dx: number, dy: number) {
    const move = (item: { x: number; y: number }) => {
      item.x += dx
      item.y += dy
    }
    for (const ball of this.balls) {
      const root = this.root(ball)
      if (root !== this.held?.ball && root.pile === pile) move(ball)
    }
    for (const igloo of this.igloos) if (igloo.pile === pile) [igloo, ...igloo.parts].forEach(move)
    for (const car of this.cars) if (car.pile === pile) move(car)
    for (const guest of this.guests) if (guest.car.pile === pile) move(guest)
    if (this.skis?.pile === pile) move(this.skis)
  }

  /** 有东西在动，需要每帧重画。 */
  get lively() {
    return !!(
      this.held ||
      this.chips.length ||
      this.guests.length ||
      this.arrivals.length ||
      this.sketch ||
      this.fresh ||
      this.balls.some(ball => !ball.base && (!ball.asleep || ball.rise < 1 || (ball.top && Math.abs(ball.tip) > 0.02))) ||
      this.igloos.some(igloo => igloo.t < 1 || (igloo.door !== undefined && igloo.opened < 1) || igloo.glow !== +igloo.lit) ||
      this.cars.some(car => car.state === 'go' || car.t < 3) ||
      (this.skis && (this.skis.leaving || this.skis.t < 1 || this.skis.wave !== +this.skis.hover))
    )
  }

  step(dt: number) {
    const parts = 4
    const h = dt / parts
    const drift = new Map(this.balls.map(ball => [ball, { x: ball.x, y: ball.y }]))
    for (let i = 0; i < parts; i++) {
      const before = this.held?.ball.vx ?? 0
      this.moveHeld(h)
      if (this.held?.ball.top) {
        this.sway(this.held.ball, h, before)
        this.place(this.held.ball)
      }
      for (const ball of [...this.balls]) {
        if (ball.base || ball === this.held?.ball || !this.balls.includes(ball)) continue
        const vx = ball.vx
        if (!ball.asleep && this.move(ball, h)) this.collide(ball)
        if (ball.base || !this.balls.includes(ball)) continue
        if (ball.top) {
          this.sway(ball, h, vx)
          this.place(ball)
        }
      }
      for (const car of [...this.cars]) if (car.state === 'go') this.drive(car, h)
    }

    for (const ball of [...this.balls]) {
      if (ball.base) continue
      ball.rise = Math.min(1, ball.rise + dt / 0.45)
      if (ball.asleep) {
        // 底下的雪被挖走就掉下去，长高了就抬起来
        if (ball.row || !ball.pile || ball === this.held?.ball) continue
        const floor = ball.pile.top - ball.pile.rest(ball.x, ball.r).lift
        if (floor > ball.y + 1.2) ball.asleep = false
        else if (floor < ball.y - 0.5 && !this.balls.some(other => other.row && Math.abs(other.x - ball.x) < ball.r * 2.2)) {
          ball.y += Math.max(-dt * 12, floor - ball.y)
          this.place(ball)
        }
        continue
      }
      const last = drift.get(ball)
      if (ball === this.held?.ball || !last) continue
      const moved = Math.hypot(ball.x - last.x, ball.y - last.y)
      ball.calm = ball.touch && moved < 0.3 && Math.abs(ball.tip) < 0.4 ? ball.calm + dt : 0
      if (ball.calm < 0.16) continue
      ball.asleep = this.settled = true
      ball.vx = ball.vy = 0
    }
    if (this.fresh && (this.fresh.idle += dt) > 0.7) this.fresh = undefined

    if (this.settled && !this.held && this.balls.every(ball => ball.asleep || ball.base)) {
      this.settled = false
      this.gather()
    }
    this.stepChips(dt)
    this.stepThings(dt)
    this.stepFaces(dt)
  }

  private stepChips(dt: number) {
    this.chips = this.chips.filter(chip => {
      const above = chip.y - 2
      chip.vy += 900 * dt
      chip.x += chip.vx * dt
      chip.y += chip.vy * dt
      const pile = this.under(chip.x, above)
      if (chip.y < pile.surface(chip.x)) return true
      if (chip.x > 0 && chip.x < this.width) pile.add(chip.x, chip.r * chip.r * 2, 14)
      return false
    })
  }

  private stepThings(dt: number) {
    for (const igloo of this.igloos) {
      igloo.t += dt / 0.45
      // 底下的雪被挖低了，跟着沉下去
      let low = igloo.y
      for (let x = igloo.x - igloo.dome.width / 2; x <= igloo.x + igloo.dome.width / 2; x += 8) low = Math.max(low, igloo.pile.surface(x) + 2)
      igloo.y += Math.min(low - igloo.y, dt * 60)
      if (igloo.door !== undefined) igloo.opened = Math.min(1, igloo.opened + dt / 0.35)
      igloo.glow = clamp(igloo.glow + (igloo.lit ? dt : -dt) * 3, 0, 1)
    }

    const { sketch } = this
    if (sketch) {
      sketch.idle += dt
      if (sketch.row.some(ball => !this.balls.includes(ball) || !ball.asleep)) this.sketch = undefined
      else if (sketch.auto || sketch.p > 0.82) sketch.p += dt * 1.7
      else if (sketch.idle > 0.6) sketch.p -= dt * 2.5
      if (sketch.p >= 1 && this.sketch) this.build(sketch)
      else if (sketch.p <= 0 && sketch.idle > 0.6) this.sketch = undefined
    }

    for (const car of this.cars) {
      car.t += dt
      if (car.state === 'wait') {
        const floor = (car.pile.surface(car.x + CAR.rear * car.size) + car.pile.surface(car.x + CAR.front * car.size)) / 2 + 2
        car.y += (floor - car.y) * Math.min(1, dt * 8)
      }
      if (car.t > 1 && !car.called) this.call(car)
      if (car.called && car.t > 1.3 && !this.guests.some(guest => guest.car === car)) car.lamp = Math.min(1, car.lamp + dt * 2.4)
    }
    this.guests = this.guests.filter(guest => {
      if (guest.wait > 0) {
        guest.wait -= dt
        return true
      }
      guest.t += dt / guest.time
      if (guest.t < 1) return true
      guest.car.riders.push({ radii: guest.radii, scarf: guest.scarf })
      return false
    })
    this.arrivals = this.arrivals.filter(rider => {
      rider.wait -= dt
      if (rider.wait > 0) return true
      this.arrive(rider)
      return false
    })

    // 雪人旁边插一副滑雪板，点它去滑雪
    const { skis } = this
    if (!skis) {
      const root = this.men.findLast(item => item.asleep && !item.down && item.rise >= 1 && item.r <= GIANT / 2 && this.chain(item).at(-1)!.grow > 0.99 && item.pile)
      if (root && !this.cars.length) {
        const height = clamp(root.r * 2.5, 44, 92)
        const side =
          root.x > this.width - root.r * 2 - 50 ||
          this.balls.some(ball => ball !== root && ball.x > root.x && ball.x - root.x < root.r + ball.r + 40 && Math.abs(ball.y - root.y) < root.r)
            ? -1
            : 1
        const x = root.x + side * (root.r * 1.25 + height * 0.3)
        if (root.pile!.spans(x - 8) && root.pile!.spans(x + 8))
          this.skis = {
            root,
            x,
            y: root.pile!.surface(x),
            pile: root.pile!,
            height,
            scarf: this.chain(root).at(-1)!.scarf,
            t: 0,
            leaving: false,
            hover: false,
            wave: 0
          }
      }
    } else {
      skis.leaving ||=
        !this.balls.includes(skis.root) ||
        !skis.root.top ||
        skis.root.down ||
        !!skis.root.base ||
        this.held?.ball === skis.root ||
        Math.abs(skis.x - skis.root.x) > skis.root.r * 1.25 + skis.height * 0.3 + 14
      skis.y += (skis.pile.surface(skis.x) - skis.y) * Math.min(1, dt * 8)
      skis.wave = clamp(skis.wave + (skis.hover ? dt : -dt) * 5, 0, 1)
      skis.t = clamp(skis.t + (skis.leaving ? -dt * 4 : dt * 2), 0, 1)
      if (skis.leaving && skis.t <= 0) this.skis = undefined
    }
  }

  private stepFaces(dt: number) {
    for (const root of this.men) {
      const head = this.chain(root).at(-1)!
      if (this.held?.ball !== head) head.grow = Math.min(1, head.grow + dt / 0.8)
      const target = this.pointer ?? { x: head.x + 200 * Math.sin(head.id + performance.now() / 2600), y: head.y }
      const dx = target.x - head.x
      const dy = target.y - head.y
      const far = Math.hypot(dx, dy) + 60
      // 人歪了，视线也要转回自己的坐标
      const cos = Math.cos(root.lean)
      const sin = Math.sin(root.lean)
      const pull = Math.min(1, dt * 7)
      head.look.x += ((dx * cos + dy * sin) / far - head.look.x) * pull
      head.look.y += ((dy * cos - dx * sin) / far - head.look.y) * pull
      head.blink += dt
      if (head.blink > 0.16) head.blink = -rand(2, 6)
    }
  }
}

const blank: Ball = {
  id: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: 0,
  a: 0,
  shape: 0,
  asleep: true,
  calm: 0,
  touch: true,
  row: 0,
  lean: 0,
  tip: 0,
  down: false,
  rise: 1,
  grow: 0,
  look: { x: 0, y: 0 },
  blink: 0,
  scarf: 0
}
