<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { useLocale } from '../shared/locale'
import { copies } from './copy'
import { cleanDomain, lookup, type Answer } from './sheet'

// 查一个域名在不在规则里。查询在浏览器本地完成，输入的内容不会发出去。
const emit = defineEmits<{ answer: [answer: Answer | null] }>()

const { key } = useLocale()
const copy = computed(() => copies[key.value])
const text = ref('')
const domain = ref('')
const answer = shallowRef<Answer | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

const reply = computed(() => {
  const found = answer.value
  if (!found) return { body: copy.value.idle }
  if (found.hit) {
    const { rule, by } = found.hit
    const kind = copy.value.kinds[rule.kind]
    const body = copy.value.listedBody(kind, by === domain.value ? '' : by)
    return { title: copy.value.listed, body: rule.kind ? `${body}${key.value === 'en' ? ' ' : ''}${copy.value.optional(kind)}` : body }
  }
  const whole = domain.value.includes('.')
  if (found.near.length) return { title: copy.value.near(found.near.length), body: whole ? copy.value.nearDomain : copy.value.nearWord }
  return whole ? { title: copy.value.missing, body: copy.value.missingBody } : { body: copy.value.incomplete }
})

function ask() {
  domain.value = cleanDomain(text.value)
  answer.value = domain.value ? lookup(domain.value) : null
  emit('answer', answer.value)
}

function onInput() {
  clearTimeout(timer)
  timer = setTimeout(ask, text.value ? 180 : 0)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="check">
    <input v-model="text" type="search" :placeholder="copy.placeholder" :aria-label="copy.label" autocomplete="off" autocapitalize="off" spellcheck="false" @input="onInput" />
    <output><b v-if="reply.title">{{ reply.title }}</b><span>{{ reply.body }}</span></output>
  </div>
</template>

<style scoped>
.check {
  display: grid;
  grid-template-columns: minmax(0, 30em) minmax(0, 1fr);
  gap: 12px 28px;
  align-items: center;
}

input {
  width: 100%;
  height: 54px;
  border: 1px solid var(--awa-line);
  border-radius: 3px;
  padding: 0 18px;
  background: var(--awa-rise);
  font: 16px var(--awa-mono);
}

input::placeholder {
  color: var(--awa-soft);
}

output {
  min-height: 1.75em;
}

output b {
  margin-right: 0.5em;
  font: 600 19px/1.4 var(--awa-serif);
}

@media (max-width: 760px) {
  .check {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
