<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import VPNavBarSearch from 'vitepress/dist/client/theme-default/components/VPNavBarSearch.vue'
import { LEAF, VEINS } from '../shared/leaf'
import { locales, useLocale } from '../shared/locale'
import { copies } from './copy'
import ProgressWire from './ProgressWire.vue'

// 替换默认主题的 VPNav（在 config.mts 里用别名接上）。
type NavItem = { text: string; link: string; activeMatch?: string }

const { theme, page, frontmatter, isDark } = useData()
const { locale, key, path } = useLocale()
const route = useRoute()
const copy = computed(() => copies[key.value])
const nav = computed(() => (theme.value.nav ?? []) as NavItem[])
const isActive = (item: NavItem) => !!item.activeMatch && new RegExp(item.activeMatch).test(page.value.relativePath)

// 首页第一屏页首透明，压在画面上；滚过去才有底色
const scrolled = ref(false)
const over = computed(() => frontmatter.value.layout === 'home' && !scrolled.value)
const onScroll = () => (scrolled.value = scrollY > innerHeight * 0.55)

// 语言菜单：同一页的另外两种语言
const menu = ref<HTMLElement>()
const open = ref(false)
const languages = computed(() => {
  const inside = page.value.isNotFound ? '' : page.value.relativePath.replace(/^(en|zh_TW)\//, '').replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')
  return locales.map(item => ({ ...item, link: `${item.prefix}/${inside}` }))
})
const onOutside = (event: Event) => {
  if (!menu.value?.contains(event.target as Node)) open.value = false
}
const onKey = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !open.value) return
  open.value = false
  menu.value?.querySelector('button')?.focus()
}

watch(
  () => route.path,
  () => {
    open.value = false
    requestAnimationFrame(onScroll)
  }
)

// 手机浏览器地址栏跟着纸色或夜色走
const tint = () => document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', isDark.value ? '#101418' : '#f8f7f5'))
watch(isDark, tint)

onMounted(() => {
  tint()
  onScroll()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('pointerdown', onOutside)
  addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('pointerdown', onOutside)
  removeEventListener('keydown', onKey)
})
</script>

<template>
  <header class="site-header" :class="{ over }">
    <div class="inner">
      <a class="brand" :href="path('/')">
        <span class="logo"><svg viewBox="0 0 100 100" aria-hidden="true"><path :d="LEAF + VEINS" /></svg></span>
        {{ copy.brand }}
      </a>
      <nav :aria-label="copy.nav">
        <a v-for="item in nav" :key="item.link" :href="item.link" :aria-current="isActive(item) ? 'page' : undefined">{{ item.text }}</a>
      </nav>
      <div class="tools">
        <div id="awa-season-switch"></div>
        <VPNavBarSearch />
        <button type="button" :aria-label="copy.theme" :title="copy.theme" @click="isDark = !isDark">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 22V5a2 2 0 0 0-2-2h-3M6 7a4 4 0 0 1 8 0zM10 10v2M6.5 10l-1 2M13.5 10l1 2" /></svg>
        </button>
        <div ref="menu" class="menu">
          <button type="button" class="lang" :aria-label="copy.language" :aria-expanded="open" aria-controls="awa-languages" @click="open = !open">{{ locale.short }}</button>
          <ul id="awa-languages" v-show="open">
            <li v-for="item in languages" :key="item.key">
              <a :href="item.link" :lang="item.lang" :hreflang="item.lang" :aria-current="item.key === key ? 'true' : undefined">{{ item.label }}</a>
            </li>
          </ul>
        </div>
        <a class="github" href="https://github.com/TG-Twilight/AWAvenue-Ads-Rule" aria-label="GitHub" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 19c-4 1.4-4-2.2-6-2.6M15 21.5v-3.4a3 3 0 0 0-.8-2.3c2.8-.3 5.8-1.4 5.8-6.2a4.8 4.8 0 0 0-1.3-3.3 4.5 4.5 0 0 0-.1-3.4s-1.1-.3-3.6 1.4a12.3 12.3 0 0 0-6.4 0C6.1 2.6 5 2.9 5 2.9a4.5 4.5 0 0 0-.1 3.4 4.8 4.8 0 0 0-1.3 3.3c0 4.8 2.9 5.9 5.7 6.2a3 3 0 0 0-.8 2.3v3.4"
            />
          </svg>
        </a>
      </div>
    </div>
    <ProgressWire class="wire" />
  </header>
