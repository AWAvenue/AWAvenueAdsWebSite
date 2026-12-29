<script setup lang="ts">
import { computed } from 'vue'
import { data as stats } from '../../rules.data'
import { useLocale } from '../shared/locale'
import { copies } from './copy'

// 关于页的现况：版本、日期、条数，构建时读好；下面是访问计数。
const { key } = useLocale()
const copy = computed(() => copies[key.value].status)
</script>

<template>
  <div class="status">
    <dl class="spec">
      <div>
        <dt>{{ copy.version }}</dt>
        <dd>{{ stats.version }} <a href="https://github.com/TG-Twilight/AWAvenue-Ads-Rule/blob/main/assets/README_Update.md">{{ copy.changelog }}</a></dd>
      </div>
      <div>
        <dt>{{ copy.updated }}</dt>
        <dd><time>{{ stats.updated }}</time></dd>
      </div>
      <div>
        <dt>{{ copy.total }}</dt>
        <dd>{{ stats.ads + stats.privacy + stats.unwelcome }}</dd>
      </div>
    </dl>
    <figure>
      <img src="https://count.awavenue.top/get/@TG-Twilight?theme=booru-helltaker" :alt="copy.counter" loading="lazy" width="450" height="100" />
      <figcaption>{{ copy.counter }}</figcaption>
    </figure>
  </div>
</template>

<style scoped>
dd a {
  margin-left: 8px;
  font-size: 14px;
  font-weight: 400;
}

figure {
  margin: 24px 0 0;
}

img {
  max-width: 100%;
  height: auto;
}

figcaption {
  margin-top: 8px;
  color: var(--awa-soft);
  font-size: 14px;
}
</style>
