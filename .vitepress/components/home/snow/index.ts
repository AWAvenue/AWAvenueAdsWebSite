import type { SeasonHost } from '../seasons'
import { CELL, Drift } from './drift'
import { wearHat } from './hat'
import { CAR, clamp, type Ctx, drawBall, drawCar, drawIgloo, drawMan, drawRiders, drawSkis, ease, type Man, type Paper, papers, rand } from './paper'
import { TitleSnow } from './title'
import { type Ball, type Car, World } from './world'

// 冬天的雪：积在按钮、工具格、订阅卡、输入框和窗口底部，用鼠标一推就开。滚雪球、堆雪人、垒冰屋、造雪车的
// 规则在 world.ts，画法在 paper.ts；这里只管画布、指针和每帧的调度。
//
// 画布从后到前：雪花（路景前、文字后）→ 标题 → 每个积雪的元素各一张，随页面滚动 → 固定的一张，画地上的雪和手里、飞着的东西。

/** 哪些元素顶上积雪：厚度、手机上的厚度、画布在上方留多高（放雪人用）。 */
const LEDGES: [selector: string, depth: number, small: number, room: number][] = [
  ['.go .awa-btn', 13, 11, 150],
  ['.picks', 56, 36, 320],
  ['.subscribe .out', 40, 28, 260],
  ['.check input', 30, 24, 240]
]
const SIDE = 70 // 画布两侧多留一点，雪人可以站到边上
const GROW = 75 // 秒；卡片上的雪长到六成多要多久
const GROW_GROUND = 110
const SAVED = 'awa-snow-age'

interface Shelf {
  el: HTMLElement
  pile: Drift
  canvas: HTMLCanvasElement
  ctx: Ctx
  grip: HTMLElement
  depth: number
  small: number
  room: number
  page: number // 顶边在页面里的位置
  seen: boolean
}

interface Flake {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  fall: number
  phase: number
  alpha: number
}

