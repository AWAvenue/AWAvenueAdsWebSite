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
      <img :src="`/badges/trendshift-2026-09-${labels.file}.svg`" :alt="labels.month" width="225" height="64" loading="lazy">
    </a>
    <a href="https://www.star-history.com/tg-twilight/awavenue-ads-rule" target="_blank" rel="noopener noreferrer">
      <img
        src="https://api.star-history.com/badge?repo=TG-Twilight/AWAvenue-Ads-Rule&theme=dark"
        :alt="labels.star"
        width="225"
        height="64"
        loading="lazy"
      >
    </a>
  </nav>
</template>

<style scoped>
/* 两枚徽章同比例（225×64），显示成一样大 */
.home-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.home-badges img {
  display: block;
  width: 193px;
  height: 55px;
}
</style>
