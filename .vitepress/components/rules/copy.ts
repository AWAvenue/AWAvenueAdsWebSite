import type { LocaleKey } from '../shared/locale'

export type RuleCopy = {
  kinds: [string, string, string]
  placeholder: string
  label: string
  idle: string
  listed: string
  listedBody: (kind: string, by: string) => string
  optional: (kind: string) => string
  near: (count: number) => string
  nearDomain: string
  nearWord: string
  missing: string
  missingBody: string
  incomplete: string
  figure: (count: number) => string
  nth: (index: number, kind: string) => string
}

export const copies: Record<LocaleKey, RuleCopy> = {
  root: {
    kinds: ['广告', '隐私', '不受欢迎'],
    placeholder: '例如 ad.doubleclick.net',
    label: '查询域名是否已收录',
    idle: '怀疑误拦时，先到这里查一下。',
    listed: '已收录',
    listedBody: (kind, by) => `「${kind}」类${by ? `，命中 ${by}` : ''}。`,
    optional: kind => `不想拦它，关掉${kind}这一类即可。`,
    near: count => `${count} 条相关`,
    nearDomain: '它本身没有收录，但名下有子域名在规则里。',
    nearWord: '输入完整域名，可得到确切结果。',
    missing: '未收录',
    missingBody: '规则不会拦它，请检查其他过滤列表。',
    incomplete: '请输入完整域名，例如 ad.doubleclick.net。',
    figure: count => `全部 ${count} 条规则，每条一段墨，合起来印成数字 ${count}`,
    nth: (index, kind) => `第 ${index} 条，${kind}`
  },
  zh_TW: {
    kinds: ['廣告', '隱私權', '不受歡迎'],
    placeholder: '例如 ad.doubleclick.net',
    label: '查詢網域是否已收錄',
    idle: '懷疑誤擋時，先到這裡查一下。',
    listed: '已收錄',
    listedBody: (kind, by) => `「${kind}」類${by ? `，命中 ${by}` : ''}。`,
    optional: kind => `不想攔它，關掉${kind}這一類即可。`,
    near: count => `${count} 條相關`,
    nearDomain: '它本身沒有收錄，但底下有子網域在規則裡。',
    nearWord: '輸入完整網域，可以得到確切結果。',
    missing: '未收錄',
    missingBody: '規則不會攔它，請檢查其他過濾清單。',
    incomplete: '請輸入完整網域，例如 ad.doubleclick.net。',
    figure: count => `全部 ${count} 條規則，每條一段墨，合起來印成數字 ${count}`,
    nth: (index, kind) => `第 ${index} 條，${kind}`
  },
  en: {
    kinds: ['Ads', 'Privacy', 'Unwanted'],
    placeholder: 'Try ad.doubleclick.net',
    label: 'Check whether a domain is on the list',
    idle: 'Suspect a false positive? Look it up here first.',
    listed: 'Listed',
    listedBody: (kind, by) => `under ${kind}${by ? `, matched by ${by}` : ''}.`,
    optional: kind => `To let it through, turn the ${kind} category off.`,
    near: count => `${count} related`,
    nearDomain: 'The domain itself is not listed, but some of its subdomains are.',
    nearWord: 'Enter a full domain for an exact answer.',
    missing: 'Not listed',
    missingBody: 'These rules do not block it. Check your other filter lists.',
    incomplete: 'Enter a full domain, for example ad.doubleclick.net.',
    figure: count => `All ${count} rules, one bar of ink each, printed together as the number ${count}`,
    nth: (index, kind) => `Rule ${index}, ${kind}`
  }
}
