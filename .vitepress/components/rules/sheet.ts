import { data as packed } from '../../sheet.data'

// 缩印数据的解码与查询。数据格式见 rules.source.mjs 的 packRules：只有每段的长度和校验码，没有域名原文。

export type Rule = {
  index: number
  kind: number // 0 广告，1 隐私，2 不受欢迎
  wild: boolean // 带 * 的规则，两头都可以再长
  lengths: number[]
  sums: number[]
}

let cache: Rule[] | undefined

export function allRules() {
  if (cache) return cache
  const bytes = Uint8Array.from(atob(packed), char => char.charCodeAt(0))
  cache = []
  for (let at = 0; at < bytes.length; ) {
    const flag = bytes[at++]
    const rule: Rule = { index: cache.length, kind: flag & 3, wild: (flag & 4) > 0, lengths: [], sums: [] }
    for (let n = flag >> 3; n--; at += 4) {
      rule.lengths.push(bytes[at])
      rule.sums.push((bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3])
    }
    cache.push(rule)
  }
  return cache
}

/** 和 rules.source.mjs 的 checksum 是同一个算法。 */
function checksum(label: string) {
  let value = 2166136261
  for (const byte of new TextEncoder().encode(label)) value = Math.imul(value ^ byte, 16777619) >>> 0
  value ^= value >>> 15
  value = Math.imul(value, 2246822519) >>> 0
  return (value ^ (value >>> 13)) & 0xffffff
}

/** 从右往左逐段相同（短的那个走完为止）。 */
const sameTail = (a: number[], b: number[]) => {
  for (let n = 1; n <= Math.min(a.length, b.length); n++) if (a[a.length - n] !== b[b.length - n]) return false
  return true
}

/** 从粘贴的一行里找出域名：网址、日志、hosts、AdGuard、Clash、Dnsmasq 的写法都认，中文句号当点。 */
export function cleanDomain(text: string) {
  const parts = text
    .toLowerCase()
    .replace(/[。．]/g, '.')
    .split(/[\s,|^$@/:?#="'`;]+/)
    .map(part => part.replace(/^[*+.-]+|[*+.-]+$/g, ''))
    .filter(Boolean)
  return parts.find(part => /\.[^.\d][^.]*$/.test(part)) ?? parts[0] ?? ''
}

export type Answer = { hit?: { rule: Rule; by: string }; near: Rule[] }

/** 规则盖住输入，就是已收录；输入盖住规则，就是名下有规则。 */
export function lookup(domain: string): Answer {
  const labels = domain.split('.').filter(Boolean)
  const sums = labels.map(checksum)

  // 从第几段起命中，-1 是没命中
  const matchAt = (rule: Rule) => {
    const n = rule.sums.length
    if (!rule.wild) return n <= labels.length && sameTail(rule.sums, sums) ? labels.length - n : -1
    for (let k = 0; k + n <= labels.length; k++) {
      const matched = rule.sums.every((sum, i) => {
        if (i === 0) return sum === checksum(labels[k].slice(-rule.lengths[0]))
        if (i === n - 1) return sum === checksum(labels[k + i].slice(0, rule.lengths[i]))
        return sum === sums[k + i]
      })
      if (matched) return k
    }
    return -1
  }

  const rules = allRules()
  if (labels.length < 2) return { near: labels.length ? rules.filter(rule => rule.sums.slice(0, -1).includes(sums[0])) : [] }
  for (const rule of rules) {
    const k = matchAt(rule)
    if (k >= 0) return { hit: { rule, by: labels.slice(k).join('.') }, near: [] }
  }
  return { near: rules.filter(rule => rule.sums.length > sums.length && sameTail(rule.sums, sums)) }
}
