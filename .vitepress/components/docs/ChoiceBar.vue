<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { sources } from '../../../SubData'
import { useLocale } from '../shared/locale'
import { choice, restoreChoice, saveChoice } from '../subscribe/choice'
import { copies } from '../subscribe/copy'

// 教程页里的一排选项：拦哪几类、走哪条线路。和订阅区共用同一份选择。
const { key } = useLocale()
const copy = computed(() => copies[key.value])
const kinds = ['privacy', 'unwelcome'] as const

onMounted(() => {
  restoreChoice()
  watch(choice, saveChoice, { deep: true })
})
</script>

<template>
  <div class="opts">
    <slot />
    <div class="kinds">
      <button v-for="kind in kinds" :key="kind" type="button" role="switch" :aria-checked="choice[kind]" :aria-label="copy.block(copy.kinds[kind].name)" @click="choice[kind] = !choice[kind]">
        <span class="awa-switch" :class="{ on: choice[kind] }"></span>{{ copy.kinds[kind].name }}
      </button>
    </div>
    <select v-model="choice.source" :aria-label="copy.sourceLabel">
      <option v-for="source in sources" :key="source.id" :value="source.id">{{ copy.sources[source.id] }}</option>
    </select>
  </div>
</template>

<style scoped>
.opts {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  align-items: center;
  padding: 14px 18px;
}

.kinds {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
}

.kinds button {
  display: flex;
  min-height: 36px;
  align-items: center;
  gap: 8px;
  font-size: 15px;
}

.awa-switch {
  scale: 0.8;
}

select {
  height: 36px;
  margin-left: auto;
  border: 1px solid var(--awa-line);
  border-radius: 3px;
  padding: 0 30px 0 12px;
  background: linear-gradient(45deg, transparent 50%, currentColor 50%) calc(100% - 16px) 55% / 5px 5px no-repeat, linear-gradient(-45deg, transparent 50%, currentColor 50%) calc(100% - 11px) 55% / 5px 5px no-repeat;
  color: var(--awa-ink);
  font: inherit;
  font-size: 14px;
  appearance: none;
  cursor: pointer;
}

option {
  background: var(--awa-rise);
}

@media (max-width: 760px) {
  select {
    margin-left: 0;
  }
}
</style>
