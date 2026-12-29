<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const labels = computed(() => {
  if (lang.value.startsWith('en')) {
    return { nav: 'Project rankings', month: '#1 of September 2026 on Trendshift, Adblock Filter List', star: 'Star History global rank', file: 'en' }
  }
  if (lang.value === 'zh-TW') {
    return { nav: '專案榜單', month: 'Trendshift 廣告過濾清單 2026 年 9 月榜第一', star: 'Star History 全球排名', file: 'tw' }
  }
  return { nav: '项目榜单', month: 'Trendshift 广告过滤列表 2026 年 9 月榜第一', star: 'Star History 全球排名', file: 'zh' }
})

const trendshiftLink = 'https://trendshift.io/repositories/221045?utm_source=trendshift-badge&utm_medium=badge&utm_campaign=badge-trendshift-221045#achievements'
</script>

<template>
  <nav class="home-badges" :aria-label="labels.nav">
    <a :href="trendshiftLink" target="_blank" rel="noopener noreferrer">
      <img :src="`/badges/trendshift-2026-09-${labels.file}.svg`" :alt="labels.month" width="250" height="55">
    </a>
    <a href="https://www.star-history.com/tg-twilight/awavenue-ads-rule" target="_blank" rel="noopener noreferrer">
      <img
        src="https://api.star-history.com/badge?repo=TG-Twilight/AWAvenue-Ads-Rule&theme=dark"
        :alt="labels.star"
        width="195"
        height="55"
      >
    </a>
  </nav>
</template>

<style scoped>
.home-badges {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin: 32px auto 0;
  padding: 0 24px;
  max-width: 1152px;
}

.home-badges a {
  display: block;
  flex: 0 0 auto;
  max-width: 100%;
  border-radius: 6px;
}

.home-badges a:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 4px;
}

.home-badges img {
  display: block;
  max-width: 100%;
  width: auto;
  height: 55px;
  object-fit: contain;
}

@media (max-width: 767px) {
  .home-badges {
    flex-direction: column;
  }
}
</style>
