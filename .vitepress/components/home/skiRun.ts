// 「滑雪大逃亡」的规则部分：只算位置和碰撞，不碰画面，方便单独跑测试。
// 坐标单位是游戏里的像素，y 向下；雪人一直往右滑，身后追着一墙广告弹窗。
// 地形是大起大落的雪山：每隔一段有一道断崖，冲出去能翻好几圈；半空有云可以踩，有老鹰可以搭。

/** 普通的；摇一摇，会蹦；悬浮窗，飘在头顶，跳起来才会撞上；开屏，很高，倒数完自己关掉。 */
export type PopupKind = 'plain' | 'shake' | 'float' | 'splash'

export interface Popup {
  kind: PopupKind
  x: number
  w: number
  h: number
  label: number
  lift: number // 离雪面多高
  left: number // 开屏还剩几秒
  state: 'up' | 'flat' | 'gone' | 'shut' // 立着、被踩扁、被撞飞、自己关了
  t: number // 改变状态后过了多久
}

export interface Leaf {
  x: number
  y: number
  taken: boolean
}

/** 断崖：雪檐从 from 伸到 lip，底下的山坡从 from 就开始往下掉，掉 drop 那么深，到 from + width 才缓下来。 */
export interface Cliff {
  from: number
  lip: number
  drop: number
  width: number
  lift: number // 崖边比原来的坡抬高多少，让雪檐是平的
}

/** 半空中能踩着滑的东西：几根电线杆之间的电线，或者一朵云。 */
export interface Ledge {
  kind: 'wire' | 'cloud'
  x: number
  end: number
  tops: number[] // 电线是每根杆子挂线的高度；云只有一个高度
}

export interface Eagle {
  x: number
  y: number
  taken: boolean
}

export interface Sign {
  x: number
  kind: 'cliff' | 'eagle'
}

export type RunEventType =
  'jump' | 'land' | 'block' | 'smash' | 'leaf' | 'flip' | 'leap' | 'wire' | 'cloud' | 'grind' | 'eagle' | 'shield' | 'save' | 'clear' | 'crash' | 'over'

export interface RunEvent {
  type: RunEventType
  gain: number // 加了多少分
  count: number // 空翻了几圈
  x: number
  y: number
}

const GRAVITY = 1650
const FLOAT = 1200 // 空中按住时飘得久一点，够多翻一圈
const JUMP = 640
const SPIN = 9.2 // 空翻角速度（弧度/秒）
const LAND_TOLERANCE = 1.05
const COMBO_TIME = 2.8 // 秒；这么久没有新动作，连击就断
const SPAN = 260 // 两根电线杆的间距
const SAG = 15
const RIDE = 5.4 // 老鹰能带多少秒
const EAVE = 340 // 雪檐多长
export const SHIELD_COST = 15 // 攒够这么多枫叶换一层护盾
const TAU = Math.PI * 2

const wrap = (angle: number) => angle - TAU * Math.round(angle / TAU)
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
/** 没有断崖时的山坡：总体向下，叠几层起伏。 */
const rolling = (x: number) => x * 0.27 + 96 * Math.sin(x / 520) + 36 * Math.sin(x / 233 + 1) + 5 * Math.sin(x / 61)

export function ledgeAt({ kind, x, end, tops }: Ledge, at: number) {
  if (kind === 'cloud') return tops[0] + 12 * ease((at - x) / (end - x) / 0.5 - 0.5) // 两团叠在一起，后一团低一点
  const span = Math.max(0, Math.min(tops.length - 1.0001, (at - x) / SPAN))
  const i = Math.floor(span)
  const t = span - i
  return tops[i] + (tops[i + 1] - tops[i]) * t + SAG * 4 * t * (1 - t)
}
const ledgeSlope = (ledge: Ledge, x: number) => (ledgeAt(ledge, x + 4) - ledgeAt(ledge, x - 4)) / 8