</template>

<style scoped>
.site-header {
  position: fixed;
  inset: 0 0 auto;
  z-index: var(--vp-z-index-nav);
  height: var(--vp-nav-height);
  background-color: var(--awa-bg);
  color: var(--awa-ink);
  transition:
    background-color 0.4s,
    color 0.4s;
}

.site-header.over {
  background: none;
}

.dark .site-header.over {
  color: #f4f3f1;
}

.wire {
  transition: opacity 0.4s;
}

.over .wire {
  opacity: 0;
}

.inner {
  display: flex;
  align-items: center;
  gap: 32px;
  width: min(1360px, 100% - 48px);
  height: 100%;
  margin-inline: auto;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.logo {
  position: relative;
  display: block;
  width: 26px;
  height: 26px;
}

.logo > svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke: currentColor;
  stroke-width: 5.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

nav {
  display: flex;
  gap: 28px;
  margin-left: auto;
}

nav a {
  padding: 8px 0;
  color: inherit;
  opacity: 0.86;
  text-decoration: none;
  white-space: nowrap;
}

nav a:hover,
nav a[aria-current] {
  opacity: 1;
}

/* 用背景画线：外阴影在 1.5 倍这类屏幕上会从侧边漏出一条 */
nav a[aria-current] {
  background: linear-gradient(currentColor, currentColor) bottom / 100% 1px no-repeat;
}

.tools {
  display: flex;
  align-items: center;
  gap: 6px;
}

.tools > button,
.lang,
.github,
.tools :deep(.VPNavBarSearchButton) {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 0;
  border-radius: 3px;
  padding: 0;
  background: none;
  color: inherit;
  opacity: 0.86;
  text-decoration: none;
}

.tools > button:hover,
.lang:hover,
.github:hover,
.tools :deep(.VPNavBarSearchButton:hover) {
  background: var(--awa-wash);
  opacity: 1;
}

.tools svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* 默认主题的搜索按钮只留图标 */
.tools :deep(.VPNavBarSearch) {
  padding: 0;
}

.tools :deep(.VPNavBarSearchButton :is(.text, .keys)) {
  display: none;
}

.tools :deep(.VPNavBarSearchButton :is(.vpi-search, .search-icon)) {
  width: 19px;
  height: 19px;
  margin: 0;
  color: inherit;
}

.menu {
  position: relative;
}

.lang {
  width: auto;
  padding: 0 8px;
  font-size: 14px;
  white-space: nowrap;
}

.menu ul {
  position: absolute;
  top: 46px;
  right: 0;
  min-width: 136px;
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  padding: 6px 0;
  background: var(--awa-rise);
  color: var(--awa-ink);
}

.menu li a {
  display: block;
  padding: 8px 18px;
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
}

.menu li a:hover {
  background: var(--awa-wash);
}

.menu li a[aria-current] {
  box-shadow: inset 3px 0 0 var(--awa-cut);
  font-weight: 600;
}

@media (max-width: 760px) {
  .inner {
    gap: 12px;
    width: calc(100% - 40px);
  }

  /* 手机上四个栏目放到屏幕底部，拇指够得着 */
  nav {
    position: fixed;
    inset: auto 0 0;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
    margin: 0;
    border-top: 1px solid var(--awa-line);
    padding: 4px 8px calc(4px + env(safe-area-inset-bottom, 0px));
    background: var(--awa-bg);
    color: var(--awa-ink);
  }

  nav a {
    padding: 11px 0;
    text-align: center;
  }

  .tools {
    gap: 0;
    margin-left: auto;
    margin-right: -10px;
  }
}

@media (max-width: 420px) {
  .brand {
    gap: 8px;
    font-size: 15px;
  }

  .github {
    display: none !important;
  }
}
</style>
