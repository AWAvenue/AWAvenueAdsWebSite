<script setup lang="ts">
import { computed } from 'vue'
import { data as stats } from '../../rules.data'
import RuleSheet from '../rules/RuleSheet.vue'
import EndScene from '../scene/EndScene.vue'
import RoadScene from '../scene/RoadScene.vue'
import { useLocale } from '../shared/locale'
import SubscribeTool from '../subscribe/SubscribeTool.vue'
import { copies } from './copy'
import HomeBadges from './HomeBadges.vue'
import HomeSeason from './HomeSeason.vue'

const { key, path } = useLocale()
const copy = computed(() => copies[key.value])
const count = stats.ads + stats.privacy + stats.unwelcome
const [year, month, day] = stats.updated.split('-')
</script>

<template>
  <main class="home">
    <HomeSeason />
    <RoadScene :label="copy.road.scene" :lamp-label="copy.road.lamp">
      <div class="hero" :class="{ latin: key === 'en' }">
        <h1>{{ copy.hero.name }}</h1>
        <p class="say">{{ copy.hero.say }}</p>
        <p class="lede">{{ copy.hero.lede }}</p>
        <div class="go">
          <a class="awa-btn solid" href="#subscribe">{{ copy.hero.subscribe }}</a>
          <a class="awa-btn line" :href="path('/Knowledge.html')">{{ copy.hero.guides }}</a>
        </div>
        <!-- 胶片相机的日期章 -->
        <p class="stamp" :title="copy.hero.stamp">
          <small>{{ stats.version }} / {{ count }} {{ copy.hero.stampUnit }}</small>
          <time :datetime="stats.updated">'{{ year.slice(2) }} {{ month }} {{ day }}</time>
        </p>
      </div>
      <div class="road">
        <div class="awa-wrap">
          <div class="cut">
            <h2>{{ copy.cut.title }}</h2>
            <p>{{ copy.cut.body }}</p>
          </div>
        </div>
      </div>
    </RoadScene>

    <section id="subscribe" class="awa-sect awa-wrap">
      <div class="awa-head">
        <h2>{{ copy.subscribe.title }}</h2>
        <p>{{ copy.subscribe.body }}</p>
      </div>
      <SubscribeTool />
    </section>

    <section id="list" class="print awa-sect">
      <div class="awa-wrap">
        <div class="awa-head">
          <h2>{{ copy.print.title }}</h2>
          <p>{{ copy.print.body(count) }}</p>
        </div>
        <RuleSheet />
      </div>
    </section>

    <section class="awa-sect awa-wrap">
      <div class="two">
        <div>
          <h2>{{ copy.after.title }}</h2>
          <ul class="rows">
            <li v-for="row in copy.after.rows" :key="row.name">
              <img :src="`/pixel/${row.icon}.svg`" alt="" width="40" height="40" loading="lazy" />
              <b>{{ row.name }}</b>
              <span>{{ row.text }}</span>
            </li>
          </ul>
        </div>
        <div>
          <h2>{{ copy.limits.title }}</h2>
          <ul class="rows plain">
            <li v-for="row in copy.limits.rows" :key="row.name">
              <b>{{ row.name }}</b>
              <span>{{ row.text }}</span>
            </li>
          </ul>
        </div>
      </div>
      <div class="fame">
        <p>{{ copy.fame }}</p>
        <HomeBadges />
      </div>
    </section>

    <section id="trouble" class="trouble awa-wrap">
      <div class="awa-head">
        <h2>{{ copy.trouble.title }}</h2>
        <p>{{ copy.trouble.body }}</p>
      </div>
      <details v-for="(problem, i) in copy.trouble.problems" :key="problem.title" :open="i === 0">
        <summary>{{ problem.title }}</summary>
        <ol>
          <li v-for="step in problem.steps" :key="step"><span v-html="step"></span></li>
        </ol>
      </details>
      <a class="more" :href="path('/Trouble.html')">{{ copy.trouble.more }}</a>
    </section>

    <section class="donate awa-wrap">
      <img src="/pixel/coffee.svg" alt="" width="80" height="80" loading="lazy" />
      <div>
        <h2>{{ copy.donate.title }}</h2>
        <p>{{ copy.donate.body }}</p>
      </div>
      <a class="awa-btn solid" :href="path('/Donate.html')">{{ copy.donate.go }}</a>
    </section>

    <EndScene :label="copy.end" />
  </main>
</template>

<style scoped>
.hero {
  position: absolute;
  z-index: 2; /* 下雪时雪花在画面前、文字后 */
  inset: 0 0 auto;
  display: grid;
  height: 100vh;
  height: 100svh;
  align-content: center;
  justify-items: center;
  padding: 0 24px 9vh;
  color: var(--awa-ink);
  text-align: center;
  pointer-events: none;
}

.hero {
  transition: color 0.55s 0.3s;
}

.home > .awa-sect {
  position: relative;
  z-index: 2;
}

/* 这一节自带上边距，跳过来时不用再让一次 */
#subscribe {
  scroll-margin-top: 0;
}

.dark .hero {
  color: #f4f3f1;
}

