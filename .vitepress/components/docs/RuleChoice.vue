<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { getFilename, tools } from '../../../SubData'
import { useLocale } from '../shared/locale'
import { choice, linkOf, total, variant } from '../subscribe/choice'
import { copies as subscribeCopies } from '../subscribe/copy'
import ChoiceBar from './ChoiceBar.vue'
import { copies } from './copy'
import RuleLink from './RuleLink.vue'

// 教程页的选择条。写了 tool 就在下面给出那条链接；没写就把本页代码块里的规则链接换成选中的，复制到的配置能直接用。
// 源文件的代码块里一律写官方仓库的完整版链接，这样不开脚本、看源码、搜索时都是对的。
const props = defineProps<{ tool?: string }>()

const { key } = useLocale()
const copy = computed(() => copies[key.value])
const names = computed(() => subscribeCopies[key.value])
const bar = ref<HTMLElement>()

const written = /https:\/\/raw\.githubusercontent\.com\/TG-Twilight\/AWAvenue-Ads-Rule\/main\/Filters\/([\w.-]+)/
let spots: Array<{ node: Text; before: string; after: string; tool: string }> = []

function collect() {
  const doc = bar.value?.closest('.vp-doc')
  if (!doc) return
  for (const code of doc.querySelectorAll('pre code')) {
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      const match = written.exec(node.data)
      const tool = match && tools.find(item => getFilename(item, 'full') === match[1])
      if (tool) spots.push({ node, before: node.data.slice(0, match.index), after: node.data.slice(match.index + match[0].length), tool: tool.id })
    }
  }
}

const fill = () => {
  for (const { node, before, after, tool } of spots) node.data = before + linkOf(tool) + after
}

onMounted(async () => {
  if (props.tool) return
  watch([variant, () => choice.source], fill) // 写在 await 前面，离开页面时才会跟着停
  await nextTick()
  collect()
  fill()
})
</script>

<template>
  <div ref="bar" class="choice">
    <ChoiceBar />
    <RuleLink v-if="tool" class="solid" :tool="tool" />
    <p v-else>
      {{ names.plans[variant] }} · {{ total }} {{ names.unit }}<span>{{ copy.follow }}</span>
    </p>
  </div>
</template>

<style scoped>
.choice {
  margin: 28px 0;
  border: 1px solid var(--awa-line);
  border-radius: 4px;
  background: var(--awa-rise);
}

.solid {
  margin: 0;
  border-radius: 0 0 3px 3px;
}

p {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 20px;
  margin: 0;
  border-top: 1px solid var(--awa-hair);
  padding: 10px 18px;
  color: var(--awa-soft);
  font-size: 14px;
}
</style>