export function start({ stage, layout, play }: SeasonHost) {
  const root = document.documentElement
  const make = <T extends HTMLElement = HTMLElement>(css: string, tag = 'div') => {
    const el = document.createElement(tag) as T
    el.style.cssText = css
    stage.append(el)
    return el
  }
  const fade = 'pointer-events:none;opacity:0;transition:opacity .8s;'
  const grab = 'cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;'
  const layer = (css: string) => make<HTMLCanvasElement>(fade + css, 'canvas')

  const skyCanvas = layer('position:fixed;z-index:1;inset:0;width:100%;height:100%')
  const sky = skyCanvas.getContext('2d')!
  const heading = layout.querySelector<HTMLElement>('.hero h1')
  const title = heading && new TitleSnow(heading, layer('position:absolute;z-index:12'))
  const titleCtx = title?.canvas.getContext('2d')
  const frontCanvas = layer('position:fixed;z-index:13;inset:0;width:100%;height:100%')
  const front = frontCanvas.getContext('2d')!
  const ground = new Drift(false)
  const groundGrip = make(`${grab}position:fixed;z-index:14;left:0;right:0;bottom:0;height:0`)
  const world = new World(ground, (x, y, r) => title?.bury(x, y, r))
  const shelves: Shelf[] = LEDGES.flatMap(([selector, depth, small, room]) =>
    [...layout.querySelectorAll<HTMLElement>(selector)].map(el => {
      const canvas = layer('position:absolute;z-index:12')
      return {
        el,
        pile: new Drift(true),
        canvas,
        ctx: canvas.getContext('2d')!,
        grip: make(`${grab}position:absolute;z-index:14;height:0`),
        depth,
        small,
        room,
        page: 0,
        seen: false
      }
    })
  )
  world.ledges = shelves.map(shelf => shelf.pile)
  const stamp = layout.querySelector<HTMLElement>('.stamp')
  const tabs = layout.querySelector<HTMLElement>('.site-header nav')
  const takeOffHat = wearHat(layout.querySelector('.site-header .logo'))

  let paper: Paper = papers.dark
  let width = 0
  let height = 0
  let ratio = 1
  let bar = 0 // 手机底部导航的高度，地上的雪堆在它上面
  let scroll = scrollY
  let flakes: Flake[] = []
  let age = 11 // 雪下了多少秒；换页面回来接着积
  try {
    age = Math.max(age, Number(sessionStorage.getItem(SAVED)) || 0)
  } catch {}
  const levels = () => ({ ledge: 1 - Math.exp(-age / GROW), ground: 1 - Math.exp(-age / GROW_GROUND) })

  // —— 尺寸 ——

  const spawn = (y: number): Flake => {
    const near = Math.random() ** 2
    return { x: rand(0, width), y, vx: 0, vy: 0, r: 0.7 + near * 1.9, fall: 17 + near * 36 + rand(0, 8), phase: rand(0, 6.28), alpha: 0.35 + near * 0.6 }
  }

  function resize() {
    const resized = width !== root.clientWidth || height !== innerHeight
    width = root.clientWidth
    height = innerHeight
    ratio = Math.min(devicePixelRatio || 1, 2)
    const phone = width < 640
    const origin = layout.getBoundingClientRect()
    const fit = (canvas: HTMLCanvasElement, w: number, h: number) => {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }

    bar = tabs && getComputedStyle(tabs).position === 'fixed' ? tabs.offsetHeight : 0
    groundGrip.style.bottom = `${bar}px`
    world.shift(ground, 0, height - bar - ground.top)
    ground.top = height - bar
    world.width = width
    world.maxRadius = height * 0.52 // 直径比窗口略高
    for (const ball of world.balls) ball.r = Math.min(ball.r, world.maxRadius)
    // 正文两侧的空白处堆高，像风吹到墙角；中间薄一层，不挡字
    const gutter = clamp((width - 1240) / 2, 0, 300)
    const bank = Math.min(gutter * 0.95, height * 0.25)
    ground.layout(0, width + CELL, x => {
      const near = Math.max(0, 1 - Math.min(x, width - x) / (gutter * 1.15 + 1))
      return (phone ? 30 : 42) + bank * (x > width / 2 ? 1 : 0.62) * near * near * (3 - 2 * near)
    })
    ground.fill(levels().ground)

    for (const shelf of shelves) {
      const rect = shelf.el.getBoundingClientRect()
      const { pile } = shelf
      const depth = phone ? shelf.small : shelf.depth
      const top = rect.top + 1
      if (pile.heights.length) world.shift(pile, rect.left - pile.left, top - pile.top)
      pile.top = top
      shelf.page = top + scrollY
      pile.layout(rect.left, rect.width, () => depth)
      pile.fill(levels().ledge)
      fit(shelf.canvas, rect.width + SIDE * 2, shelf.room + 14)
      const place = {
        left: `${rect.left - origin.left - SIDE}px`,
        top: `${top - origin.top - shelf.room}px`,
        width: `${rect.width + SIDE * 2}px`,
        height: `${shelf.room + 14}px`
      }
      Object.assign(shelf.canvas.style, place)
      Object.assign(shelf.grip.style, { left: `${rect.left - origin.left}px`, width: `${rect.width}px` })
      shelf.grip.dataset.top = `${top - origin.top}`
    }

    if (resized) {
      fit(skyCanvas, width, height)
      fit(frontCanvas, width, height)
      const count = Math.round(clamp((width * height) / 11500, 36, 190))
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? spawn(rand(-height * 0.3, height)))
    }
    title?.measure(origin, ratio)
    title?.fill(levels().ledge)
    redraw = gripAt = 0
  }

  function dress() {
    paper = papers[root.classList.contains('dark') ? 'dark' : 'light']
    redraw = 0
  }

  // —— 画 ——

  /** 待在卡片上不动的东西画在那张随页面滚动的画布上，滚动时才不会抖。 */
  function shelfOf(pile: Drift | undefined, x: number, top: number, reach: number) {
    const shelf = pile?.ledge ? shelves.find(item => item.pile === pile) : undefined
    return shelf && x - reach > pile!.left - SIDE && x + reach < pile!.right + SIDE && top > pile!.top - shelf.room ? shelf : undefined
  }
  function homeOf(ball: Ball) {
    if (ball === world.held?.ball || !(ball.asleep || ball.touch)) return
    const tall = world.chain(ball).reduce((sum, item) => sum + item.r * 2, 0)
    return shelfOf(ball.pile, ball.x, ball.y - tall, tall)
  }

  function drawSnowman(ctx: Ctx, base: Ball) {
    const chain = world.chain(base)
    const head = chain[chain.length - 1]
    const tall = chain.reduce((sum, item) => sum + item.r * 2, 0)
    const man: Man = {
      x: base.x,
      y: base.y + (1 - ease(base.rise)) * tall,
      radii: chain.map(ball => ball.r),
      shapes: chain.map(ball => ball.shape),
      lean: base.lean,
      look: head.look,
      grow: Math.max(0, head.grow),
      blink: head.blink > 0 ? 1 : 0,
      scarf: head.scarf,
      cheer: world.skis?.root === base ? world.skis.wave : 0
    }
    drawMan(ctx, paper, man)
  }

  function drawSledge(ctx: Ctx, car: Car) {
    ctx.save()
    ctx.translate(car.x, car.y)
    ctx.scale(car.size * car.dir, car.size)
    ctx.rotate(car.angle)
    const { pointer } = world
    const look = {
      x: clamp(pointer && car.state === 'wait' ? ((pointer.x - car.x) * car.dir) / 300 : 0.7, -1, 1),
      y: clamp(pointer && car.state === 'wait' ? (pointer.y - car.y) / 300 : 0, -1, 1)
    }
    drawCar(ctx, paper, { build: 1, trim: clamp((car.t - 0.1) / 1.1, 0, 1), lamp: car.lamp, spin: car.spin }, () =>
      drawRiders(
        ctx,
        paper,
        car.riders.map(rider => ({ ...rider, look })),
        car.size
      )
    )
    ctx.restore()
  }

  /** 画一层：某张卡片上的，或者（不给 shelf）最前面那张。坐标都是窗口坐标。 */
  function paint(ctx: Ctx, shelf?: Shelf) {
    const pile = shelf?.pile ?? ground
    for (const igloo of world.igloos) {
      if (shelfOf(igloo.pile, igloo.x, igloo.y - igloo.dome.height, igloo.dome.width / 2) !== shelf) continue
      if (igloo.t < 1) for (const ball of igloo.parts) drawBall(ctx, paper, ball.x, ball.y, ball.r, ball.a, ball.shape)
      ctx.globalAlpha = clamp(igloo.t, 0, 1)
      drawIgloo(ctx, paper, igloo.dome, igloo.x, igloo.y, { ...igloo, opened: igloo.opened })
      ctx.globalAlpha = 1
    }
    const lamps = (car: Car) => (car.state === 'wait' ? shelfOf(car.pile, car.x, car.y - 130 * car.size, 122 * car.size) : undefined)
    for (const car of world.cars) if (lamps(car) === shelf) drawSledge(ctx, car)
    for (const ball of world.balls) {
      if (ball.base || homeOf(ball) !== shelf) continue
      if (ball.top) drawSnowman(ctx, ball)
      else drawBall(ctx, paper, ball.x, ball.y + (1 - ball.rise) * ball.r * 2, ball.r, ball.a, ball.shape, ball.r >= world.maxRadius)
    }
    const { sketch, skis } = world
    if (sketch && homeOf(sketch.row[1]) === shelf) {
      const middle = (sketch.row[0].x + sketch.row[2].x) / 2
      const size = clamp(sketch.length / 250, 0.34, 1.5)
      ctx.save()
      ctx.translate(middle, pile.surface(middle) + 2)
      ctx.scale(size * sketch.dir, size)
      drawCar(ctx, paper, { build: clamp(sketch.p, 0, 1), trim: 0, lamp: 0, spin: 0 })
      ctx.restore()
    }
    if (skis && shelfOf(skis.pile, skis.x, skis.y - skis.height * 1.2, skis.height * 0.4) === shelf) {
      ctx.save()
      ctx.translate(skis.x, skis.y + (1 - ease(skis.t)) * skis.height * 1.2)
      ctx.rotate(Math.sin(skis.wave * Math.PI) * 0.06)
      drawSkis(ctx, paper, skis.height, skis.scarf)
      ctx.restore()
    }
    pile.draw(ctx, paper)
    if (shelf) return
    // 蹦跳上车的雪人
    for (const guest of world.guests) {
      const { car, radii, scarf } = guest
      const t = clamp(guest.t, 0, 1)
      const hops = Math.max(2, Math.round(guest.time * 2.6))
      const seat = car.y - 78 * car.size
      const x = guest.x + (car.x + (CAR.seat + 40) * car.dir * car.size - guest.x) * t
      const y = guest.y + (seat - guest.y) * ease((t - 0.6) / 0.4) - Math.abs(Math.sin(t * hops * Math.PI)) * (16 + radii[0] * 0.8)
      const ahead = Math.sign(car.x - guest.x) || 1
      drawMan(ctx, paper, { x, y, radii, scarf, lean: Math.sin(t * hops * Math.PI * 2) * 0.12 * ahead, look: { x: ahead * 0.7, y: 0 }, grow: 1, cheer: 0.6 })
    }
    ctx.fillStyle = paper.snow
    ctx.beginPath()
    for (const { x, y, r } of world.chips) {
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, 6.2832)
    }
    ctx.fill()
  }

  function drawFlakes() {
    sky.setTransform(ratio, 0, 0, ratio, 0, 0)
    sky.clearRect(0, 0, width, height)
    sky.fillStyle = sky.strokeStyle = paper.flake
    sky.lineCap = 'round'
    for (const { x, y, vx, vy, r, alpha } of flakes) {
      sky.globalAlpha = alpha
      sky.beginPath()
      if (Math.abs(vx) + Math.abs(vy) > 70) {
        // 被风甩出去，拉成一道短线
        sky.lineWidth = r * 1.5
        sky.moveTo(x, y)
        sky.lineTo(x - vx * 0.045, y - vy * 0.045)
        sky.stroke()
      } else {
        sky.arc(x, y, r, 0, 6.2832)
        sky.fill()
      }
    }
  }

  let redraw = 0
  let stirred = 0 // 最近一次推雪或移动指针
  function draw(now: number) {
    drawFlakes()
    // 雪长得很慢，没人玩的时候每秒画十次就够
    if (!world.lively && now - stirred > 500 && now < redraw) return
    redraw = now + 100
    for (const shelf of shelves) {
      if (!shelf.seen) continue
      const { ctx, pile, canvas } = shelf
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(ratio, 0, 0, ratio, (SIDE - pile.left) * ratio, (shelf.room - pile.top) * ratio)
      paint(ctx, shelf)
    }
    if (title?.visible) title.draw(titleCtx!, paper, ratio)
    front.setTransform(ratio, 0, 0, ratio, 0, 0)
    front.clearRect(0, 0, width, height)
    front.save()
    front.beginPath()
    front.rect(0, 0, width, ground.top + 1)
    front.clip()
    paint(front)
    front.restore()
  }

  // —— 可以点、可以抓的地方 ——

  const handles = new Map<object, HTMLElement>()
  let gripAt = 0

  function handle(item: object, x: number, y: number, w: number, h: number, css: string) {
    let el = handles.get(item)
    if (!el) handles.set(item, (el = make(`${grab}position:fixed;z-index:15;left:0;top:0;${css}`)))
    el.style.width = `${w}px`
    el.style.height = `${h}px`
    el.style.transform = `translate(${x}px, ${y}px)`
    return el
  }

  function placeHandles(now: number) {
    const alive = new Set<object>()
    for (const ball of world.balls) {
      const size = Math.max(ball.r * 2, 28)
      handle(ball, ball.x - size / 2, ball.y - size / 2, size, size, 'border-radius:50%')
      alive.add(ball)
    }
    for (const igloo of world.igloos) {
      const { width: w, height: h } = igloo.dome
      handle(igloo, igloo.x - w / 2, igloo.y - h, w, h, 'border-radius:45% 45% 0 0')
      alive.add(igloo)
    }
    for (const car of world.cars) {
      handle(car, car.x - 120 * car.size, car.y - 110 * car.size, 240 * car.size, 110 * car.size, 'cursor:pointer')
      alive.add(car)
    }
    const { skis } = world
    if (skis && !skis.leaving) {
      const w = Math.max(44, skis.height * 0.6)
      handle(skis, skis.x - w / 2, skis.y - skis.height * 1.08, w, skis.height * 1.08, 'cursor:pointer')
      alive.add(skis)
    }
    for (const [item, el] of handles) {
      if (alive.has(item)) continue
      el.remove()
      handles.delete(item)
    }

    if (now < gripAt || world.held) return
    gripAt = now + 300
    // 积雪的抓取区照着雪面的形状剪，不挡旁边的字和按钮
    const cut = (grip: HTMLElement, pile: Drift) => {
      const deep = Math.ceil(pile.heights.reduce((max, h) => Math.max(max, h), 0)) + 2
      const step = Math.max(2, Math.floor(pile.heights.length / 60))
      const points: string[] = []
      for (let i = 0; i < pile.heights.length + step; i += step) {
        const at = Math.min(i, pile.heights.length - 1)
        points.push(`${at * CELL}px ${(deep - pile.heights[at]).toFixed(1)}px`)
      }
      grip.style.height = `${deep}px`
      grip.style.clipPath = `polygon(0 100%, ${points.join(',')}, 100% 100%)`
      return deep
    }
    for (const { grip, pile, seen } of shelves) if (seen) grip.style.top = `${Number(grip.dataset.top) - cut(grip, pile)}px`
    cut(groundGrip, ground)
    if (stamp) {
      // 日期章站在雪上
      const box = stamp.getBoundingClientRect()
      let high = 0
      for (let x = box.left; x <= box.right; x += 24) high = Math.max(high, ground.height(x))
      root.style.setProperty('--awa-drift', `${Math.round(high)}px`)
    }
  }

  // —— 每帧 ——

  function fall(dt: number, time: number) {
    const drag = Math.exp(-2.2 * dt)
    const breeze = Math.sin(time * 0.23) * 7 + Math.sin(time * 0.071) * 6
    for (const flake of flakes) {
      flake.vx *= drag
      flake.vy *= drag
      flake.x += (flake.vx + breeze + Math.sin(time * 0.8 + flake.phase) * 7) * dt
      const before = flake.y
      flake.y += (flake.vy + flake.fall) * dt
      const pile = world.under(flake.x, before)
      if (flake.y >= pile.surface(flake.x) || title?.catch(flake.x, before, flake.y)) Object.assign(flake, spawn(-8))
      else if (flake.x < -10) flake.x = width + 8
      else if (flake.x > width + 10) flake.x = -8
    }
  }

  let frame = 0
  let last = 0
  function tick(now: number) {
    const dt = clamp((now - last) / 1000, 0.001, 0.034)
    last = now
    age += dt
    if (scrollY !== scroll) {
      for (const shelf of shelves) world.shift(shelf.pile, 0, scroll - scrollY)
      scroll = scrollY
      redraw = gripAt = 0
    }
    const level = levels()
    for (const shelf of shelves) {
      const { pile } = shelf
      pile.top = shelf.page - scroll
      pile.open = pile.top < ground.top - 20
      shelf.seen = pile.top > -30 && pile.top - shelf.room < height
      pile.settle(dt, level.ledge, 1.3)
    }
    ground.settle(dt, level.ground, 1.3)
    fall(dt, now / 1000)
    world.step(dt)
    draw(now)
    placeHandles(now)
    frame = requestAnimationFrame(tick)
  }

  let paused = false // 小游戏开着时停下
  let stopped = false
  function wake() {
    cancelAnimationFrame(frame)
    if (document.hidden) save()
    if (document.hidden || paused || stopped) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function save() {
    try {
      sessionStorage.setItem(SAVED, String(Math.round(age)))
    } catch {}
  }

  // —— 指针 ——

  let pointer = { x: 0, y: 0, t: 0, vx: 0, vy: 0 }
  let press: { item: unknown; x: number; y: number } | undefined // 按下了但还没拖动

  /** 一阵风吹开附近的雪花。 */
  function gust(x: number, y: number, vx: number, vy: number) {
    for (const flake of flakes) {
      const force = 1 - Math.hypot(flake.x - x, flake.y - y) / 120
      if (force <= 0) continue
      flake.vx += vx * force * force
      flake.vy += vy * force * force
    }
  }

  function onMove(event: PointerEvent) {
    const { clientX: x, clientY: y, timeStamp: t } = event
    const elapsed = (t - pointer.t) / 1000
    if (elapsed <= 0) return
    const { x: fromX, y: fromY } = pointer
    const vx = clamp((x - fromX) / elapsed, -1800, 1800)
    const vy = clamp((y - fromY) / elapsed, -1800, 1800)
    const fresh = elapsed < 0.12
    pointer = { x, y, t, vx: pointer.vx * 0.5 + vx * 0.5, vy: pointer.vy * 0.5 + vy * 0.5 }
    world.pointer = { x, y }
    if (world.balls.length) stirred = performance.now()
    if (press && Math.hypot(x - press.x, y - press.y) > 4) {
      if (world.balls.includes(press.item as Ball)) world.grab(press.item as Ball, press.x, press.y)
      press = undefined
    }
    if (world.held) Object.assign(world.held, { x, y, moved: true })
    if (!fresh) return
    const speed = Math.hypot(vx, vy)
    gust(x, y, vx * 0.2, vy * 0.2)
    if (speed > 350) {
      title?.shake(x, y, 14, (cx, cy) => world.chips.push({ x: cx, y: cy, vx: vx * 0.12 + rand(-40, 40), vy: rand(-90, 10), r: rand(1, 2.4) }))
    }
    if (event.pointerType !== 'mouse' || event.buttons || world.held) return
    world.sweep(fromX, x, y)
    // 移动得快时两次事件离得远，分成几段推
    const parts = Math.min(12, Math.ceil(Math.hypot(x - fromX, y - fromY) / 24))
    for (let i = 0; i < parts; i++) {
      const at = (p: number) => [fromX + ((x - fromX) * p) / parts, fromY + ((y - fromY) * p) / parts] as const
      if (world.brush(...at(i), ...at(i + 1), speed)) stirred = performance.now()
    }
  }

  function onDown(event: PointerEvent) {
    const target = event.target as HTMLElement
    if (world.held || press || event.button || target.parentElement !== stage) return
    event.preventDefault()
    const { clientX: x, clientY: y } = event
    pointer = { x, y, t: event.timeStamp, vx: 0, vy: 0 }
    world.pointer = { x, y }
    const item = [...handles].find(([, el]) => el === target)?.[0]
    if (!item) {
      const pile = shelves.find(shelf => shelf.grip === target)?.pile ?? ground
      pile.scrape(x, 14, 0.5)
      world.grab(world.spawn(x, y, 8), x, y)
    } else {
      const igloo = world.igloos.find(home => home === item)
      if (igloo && igloo.door === undefined) world.pluck(igloo, x, y)
      else press = { item, x, y }
    }
    // 雪人、雪车这些随时可能散掉，抓取区跟着没了，所以由画布接管这次拖动
    stage.setPointerCapture?.(event.pointerId)
    root.style.cursor = stage.style.cursor = 'grabbing'
  }

  function onUp(event: PointerEvent) {
    const tapped = press?.item
    press = undefined
    if (tapped && event.type === 'pointerup') {
      const igloo = world.igloos.find(item => item === tapped)
      const car = world.cars.find(item => item === tapped)
      if (igloo) world.pluck(igloo, igloo.x, igloo.y)
      else if (car) world.start(car)
      else if (tapped === world.skis) return goSkiing()
      else if (world.balls.includes(tapped as Ball)) world.tap(tapped as Ball)
    }
    if (world.held) {
      const still = event.timeStamp - pointer.t > 90 // 停住再松手就是放下，不是扔
      world.release(still ? 0 : pointer.vx, still ? 0 : pointer.vy)
    }
    if (event.pointerType !== 'mouse') world.pointer = undefined
    root.style.cursor = stage.style.cursor = ''
  }

  function onOver({ target }: PointerEvent) {
    if (world.skis) world.skis.hover = handles.get(world.skis) === target
  }

  /** 点了雪人旁边的滑雪板：雪人出发去滑雪。 */
  function goSkiing() {
    const { skis } = world
    root.style.cursor = stage.style.cursor = ''
    if (!skis) return
    paused = true
    cancelAnimationFrame(frame)
    skis.hover = false
    play({ scarf: skis.scarf, balls: world.chain(skis.root).length }, () => {
      paused = false
      wake()
    })
  }

  // —— 开始和收拾 ——

  const resizer = new ResizeObserver(resize)
  const themeWatcher = new MutationObserver(dress)
  const listeners: [EventTarget, string, (event: any) => void][] = [
    [document, 'visibilitychange', wake],
    [window, 'pagehide', save],
    [window, 'resize', resize],
    [window, 'pointermove', onMove],
    [window, 'pointerdown', onDown],
    [window, 'pointerup', onUp],
    [window, 'pointercancel', onUp],
    [window, 'pointerover', onOver],
    [root, 'pointerleave', () => (world.pointer = undefined)]
  ]

  root.classList.add('awa-snowing')
  dress()
  resize()
  resizer.observe(layout)
  for (const shelf of shelves) resizer.observe(shelf.el)
  if (heading) resizer.observe(heading)
  document.fonts.ready.then(() => frame && resize()) // 标题字体到位后按新字形重新量
  themeWatcher.observe(root, { attributeFilter: ['class'] })
  for (const [target, type, run] of listeners) target.addEventListener(type, run)
  wake()
  const canvases = [skyCanvas, frontCanvas, ...shelves.map(shelf => shelf.canvas), ...(title ? [title.canvas] : [])]
  requestAnimationFrame(() => canvases.forEach(canvas => (canvas.style.opacity = '1')))

  return () => {
    save()
    cancelAnimationFrame(frame)
    frame = 0
    stopped = true
    resizer.disconnect()
    themeWatcher.disconnect()
    for (const [target, type, run] of listeners) target.removeEventListener(type, run)
    root.classList.remove('awa-snowing')
    root.style.removeProperty('--awa-drift')
    root.style.cursor = ''
    takeOffHat?.()
    for (const el of [groundGrip, ...shelves.map(shelf => shelf.grip), ...handles.values()]) el.remove()
    for (const canvas of canvases) {
      canvas.style.opacity = '0'
      setTimeout(() => canvas.remove(), 800)
    }
  }
}
