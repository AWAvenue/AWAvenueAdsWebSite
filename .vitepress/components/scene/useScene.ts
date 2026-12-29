import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { useData } from 'vitepress'
import { createScene } from './engine.js'

export type Scene = NonNullable<ReturnType<typeof createScene>>
type Layers = Record<'sky' | 'mask' | 'fore' | 'sway', string>

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })

/**
 * 把场景接到页面上：加载图层、跟随滚动与指针、离开视野就停、切换深浅色、卸载时释放。
 * 图层没到或浏览器没有 WebGL 时，画布保持透明，露出 CSS 里的底色。
 */
export function useScene(setup: {
  canvas: Ref<HTMLCanvasElement | undefined>
  area: Ref<HTMLElement | undefined>
  layers: Layers
  options: () => Record<string, unknown>
  progress: () => number // 镜头走到哪了，0–1
  lazy?: boolean // 快滚到时才加载
  ready?: (scene: Scene) => void
}) {
  const { isDark } = useData()
  const cleanups: Array<() => void> = []
  let scene: Scene | null = null
  let gone = false
  let seen = false

  const listen = (target: EventTarget, type: string, run: (event: any) => void) => {
    target.addEventListener(type, run, { passive: true })
    cleanups.push(() => target.removeEventListener(type, run))
  }
  const run = () => (seen && !document.hidden ? scene?.start() : scene?.stop())
  const scroll = () => scene?.scroll(Math.max(0, Math.min(1, setup.progress())))

  async function begin() {
    const canvas = setup.canvas.value
    const area = setup.area.value
    if (!canvas || !area) return
    const { sky, mask, fore, sway } = setup.layers
    const images = await Promise.all([sky, mask, fore, sway].map(loadImage)).catch(() => null)
    if (!images || gone) return

    const create = () => {
      try {
        scene = createScene(canvas, { sky: images[0], mask: images[1], fore: images[2], sway: images[3] }, { day: !isDark.value, ...setup.options() })
      } catch (error) {
        console.warn('[scene]', error)
      }
      if (!scene) return
      canvas.classList.add('ready')
      scroll()
      run()
      setup.ready?.(scene)
    }
    create()
    if (!scene) return

    const local = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      return [event.clientX - box.left, event.clientY - box.top] as const
    }
    listen(window, 'scroll', scroll)
    listen(window, 'resize', () => scene?.resize())
    listen(document, 'visibilitychange', run)
    listen(area, 'pointermove', event => event.pointerType !== 'touch' && scene?.pointer(...local(event)))
    listen(area, 'pointerleave', () => scene?.leave())
    listen(area, 'click', event => !event.target.closest('a, button') && scene?.tap(...local(event)))
    // 显存被系统收走时停下，还回来后重建
    const lost = (event: Event) => {
      event.preventDefault()
      scene?.stop()
    }
    canvas.addEventListener('webglcontextlost', lost)
    cleanups.push(() => canvas.removeEventListener('webglcontextlost', lost))
    listen(canvas, 'webglcontextrestored', create)

    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      run()
    })
    watcher.observe(canvas)
    cleanups.push(() => watcher.disconnect())
  }

  watch(isDark, dark => scene?.setDay(!dark))

  onMounted(() => {
    if (!setup.lazy) {
      begin()
      return
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        begin()
      },
      { rootMargin: '900px' }
    )
    near.observe(setup.canvas.value!)
    cleanups.push(() => near.disconnect())
  })

  onBeforeUnmount(() => {
    gone = true
    for (const run of cleanups) run()
    scene?.destroy()
    scene = null
  })
}
