// 「滑雪大逃亡」的规则部分：只算位置和碰撞，不碰画面，方便单独跑测试。
// 坐标单位是游戏里的像素，y 向下；雪人一直往右滑，身后追着一墙广告弹窗。

export interface Popup {
  x: number
  w: number
  h: number
  label: number
  state: 'up' | 'flat' | 'gone' // 立着、被踩扁、被撞飞
  t: number // 改变状态后过了多久
}

export interface Leaf {
  x: number
  y: number
  taken: boolean
}

export type RunEvent = 'jump' | 'land' | 'block' | 'smash' | 'leaf' | 'flip' | 'crash' | 'over'

const GRAVITY = 1650
const FLOAT = 1250 // 空中按住时飘得久一点，够翻一圈
const JUMP = 640
const SPIN = 7.6 // 空翻角速度（弧度/秒）
const LAND_TOLERANCE = 1.05
const TAU = Math.PI * 2

/** 雪坡高度：总体向下，叠几层起伏。 */
export const ground = (x: number) => x * 0.3 + 44 * Math.sin(x / 330) + 22 * Math.sin(x / 141 + 1) + 6 * Math.sin(x / 57)
export const slopeAt = (x: number) => (ground(x + 4) - ground(x - 4)) / 8

const wrap = (angle: number) => angle - TAU * Math.round(angle / TAU)

export function createRun(random: () => number = Math.random) {
  const run = {
    x: 0,
    y: ground(0),
    speed: 420,
    vy: 0,
    angle: slopeAt(0),
    air: false,
    airTime: 0,
    spun: 0, // 这一跳已经翻了多少
    boost: 0, // 剩余加速时间，期间会把弹窗撞飞
    tumble: 0, // 剩余摔倒时间
    chaser: -620, // 弹窗墙的前沿
    time: 0,
    blocked: 0,
    leaves: 0,
    flips: 0,
    over: false,
    popups: [] as Popup[],
    leafItems: [] as Leaf[],
    nextAt: 1100,
    events: [] as RunEvent[]
  }

  const metres = () => Math.floor(run.x / 40)

  function populate() {
    while (run.nextAt < run.x + 2200) {
      const x = run.nextAt
      const hard = Math.min(1, x / 45000)
      const tall = random() < 0.25 + hard * 0.25
      const add = (at: number) => run.popups.push({ x: at, w: tall ? 62 : 78, h: tall ? 74 : 48, label: Math.floor(random() * 6), state: 'up', t: 0 })
      if (random() < 0.8) {
        add(x)
        if (random() < hard * 0.45) add(x + 96) // 后面会出现连着两个的
        // 弹窗上方一道弧形的枫叶，顺着起跳就能吃到
        if (random() < 0.55) for (let i = -2; i <= 2; i++) run.leafItems.push({ x: x + i * 52, y: ground(x + i * 52) - 150 + i * i * 14, taken: false })
      } else for (let i = 0; i < 5; i++) run.leafItems.push({ x: x + i * 46, y: ground(x + i * 46) - 34, taken: false })
      run.nextAt += 560 - hard * 130 + random() * 420
    }
    run.popups = run.popups.filter(popup => popup.x > run.x - 1400)
    run.leafItems = run.leafItems.filter(leaf => !leaf.taken && leaf.x > run.x - 1000)
  }

  function crash() {
    run.tumble = 0.95
    run.speed = Math.min(run.speed, 190)
    run.boost = 0
    run.events.push('crash')
  }

  /** 按下的一瞬间。返回是否起跳了。 */
  function press() {
    if (run.over || run.air) return false
    if (run.tumble > 0) {
      run.tumble = Math.max(0, run.tumble - 0.22) // 连点能快点爬起来
      return false
    }
    const slope = slopeAt(run.x)
    run.vy = slope * run.speed - JUMP
    run.air = true
    run.airTime = run.spun = 0
    run.events.push('jump')
    return true
  }

  function land(slope: number) {
    run.air = false
    const off = wrap(run.angle - Math.atan(slope))
    const turns = Math.round((run.spun + off) / TAU)
    run.angle = Math.atan(slope)
    if (Math.abs(off) > LAND_TOLERANCE) return crash()
    if (turns > 0) {
      run.flips += turns
      run.boost = Math.max(run.boost, 1.3 + turns * 0.7)
      run.events.push('flip')
    } else run.events.push('land')
  }

  function step(dt: number, holding: boolean) {
    if (run.over) return
    run.time += dt
    run.boost = Math.max(0, run.boost - dt)

    const slope = slopeAt(run.x)
    const pace = 440 + Math.min(170, run.time * 1.5)
    if (run.tumble > 0) {
      run.tumble = Math.max(0, run.tumble - dt)
      run.speed += (170 - run.speed) * Math.min(1, dt * 4)
    } else {
      const target = pace + slope * 170 + (run.boost > 0 ? 230 : 0)
      run.speed += (target - run.speed) * Math.min(1, dt * (run.air ? 0.4 : 1.8))
    }
    run.x += run.speed * dt

    if (run.air) {
      run.airTime += dt
      run.vy += (holding ? FLOAT : GRAVITY) * dt
      run.y += run.vy * dt
      if (holding && run.airTime > 0.14) {
        run.angle -= SPIN * dt
        run.spun += SPIN * dt
      } else {
        // 松手后自己往坡面摆正，差一点点也能落稳
        run.angle -= wrap(run.angle - Math.atan(slopeAt(run.x))) * Math.min(1, dt * 3.2)
      }
      const floor = ground(run.x)
      if (run.y >= floor) {
        run.y = floor
        land(slopeAt(run.x))
      }
    } else {
      run.y = ground(run.x)
      run.angle = Math.atan(slopeAt(run.x))
    }

    for (const popup of run.popups) {
      if (popup.state !== 'up') {
        popup.t += dt
        continue
      }
      if (Math.abs(popup.x - run.x) > popup.w / 2 + 12) continue
      const top = ground(popup.x) - popup.h
      if (run.y < top - 4) continue // 从上面飞过去了
      if (run.boost > 0) {
        popup.state = 'gone'
        run.blocked++
        run.events.push('smash')
      } else if (run.air && run.vy > slope * run.speed && run.y < top + 34) {
        // 从上往下踩到：弹窗关掉，人弹起来
        popup.state = 'flat'
        run.blocked++
        run.vy = slope * run.speed - JUMP * 0.78
        run.airTime = 0
        run.events.push('block')
      } else if (run.tumble <= 0) {
        popup.state = 'gone'
        run.air = false
        run.y = ground(run.x)
        crash()
      }
    }

    for (const leaf of run.leafItems) {
      if (leaf.taken || Math.hypot(leaf.x - run.x, leaf.y - (run.y - 30)) > 44) continue
      leaf.taken = true
      run.leaves++
      run.events.push('leaf')
    }

    // 弹窗墙：越来越快，但不会被甩得太远
    const chase = 425 + Math.min(260, run.time * 2.1)
    run.chaser = Math.max(run.chaser + chase * dt, run.x - 860)
    if (run.chaser > run.x - 26) {
      run.over = true
      run.events.push('over')
    }
    populate()
  }

  populate()
  return { state: run, press, step, metres, score: () => metres() + run.blocked * 25 + run.flips * 20 + run.leaves * 5 }
}
