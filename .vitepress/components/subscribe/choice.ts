import { computed, reactive } from 'vue'
import { data as stats } from '../../rules.data'
import { getSubscriptionLink, getTool, getVariantId, sources, type SourceId } from '../../SubData'
import { cards } from './tools'

// 访客选了什么：工具、格式、范围、线路。首页、订阅页和教程页共用一份，翻页不丢，刷新后从本机记录恢复。
export const choice = reactive({
  card: 'adguard',
  format: 'adguard',
  source: 'ghraw' as SourceId,
  privacy: true,
  unwelcome: true
})

export const variant = computed(() => getVariantId(choice.privacy, choice.unwelcome))
export const total = computed(() => stats.ads + (choice.privacy ? stats.privacy : 0) + (choice.unwelcome ? stats.unwelcome : 0))

export const linkOf = (format: string) => getSubscriptionLink(getTool(format)!, variant.value, choice.source)

export function pickCard(id: string) {
  const card = cards.find(item => item.id === id)
  if (!card) return
  choice.card = id
  if (!card.formats.includes(choice.format)) choice.format = card.formats[0]
}

/** 认工具名，也认 SubData.ts 里的格式名：?tool=clashMrs 会直接选中 MRS。 */
function pickTool(name: string) {
  const card = cards.find(item => item.id === name)
  const owner = cards.find(item => item.formats.includes(name))
  if (owner && name !== 'adguard') {
    choice.card = owner.id
    choice.format = name
  } else if (card) pickCard(name)
  else return false
  return true
}

const storageKey = 'awa-sub'
let restored = false

/** 挂载时调用：先读本机记录，再读地址栏。 */
export function restoreChoice() {
  const params = new URLSearchParams(location.search)
  const arriving = !restored
  if (arriving) {
    restored = true
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? { format: localStorage.getItem('awa-sub-tool') }
      if (saved.format) pickTool(saved.format)
      if (saved.card) pickCard(saved.card)
      if (sources.some(source => source.id === saved.source)) choice.source = saved.source
      choice.privacy = saved.privacy !== false
      choice.unwelcome = saved.unwelcome !== false
    } catch {}
  }
  const tool = params.get('tool')
  if (!tool || !pickTool(tool)) return
  // 别人发来的链接照它的范围；站内点过来的只指定工具，访客已经选好的范围不动
  if (arriving || params.has('privacy') || params.has('unwelcome')) {
    choice.privacy = params.get('privacy') !== 'keep'
    choice.unwelcome = params.get('unwelcome') !== 'keep'
  }
}

export function saveChoice() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(choice))
  } catch {}
}

/** 当前工具的对外名称，和 ?tool= 认的一致。AdGuard Home 与 AdGuard 用同一种格式，按卡片区分。 */
export const toolName = () => (choice.card === 'adguardHome' ? 'adguardHome' : choice.format)

/** 写回地址栏，方便把选好的结果发给别人。只在订阅页用。 */
export function shareChoice() {
  const params = new URLSearchParams({ tool: toolName() })
  if (!choice.privacy) params.set('privacy', 'keep')
  if (!choice.unwelcome) params.set('unwelcome', 'keep')
  history.replaceState(history.state, '', `${location.pathname}?${params}${location.hash}`)
}
