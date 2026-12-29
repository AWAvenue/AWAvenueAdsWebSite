<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { calm, cssVar, fit, Wire } from '../shared/wire'

// 页首下沿的那根电线：红色一段是阅读进度，鼠标划过会弹。停稳后不再重画。
const canvas = ref<HTMLCanvasElement>()
const wire = new Wire(90)
const middle = 14
let surface: ReturnType<typeof fit> | undefined
let frame = 0
let last = 0
let pointerY: number | undefined

function draw() {
  if (!surface) return
  const { ctx, width, height } = surface
  const room = document.documentElement.scrollHeight - innerHeight
  const read = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0
  const trace = (from: number, offset: number) => {
    ctx.beginPath()
    for (let x = 0; x <= from; x += 5) ctx.lineTo(x, middle + offset + wire.at(x / width))
    ctx.stroke()
  }
  ctx.clearRect(0, 0, width, height)
  ctx.strokeStyle = cssVar('--awa-line')
  ctx.lineWidth = 1
  trace(width + 5, 0.5)
  ctx.strokeStyle = ctx.fillStyle = cssVar('--awa-cut')
  ctx.lineWidth = 2
  trace(read * width, 0)
  ctx.fillRect(read * width - 3, middle - 3 + wire.at(read), 6, 6)
}

function tick(now: number) {
  const moving = wire.step(Math.min(0.04, (now - last) / 1000), 330, 2.6)
  last = now
  draw()
  frame = moving ? requestAnimationFrame(tick) : 0
}

function wake() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function resize() {
  if (canvas.value) surface = fit(canvas.value)
  wake()
}

function onPointer(event: PointerEvent) {
  const y = event.clientY
  if (event.pointerType !== 'touch' && pointerY !== undefined && (pointerY - 64) * (y - 64) < 0 && !calm()) {
    wire.hit(event.clientX / innerWidth, Math.max(-11, Math.min(11, (y - pointerY) * 0.8)))
    wake()
  }
  pointerY = y
}

let themeWatcher: MutationObserver | undefined
let pageWatcher: ResizeObserver | undefined

onMounted(() => {
  resize()
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', resize)
  addEventListener('pointermove', onPointer, { passive: true })
  themeWatcher = new MutationObserver(wake)
  themeWatcher.observe(document.documentElement, { attributeFilter: ['class'] })
  pageWatcher = new ResizeObserver(wake) // 换页后页面高度变了，进度跟着变
  pageWatcher.observe(document.body)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  removeEventListener('scroll', wake)
  removeEventListener('resize', resize)
  removeEventListener('pointermove', onPointer)
  themeWatcher?.disconnect()
  pageWatcher?.disconnect()
})
</script>

<template>
  <canvas ref="canvas" class="progress" aria-hidden="true"></canvas>
</template>

<style scoped>
.progress {
  position: absolute;
  left: 0;
  top: 50px;
  width: 100%;
  height: 28px;
  pointer-events: none;
}
</style>