export function createRun(random: () => number = Math.random) {
  const run = {
    x: 0,
    y: 0,
    speed: 420,
    vy: 0,
    angle: 0,
    air: false,
    airTime: 0,
    spun: 0, // 这一跳已经翻了多少
    boost: 0, // 剩余加速时间，期间会把弹窗撞飞
    tumble: 0, // 剩余摔倒时间
    ledge: undefined as Ledge | undefined, // 正踩着哪段电线或哪朵云
    grind: 0, // 在上面滑了多远
    eagle: 0, // 老鹰还能带几秒
    shield: false,
    charge: 0, // 离下一层护盾攒了几片枫叶
    combo: 0,
    comboLeft: 0,
    points: 0,
    chaser: -620, // 弹窗墙的前沿
    time: 0,
    blocked: 0,
    leaves: 0,
    flips: 0,
    flown: 0, // 一共飞了多远
    over: false,
    popups: [] as Popup[],
    leafItems: [] as Leaf[],
    cliffs: [] as Cliff[],
    ledges: [] as Ledge[],
    eagles: [] as Eagle[],
    signs: [] as Sign[],
    closers: [] as Leaf[], // 「×」：吃到就把眼前的弹窗全关掉
    nextAt: 1100,
    nextCliff: 1700,
    nextEagle: 5200,
    nextCloser: 9000,
    events: [] as RunEvent[]
  }

  // —— 地形 ——

  let sunk = 0 // 已经滑过去、不再保留的断崖一共掉了多深

  function ground(x: number) {
    let y = rolling(x) + sunk
    for (const cliff of run.cliffs) y += cliff.drop * ease((x - cliff.from) / cliff.width)
    return y
  }
  const eave = (x: number) => run.cliffs.find(cliff => x >= cliff.from && x <= cliff.lip)
  /** 站得住的那一面：有雪檐时是雪檐，否则是山坡。 */
  function surface(x: number) {
    const cliff = eave(x)
    if (!cliff) return ground(x)
    const out = (x - cliff.from) / (cliff.lip - cliff.from)
    return ground(x) - cliff.drop * ease((x - cliff.from) / cliff.width) - cliff.lift * out * out
  }
  function slopeAt(x: number) {
    const cliff = eave(x)
    const a = cliff ? Math.max(cliff.from, x - 4) : x - 4
    const b = cliff ? Math.min(cliff.lip, x + 4) : x + 4
    return (surface(b) - surface(a)) / Math.max(1, b - a)
  }

  run.y = surface(0)
  run.angle = slopeAt(0)

  const metres = () => Math.floor(run.x / 40)
  const times = () => Math.min(5, 1 + Math.floor(run.combo / 3))

  function emit(type: RunEventType, gain = 0, count = 0) {
    run.points += gain
    run.events.push({ type, gain, count, x: run.x, y: run.y })
  }

  /** 一个得分动作：接在连击里，动作越多倍率越高。 */
  function trick(type: RunEventType, worth: number, count = 0) {
    run.combo++
    run.comboLeft = COMBO_TIME
    emit(type, worth * times(), count)
  }

  // —— 前面有什么 ——

  function popup(kind: PopupKind, x: number, tall = false) {
    const [w, h] = { plain: tall ? [62, 74] : [78, 48], shake: [70, 54], float: [74, 44], splash: [84, 122] }[kind]
    run.popups.push({ kind, x, w, h, label: Math.floor(random() * 6), lift: kind === 'float' ? 68 : 0, left: 0.7 + random() * 1.5, state: 'up', t: 0 })
  }
  const leaf = (x: number, y: number) => run.leafItems.push({ x, y, taken: false })
  const row = (x: number, count: number, gap: number, y: (x: number) => number) => {
    for (let i = 0; i < count; i++) leaf(x + i * gap, y(x + i * gap))
  }
  /** 弹窗上方一道弧形的枫叶，顺着起跳就能吃到。 */
  const arc = (x: number, high = 150) => {
    for (let i = -2; i <= 2; i++) leaf(x + i * 52, surface(x + i * 52) - high + i * i * 14)
  }

  function clouds(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const cloud: Ledge = { kind: 'cloud', x, end: x + 330 + random() * 110, tops: [y] }
      run.ledges.push(cloud)
      row(x + 60, 6, 42, at => ledgeAt(cloud, at) - 32)
      x = cloud.end + 180 + random() * 40
      y += 180 + random() * 30
    }
  }

  /** 找一处平缓的坡伸出雪檐，返回这道断崖占到哪里。 */
  function cliff(start: number) {
    let lip = start + EAVE + 60
    for (let x = lip; x < start + 1900; x += 20) if (rolling(x + 4) - rolling(x - 60) < rolling(lip + 4) - rolling(lip - 60)) lip = x
    const drop = 840 + random() * 440
    const width = EAVE + drop * 0.8
    const lift = Math.max(12, ((rolling(lip + 4) - rolling(lip - 60)) / 64 + 0.05) * EAVE * 0.5)
    run.cliffs.push({ from: lip - EAVE, lip, drop, width, lift })
    run.signs.push({ x: lip - EAVE - 130, kind: 'cliff' })
    row(lip - 230, 5, 46, x => surface(x) - 34)
    // 在崖边起跳就够得到第一朵云；直接滑出去会从底下掉过去
    if (run.nextCliff < 2000 || random() < 0.65) clouds(lip + 330, surface(lip) + 170, 2 + Math.floor(random() * 2))
    else for (let i = 0; i < 5; i++) leaf(lip + 150 + i * 62, surface(lip) - 40 + (i * i + i) * 22)
    return lip - EAVE + width
  }

  function eagle(x: number) {
    run.signs.push({ x: x - 420, kind: 'eagle' })
    run.eagles.push({ x, y: surface(x) - 158, taken: false })
    row(x + 520, 24, 112, at => surface(at) - 320 - 95 * Math.sin((at - x) / 250))
    clouds(x + 3500, surface(x + 3500) - 300, 2)
  }

  function string(x: number, hard: number) {
    const spans = 3 + Math.floor(random() * 3)
    // 第一根矮一点，正常起跳就够得着
    const tops = Array.from({ length: spans + 1 }, (_, i) => surface(x + i * SPAN) - (i ? (i > 1 ? 122 : 110) : 80))
    const wire: Ledge = { kind: 'wire', x, end: x + spans * SPAN, tops }
    run.ledges.push(wire)
    for (let i = 1; i < spans; i++) {
      popup('plain', x + (i + 0.5) * SPAN, random() < hard)
      if (random() < 0.7) row(x + (i + 0.3) * SPAN, 3, 52, at => ledgeAt(wire, at) - 36)
    }
    return spans * SPAN
  }

  function populate() {
    while (run.nextAt < run.x + 3200) {
      const x = run.nextAt
      const hard = Math.min(1, x / 45000)
      const dice = random()
      let length = 0
      if (x > run.nextCliff) {
        const end = cliff(x)
        // 时不时连着两道
        run.nextCliff = random() < 0.35 ? end : end + 2200 + random() * 2600
        run.nextAt = end + 160
        continue
      }
      if (x > run.nextEagle) {
        eagle(x + 200)
        run.nextEagle = x + 9000 + random() * 4000
        run.nextCliff = Math.max(run.nextCliff, x + 4900) // 飞的这一段底下别再有断崖
        length = 200
      } else if (x > run.nextCloser) {
        run.nextCloser = x + 7500 + random() * 4000
        popup('plain', x)
        run.closers.push({ x, y: surface(x) - 158, taken: false })
      } else if (x > 4200 && dice < 0.17) length = string(x, hard)
      else if (x > 4200 && dice < 0.31) {
        popup('shake', x)
        if (random() < 0.4) arc(x, 160)
      } else if (x > 6000 && dice < 0.41) popup('splash', x)
      else if (x > 8000 && dice < 0.52) {
        popup('float', x)
        row(x - 46, 4, 46, at => surface(at) - 30)
      } else if (dice < 0.88) {
        const tall = random() < 0.25 + hard * 0.25
        popup('plain', x, tall)
        if (random() < hard * 0.45) popup('plain', x + 96, tall) // 后面会出现连着两个的
        if (random() < 0.55) arc(x)
      } else row(x, 5, 46, at => surface(at) - 34)
      run.nextAt += length + 560 - hard * 130 + random() * 420
    }
    const behind = run.x - 1400
    run.popups = run.popups.filter(item => item.x > behind)
    run.signs = run.signs.filter(item => item.x > behind)
    run.leafItems = run.leafItems.filter(item => !item.taken && item.x > behind)
    run.closers = run.closers.filter(item => !item.taken && item.x > behind)
    run.eagles = run.eagles.filter(item => !item.taken && item.x > behind)
    run.ledges = run.ledges.filter(ledge => ledge.end > behind)
    while (run.cliffs.length && run.cliffs[0].from + run.cliffs[0].width < behind) sunk += run.cliffs.shift()!.drop
  }

  // —— 动作 ——

  function crash() {
    run.tumble = 0.95
    run.speed = Math.min(run.speed, 190)
    run.boost = 0
    run.combo = 0
    emit('crash')
  }

  function takeOff(vy: number) {
    run.vy = vy
    run.air = true
    run.airTime = run.spun = 0
  }

  function leaveLedge() {
    if (!run.ledge) return
    run.ledge = undefined
    if (run.grind > 60) emit('grind', Math.round(run.grind / 20) * times())
  }

  /** 按下的一瞬间。返回是否起跳了。 */
  function press() {
    if (run.over || run.air || run.eagle > 0) return false
    if (run.tumble > 0) {
      run.tumble = Math.max(0, run.tumble - 0.22) // 连点能快点爬起来
      return false
    }
    const slope = run.ledge ? ledgeSlope(run.ledge, run.x) : slopeAt(run.x)
    leaveLedge()
    takeOff(slope * run.speed - JUMP)
    emit('jump')
    return true
  }

  /** 落到坡上、电线上或云上时，算这一跳翻了几圈。 */
  function turned(off: number) {
    const turns = Math.round((run.spun + off) / TAU)
    if (turns <= 0) return false
    run.flips += turns
    run.boost = Math.max(run.boost, 1.3 + turns * 0.7)
    trick('flip', 30 * turns + 20 * turns * (turns - 1), turns) // 一口气翻得越多越值钱
    return true
  }

  function land(slope: number) {
    run.air = false
    const off = wrap(run.angle - Math.atan(slope))
    run.angle = Math.atan(slope)
    if (Math.abs(off) > LAND_TOLERANCE) return crash()
    if (!turned(off)) emit('land')
  }

  function catchLedge(before: { x: number; y: number }) {
    for (const ledge of run.ledges) {
      if (run.x < ledge.x || run.x > ledge.end - 30) continue
      const y = ledgeAt(ledge, run.x)
      const slope = ledgeSlope(ledge, run.x)
      if (before.y > ledgeAt(ledge, before.x) + 7 || run.y < y || run.vy < slope * run.speed) continue
      const off = wrap(run.angle - Math.atan(slope))
      if (Math.abs(off) > LAND_TOLERANCE) continue // 没站稳，穿过去接着掉
      run.ledge = ledge
      run.air = false
      run.grind = 0
      run.y = y
      run.angle = Math.atan(slope)
      turned(off)
      trick(ledge.kind, ledge.kind === 'cloud' ? 20 : 10)
      return
    }
  }

  /** 撞上弹窗。有护盾就替他挡一次。 */
  function bump(item: Popup) {
    item.state = 'gone'
    if (run.shield) {
      run.shield = false
      run.blocked++
      trick('save', 25)
      return
    }
    run.air = false
    run.y = surface(run.x)
    crash()
  }

  function meet(item: Popup, slope: number, dt: number) {
    if (item.state !== 'up') {
      item.t += dt
      return
    }
    const ahead = item.x - run.x
    if (item.kind === 'shake') item.lift = ahead < 1200 ? Math.abs(Math.sin(run.time * 5.2 + item.label)) * 34 : 0
    if (item.kind === 'splash' && ahead < 900 && (item.left -= dt) <= 0) {
      item.state = 'shut'
      return
    }
    if (Math.abs(ahead) > item.w / 2 + 12) return
    const base = surface(item.x) - item.lift
    const top = base - item.h
    if (run.y < top - 4 || run.y - 58 > base) return // 从上面飞过去，或者从底下钻过去
    if (run.boost > 0 || run.eagle > 0) {
      item.state = 'gone'
      run.blocked++
      trick('smash', 15)
    } else if (run.air && run.vy > slope * run.speed && run.y < top + 34) {
      // 从上往下踩到：弹窗关掉，人弹起来
      item.state = 'flat'
      run.blocked++
      run.vy = slope * run.speed - JUMP * 0.78
      run.airTime = 0
      trick('block', 25)
    } else if (run.tumble <= 0 && !run.ledge) bump(item)
  }

  // —— 每一步 ——

  /** 老鹰抓着飞：按住往上，松开往下滑翔。 */
  function soar(dt: number, holding: boolean) {
    run.eagle -= dt
    run.flown += run.speed * dt
    run.comboLeft = COMBO_TIME
    const floor = surface(run.x)
    const high = floor - run.y
    const aim = slopeAt(run.x) * run.speed + (holding ? (high > 640 ? 0 : -340) : 240)
    run.vy += (aim - run.vy) * Math.min(1, dt * 5)
    run.y += run.vy * dt
    run.angle += (Math.atan2(run.vy, run.speed) * 0.5 - run.angle) * Math.min(1, dt * 6)
    if (run.y >= floor) {
      run.y = floor
      run.eagle = run.spun = 0
      land(slopeAt(run.x))
    } else if (run.eagle <= 0) {
      run.eagle = 0
      takeOff(Math.min(run.vy, 0) - 320) // 松爪时往上抛一下，正好接个空翻
    }
  }

  function slide(slope: number, dt: number) {
    const { ledge } = run
    if (ledge) {
      run.grind += run.speed * dt
      run.comboLeft = COMBO_TIME
      run.y = ledgeAt(ledge, run.x)
      run.angle = Math.atan(ledgeSlope(ledge, run.x))
      if (run.x < ledge.end) return
      leaveLedge()
      return takeOff(ledgeSlope(ledge, ledge.end - 8) * run.speed - (ledge.kind === 'wire' ? 120 : 0))
    }
    const floor = surface(run.x)
    // 冲出雪檐：脚下突然空了
    if (floor - run.y > 60) {
      takeOff(slope * run.speed)
      return run.tumble > 0 ? undefined : trick('leap', 10)
    }
    run.y = floor
    run.angle = Math.atan(slopeAt(run.x))
  }

  function fly(before: { x: number; y: number }, dt: number, holding: boolean) {
    run.airTime += dt
    run.flown += run.speed * dt
    run.vy += (holding ? FLOAT : GRAVITY) * dt
    run.y += run.vy * dt
    if (holding && run.airTime > 0.14) {
      run.angle -= SPIN * dt
      run.spun += SPIN * dt
    } else {
      // 松手后自己往坡面摆正，差一点点也能落稳
      run.angle -= wrap(run.angle - Math.atan(slopeAt(run.x))) * Math.min(1, dt * 3.2)
    }
    catchLedge(before)
    if (!run.air) return
    const floor = surface(run.x)
    if (run.y < floor) return
    run.y = floor
    land(slopeAt(run.x))
  }

  function step(dt: number, holding: boolean) {
    if (run.over) return
    run.time += dt
    run.boost = Math.max(0, run.boost - dt)
    if (run.combo && (run.comboLeft -= dt) <= 0) run.combo = 0

    const slope = slopeAt(run.x)
    const pace = 450 + Math.min(170, run.time * 1.5)
    if (run.tumble > 0) {
      run.tumble = Math.max(0, run.tumble - dt)
      run.speed += (170 - run.speed) * Math.min(1, dt * 4)
    } else {
      const target = run.eagle > 0 ? pace + 200 : pace + Math.min(1, slope) * 180 + (run.boost > 0 ? 230 : 0) + (run.ledge ? 70 : 0)
      run.speed += (target - run.speed) * Math.min(1, dt * (run.air ? 0.4 : 1.8))
    }
    const before = { x: run.x, y: run.y }
    run.x += run.speed * dt
    if (run.eagle > 0) soar(dt, holding)
    else if (run.air) fly(before, dt, holding)
    else slide(slope, dt)

    for (const item of run.popups) meet(item, slope, dt)

    const reach = (item: Leaf, far: number) => !item.taken && Math.hypot(item.x - run.x, item.y - (run.y - 30)) < far && (item.taken = true)
    const wide = run.eagle > 0 ? 74 : 46 // 飞的时候翅膀也能捞
    for (const item of run.leafItems) {
      if (!reach(item, wide)) continue
      run.leaves++
      emit('leaf', 3 * times())
      if (!run.shield && ++run.charge >= SHIELD_COST) {
        run.charge = 0
        run.shield = true
        emit('shield')
      }
    }
    for (const item of run.eagles) {
      if (item.x - run.x < 900) item.x += 170 * dt // 边飞边等人
      item.y += (surface(item.x) - 158 - item.y) * Math.min(1, dt * 5)
      if (run.tumble > 0 || run.eagle > 0 || !reach(item, 62)) continue
      leaveLedge()
      run.air = false
      run.eagle = RIDE
      run.angle = wrap(run.angle)
      run.vy = -260
      trick('eagle', 40)
    }
    for (const item of run.closers) {
      if (!reach(item, 54)) continue
      for (const near of run.popups) {
        if (near.state !== 'up' || near.x < run.x - 200 || near.x > run.x + 1500) continue
        near.state = 'shut'
        run.blocked++
      }
      run.chaser -= 420
      trick('clear', 60)
    }

    // 弹窗墙：越来越快，但不会被甩得太远
    const chase = 440 + Math.min(275, run.time * 2.5)
    run.chaser = Math.max(run.chaser + chase * dt, run.x - 1150)
    if (run.chaser > run.x - 26) {
      if (run.eagle > 0 || run.air)
        run.chaser = run.x - 27 // 人在半空，弹窗够不着
      else {
        leaveLedge()
        run.over = true
        emit('over')
      }
    }
    populate()
  }

  populate()
  return { state: run, press, step, metres, times, ground, surface, slopeAt, score: () => metres() + run.points }
}
