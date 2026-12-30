import { onBeforeUnmount, watch } from 'vue'
import { useData } from 'vitepress'

// 深浅色：默认深色，不看系统设置；访客自己切过浅色才记住浅色。
// VitePress 自带的开关会把“和系统一样”存成跟随系统，所以在 config.mts 里关掉，改用这里。

const KEY = 'vitepress-theme-appearance' // 沿用旧键名，之前手动选过浅色的访客不用重选
export const night = '#101418'
const paper = '#f8f7f5'

/** 放进每页 <head> 最前面，首次绘制前执行。 */
export const earlyScript = `(()=>{let light;try{light=localStorage.getItem('${KEY}')==='light'}catch{}document.documentElement.classList.toggle('dark',!light)})()`

/** 主题的 setup：接上 useData() 的 isDark，切换时改类名、地址栏颜色并记住。 */
export function keepAppearance() {
  if (import.meta.env.SSR) return
  const { isDark } = useData()
  const root = document.documentElement
  const tint = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark.value ? night : paper)
  // 在另一个标签页里切换时跟着变
  const follow = (event: StorageEvent) => {
    if (event.key === KEY) isDark.value = event.newValue !== 'light'
  }

  isDark.value = root.classList.contains('dark')
  tint()
  watch(
    isDark,
    dark => {
      root.classList.toggle('dark', dark)
      tint()
      try {
        localStorage.setItem(KEY, dark ? 'dark' : 'light')
      } catch {}
    },
    { flush: 'sync' }
  )
  addEventListener('storage', follow)
  onBeforeUnmount(() => removeEventListener('storage', follow))
}