.hero h1 {
  font: 400 clamp(58px, 10.4vw, 158px) / 1.06 var(--awa-hand);
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.hero.latin h1 {
  font: 600 clamp(38px, 7.4vw, 108px) / 1.1 var(--awa-serif);
  letter-spacing: -0.01em;
}

.say {
  margin-top: 14px;
  font: 600 clamp(19px, 2vw, 27px) / 1.5 var(--awa-serif);
}

.lede {
  max-width: 33em;
  margin-top: 12px;
  opacity: 0.88;
  text-wrap: balance;
  word-break: keep-all;
}

.go {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  margin-top: 32px;
}

.go a {
  pointer-events: auto;
}

.go .line {
  background: var(--awa-bg);
}

.dark .go .solid {
  background: #f4f3f1;
  color: #121a30;
}

.dark .go .line {
  background: rgba(16, 26, 52, 0.28);
  box-shadow: inset 0 0 0 1px rgba(244, 243, 241, 0.6);
}

.stamp {
  position: absolute;
  left: max(24px, calc(50% - 680px));
  bottom: 30px;
  color: #ff9fae;
  font: 24px/28px var(--awa-pixel);
  text-align: left;
  pointer-events: auto;
  -webkit-font-smoothing: none;
}

.dark .stamp {
  color: var(--awa-stamp);
  text-shadow: 0 0 12px rgba(255, 150, 70, 0.55);
}

:global(.awa-snowing .stamp) {
  translate: 0 -34px; /* 让开地上的积雪 */
}

.stamp small {
  display: block;
  font-size: 12px;
  line-height: 18px;
}

.road {
  position: absolute;
  inset: 112vh 0 auto;
  inset: 112svh 0 auto;
  z-index: 2;
  color: #f4f3f1;
  pointer-events: none;
}

.cut {
  width: min(400px, 100%);
}

.cut h2 {
  font-size: clamp(30px, 3.1vw, 42px);
}

.cut p {
  margin-top: 18px;
  color: #c9d2e8;
}

.print {
  background-color: var(--awa-block);
  color: var(--awa-block-ink);
  transition: background-color 0.7s;
}

.print .awa-head p {
  color: var(--awa-block-soft);
}

.two {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 48px 64px;
}

.two h2 {
  margin-bottom: 18px;
}

.rows {
  border-top: 1px solid var(--awa-line);
  word-break: keep-all;
}

.rows li {
  display: grid;
  grid-template-columns: 44px 6.4em minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  min-height: 66px;
  border-bottom: 1px solid var(--awa-hair);
  padding: 11px 0;
}

.rows b {
  font-weight: 600;
}

.rows.plain li {
  grid-template-columns: minmax(0, 1fr);
  align-content: center;
  gap: 0;
}

.rows.plain span {
  color: var(--awa-soft);
  font-size: 15px;
  line-height: 1.6;
}

.fame {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 32px;
  margin-top: clamp(44px, 5vw, 64px);
}

.fame p {
  color: var(--awa-soft);
  word-break: keep-all;
}

.trouble {
  padding-bottom: clamp(64px, 8vw, 110px);
}

details {
  border-bottom: 1px solid var(--awa-line);
}

details:first-of-type {
  border-top: 1px solid var(--awa-line);
}

summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 24px;
  align-items: center;
  padding: 20px 0;
  font: 600 20px/1.4 var(--awa-serif);
  list-style: none;
  cursor: pointer;
}

summary::-webkit-details-marker {
  display: none;
}

summary::after {
  content: '';
  width: 12px;
  height: 12px;
  border: solid var(--awa-cut);
  border-width: 0 2px 2px 0;
  justify-self: center;
  transform: rotate(45deg) translate(-3px, -3px);
  transition: transform 0.2s;
}

[open] summary::after {
  transform: rotate(225deg) translate(-3px, -3px);
}

.trouble ol {
  display: grid;
  gap: 10px;
  max-width: 44em;
  padding-bottom: 24px;
  counter-reset: step;
}

.trouble li {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  counter-increment: step;
}

.trouble li::before {
  content: counter(step);
  color: var(--awa-cut);
  font: 24px/28px var(--awa-pixel);
  -webkit-font-smoothing: none;
}

.more {
  display: inline-block;
  margin-top: 28px;
}

.donate {
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px 28px;
  padding-bottom: clamp(64px, 8vw, 110px);
}

.donate h2 {
  font-size: clamp(24px, 2.4vw, 32px);
}

.donate p {
  margin-top: 6px;
  color: var(--awa-soft);
  word-break: keep-all;
}

/* 窄屏上照片裁得只剩中间一条，日期章改放右下角并垫一块纸 */
@media (max-aspect-ratio: 1/1) {
  .stamp {
    padding: 6px 10px;
    background: var(--awa-bg);
    color: var(--awa-cut);
  }

  .dark .stamp {
    background: rgba(16, 20, 24, 0.62);
  }
}

@media (max-width: 760px) {
  .hero {
    padding-bottom: 31vh;
  }

  .hero h1 {
    font-size: min(14.8vw, 84px);
  }

  .hero.latin h1 {
    font-size: min(8.7vw, 60px);
  }

  .lede {
    font-size: 15px;
  }

  .go .awa-btn {
    padding: 0 22px;
  }

  .stamp {
    right: 20px;
    bottom: 74px;
    left: auto;
    text-align: right;
  }

  :global(.awa-snowing .stamp) {
    translate: 0 -20px;
  }

  #subscribe {
    scroll-margin-top: 28px;
  }

  .road {
    top: 142svh;
    color: var(--awa-ink);
  }

  .cut {
    border: 1px solid var(--awa-ink);
    padding: 20px;
    background: var(--awa-bg);
  }

  .cut p {
    color: inherit;
    opacity: 0.85;
  }

  .dark .road {
    color: #f4f3f1;
  }

  .dark .cut {
    border: 0;
    padding: 0;
    background: none;
  }

  .two {
    grid-template-columns: minmax(0, 1fr);
  }

  .rows li {
    grid-template-columns: 40px 5.4em minmax(0, 1fr);
    gap: 12px;
  }

  .donate {
    grid-template-columns: 64px minmax(0, 1fr);
  }

  .donate img {
    width: 64px;
    height: 64px;
  }

  .donate .awa-btn {
    grid-column: 1 / -1;
  }

  .fame {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
