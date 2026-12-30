<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { useLocale } from '../shared/locale'
import { copies } from './copy'

// 替换默认主题的 VPFooter（在 config.mts 里用别名接上）。文档页的上沿架一排电线，首页已有整幅页尾画面就不重复。
const { frontmatter } = useData()
const { key, path } = useLocale()
const copy = computed(() => copies[key.value])
const home = computed(() => frontmatter.value.layout === 'home')
const to = (link: string) => (link.startsWith('/') ? path(link) : link)
</script>

<template>
  <footer class="site-footer" :class="{ home }">
    <div v-if="!home" class="poles" aria-hidden="true">
      <img class="day" src="/pixel/wire.svg" alt="" loading="lazy" />
      <img class="night" src="/pixel/wire-night.svg" alt="" loading="lazy" />
    </div>
    <div class="awa-wrap">
      <div class="columns">
        <p>{{ copy.about }}</p>
        <div v-for="column in copy.columns" :key="column.title">
          <h3>{{ column.title }}</h3>
          <ul>
            <li v-for="item in column.links" :key="item.link">
              <a :href="to(item.link)">{{ item.text }}</a>
            </li>
          </ul>
        </div>
      </div>
      <p class="legal">
        <span>{{ copy.rules }} <a href="https://github.com/TG-Twilight/AWAvenue-Ads-Rule/blob/main/LICENSE">GPLv3</a></span>
        <span>{{ copy.docs }} <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></span>
        <span>© 2027 <a href="https://t.me/AWAvenue">秋风のとおり道</a> &amp; <a href="https://awads.cc/">秋风塬上</a></span>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  position: relative;
  z-index: 2;
  margin-top: 40px;
  border-top: 1px solid var(--awa-line);
}

.site-footer.home {
  margin-top: 0;
  border: 0;
}

.poles img {
  display: block;
  width: 100%;
  height: 80px;
  margin-top: -1px;
}

.night,
.dark .day {
  display: none !important;
}

.dark .night {
  display: block !important;
}

.columns {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1fr 1fr;
  gap: 32px;
  padding: 44px 0 36px;
}

.columns > p {
  max-width: 22em;
  color: var(--awa-soft);
}

h3 {
  margin-bottom: 10px;
  font-size: 16px;
}

li a {
  display: inline-block;
  padding: 4px 0;
  color: var(--awa-soft);
  text-decoration: none;
}

li a:hover {
  color: var(--awa-ink);
  text-decoration: underline;
}

.legal {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  border-top: 1px solid var(--awa-hair);
  padding: 20px 0 36px;
  color: var(--awa-soft);
  font-size: 14px;
}

.legal a {
  color: inherit;
}

.legal span:last-child {
  margin-left: auto;
}

@media (max-width: 760px) {
  .columns {
    grid-template-columns: 1fr 1fr;
  }

  .columns > :is(p, div:last-child) {
    grid-column: 1 / -1;
  }

  .columns > div:last-child ul {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 32px;
  }

  .legal span:last-child {
    margin-left: 0;
  }
}
</style>
