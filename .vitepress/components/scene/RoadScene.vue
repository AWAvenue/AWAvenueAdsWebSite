<script setup lang="ts">
import { ref } from 'vue'
import { useData } from 'vitepress'
import { useScene } from './useScene'
import sky from './layers/sky.webp'
import mask from './layers/mask.webp'
import fore from './layers/fore.webp'
import sway from './layers/sway.webp'

// 首屏：傍晚的乡间小路。往下滚镜头顺着电线杆降到路口；路灯就是深浅色开关。
defineProps<{ label: string; lampLabel: string }>()

const { isDark } = useData()
const stage = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const lamp = ref<HTMLButtonElement>()

useScene({
  canvas,
  area: stage,
  layers: { sky, mask, fore, sway },
  options: () => ({
    clear: true,
    y0: innerWidth < innerHeight ? 0.085 : undefined,
    onframe: ([x, y]: number[]) => {
      if (lamp.value) lamp.value.style.transform = `translate(${x}px, ${y}px)`
    }
  }),
  progress: () => scrollY / (stage.value!.offsetHeight - innerHeight)
})
</script>

<template>
  <section ref="stage" class="stage">
    <div class="sky">
      <canvas ref="canvas" role="img" :aria-label="label"></canvas>
      <button ref="lamp" class="lamp" type="button" :aria-label="lampLabel" :title="lampLabel" @click="isDark = !isDark"></button>
    </div>
    <slot />
  </section>
</template>

<style scoped>
.stage {
  position: relative;
  height: 196vh;
  height: 196svh;
}

/* 画面出来之前先铺一层同色的天空 */
.sky {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  background: linear-gradient(#eef1f6, #f6eef0 62%, var(--awa-bg));
}

.dark .sky {
  background: linear-gradient(#22405f, #54708f 40%, #a08ea3 58%, #1a222a 72%, var(--awa-bg));
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.6s;
  touch-action: pan-y;
}

canvas.ready {
  opacity: 1;
}

.lamp {
  position: absolute;
  left: 0;
  top: 0;
  width: 72px;
  height: 72px;
  margin: -30px 0 0 -36px;
  border-radius: 50%;
}
</style>
