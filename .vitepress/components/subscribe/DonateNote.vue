<script setup lang="ts">
import { computed } from 'vue'
import { useLocale } from '../shared/locale'
import { copies } from './copy'

const { key, path } = useLocale()
const copy = computed(() => copies[key.value].donate)
</script>

<template>
  <aside class="donate">
    <img src="/pixel/coffee.svg" alt="" width="80" height="80" loading="lazy" />
    <div>
      <h3>{{ copy.title }}</h3>
      <p>{{ copy.body }}</p>
    </div>
    <a class="awa-btn line" :href="path('/Donate.html')">{{ copy.go }}</a>
  </aside>
</template>

<style scoped>
.donate {
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px 28px;
  margin-top: 44px;
  border-block: 1px solid var(--awa-line);
  padding: 22px 30px;
}

.donate h3 {
  font-size: 24px;
}

.donate p {
  margin-top: 4px;
  color: var(--awa-soft);
  word-break: keep-all;
}

@media (max-width: 760px) {
  .donate {
    grid-template-columns: 64px minmax(0, 1fr);
    padding-inline: 0;
  }

  .donate img {
    width: 64px;
    height: 64px;
  }

  .donate .awa-btn {
    grid-column: 1 / -1;
  }
}
</style>
