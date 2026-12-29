// 从官方仓库读规则文件。构建时的数据（rules.data.ts、sheet.data.ts）和快照脚本共用。
const base = 'https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Adblock'

async function fetchList(tag) {
  const response = await fetch(`${base}${tag}.txt`, { signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`${response.status} ${tag}`)
  const lines = (await response.text()).split(/\r?\n/)
  return {
    head: lines.filter(line => line.startsWith('!')).join('\n'),
    rules: lines.map(line => line.trim()).filter(line => line && !line.startsWith('!'))
  }
}

/** 完整版与两份「少一类」的变体，相减就是各类的数量和归属。 */
export async function loadRules() {
  const [full, noPrivacy, noUnwelcome] = await Promise.all(['', '-No.Privacy', '-No.Unwelcome'].map(fetchList))
  const inNoPrivacy = new Set(noPrivacy.rules)
  const inNoUnwelcome = new Set(noUnwelcome.rules)
  const rules = full.rules.map(rule => ({
    name: rule.replace(/^\|\||\^$/g, ''),
    kind: !inNoPrivacy.has(rule) ? 1 : !inNoUnwelcome.has(rule) ? 2 : 0 // 0 广告，1 隐私，2 不受欢迎
  }))
  const count = kind => rules.filter(rule => rule.kind === kind).length
  const stats = {
    version: full.head.match(/^!Version: ([\d.]+)/m)?.[1],
    updated: full.head.match(/^!Update time: (\d{4}-\d\d-\d\d)/m)?.[1],
    ads: count(0),
    privacy: count(1),
    unwelcome: count(2)
  }
  if (!stats.version || !stats.updated || !stats.ads || !stats.privacy || !stats.unwelcome) throw new Error('unexpected rule header or counts')
  return { stats, rules }
}

/** 一段域名的 24 位校验码。浏览器里的 components/rules/sheet.ts 用同一个算法。 */
export function checksum(label) {
  let value = 2166136261
  for (const byte of new TextEncoder().encode(label)) value = Math.imul(value ^ byte, 16777619) >>> 0
  value ^= value >>> 15
  value = Math.imul(value, 2246822519) >>> 0
  return (value ^ (value >>> 13)) & 0xffffff
}

/**
 * 压成首页缩印和查询用的数据：页面里不放域名原文，每条规则只存分类、段数，
 * 以及每段的长度与校验码，够画也够查。
 */
export function packRules(rules) {
  const bytes = []
  const seen = new Map()
  for (const { name, kind } of rules) {
    const labels = name.replace(/^\*+|\*+$/g, '').split('.')
    bytes.push(kind | (name.startsWith('*') ? 4 : 0) | (labels.length << 3))
    for (const label of labels) {
      const sum = checksum(label)
      if ((seen.get(sum) ?? label) !== label) throw new Error(`checksum collision: ${label}`)
      seen.set(sum, label)
      bytes.push(label.length, sum >> 16, (sum >> 8) & 255, sum & 255)
    }
  }
  return Buffer.from(bytes).toString('base64')
}
