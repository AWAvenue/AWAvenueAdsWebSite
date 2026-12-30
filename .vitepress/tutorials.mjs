// Shared by navigation, the subscription generator, and the built-site checker.
export const tutorialLocales = [
  { key: 'root', lang: 'zh-CN', prefix: '', folder: 'zh_CN' },
  { key: 'en', lang: 'en-US', prefix: '/en', folder: 'en' },
  { key: 'zh_TW', lang: 'zh-TW', prefix: '/zh_TW', folder: 'zh_TW' }
]

export const tutorials = [
  { id: 'Knowledge', labels: ['教程总览', 'All guides', '教學總覽'] },
  { id: 'AdGuard', labels: ['AdGuard', 'AdGuard', 'AdGuard'] },
  { id: 'AdGuardHome', labels: ['AdGuard Home', 'AdGuard Home', 'AdGuard Home'] },
  { id: 'Coexist', labels: ['Android 共存', 'Android coexistence', 'Android 共存'] },
  { id: 'Mihomo', labels: ['Clash / Mihomo', 'Clash / Mihomo', 'Clash / Mihomo'] },
  { id: 'SingBox', labels: ['sing-box', 'sing-box', 'sing-box'] },
  { id: 'ShadowRocket', labels: ['Shadowrocket', 'Shadowrocket', 'Shadowrocket'] },
  { id: 'QuantumultX', labels: ['Quantumult X', 'Quantumult X', 'Quantumult X'] },
  { id: 'Loon', labels: ['Loon', 'Loon', 'Loon'] },
  { id: 'Surge', labels: ['Surge / Surfboard', 'Surge / Surfboard', 'Surge / Surfboard'] },
  { id: 'MosDNS', labels: ['MosDNS', 'MosDNS', 'MosDNS'] }
]

export const tutorialMap = {
  adguard: '/AdGuard.html',
  clash: '/Mihomo.html#yaml',
  clashClassical: '/Mihomo.html#classical',
  clashMrs: '/Mihomo.html#mrs',
  quantumultX: '/QuantumultX.html',
  shadowrocket: '/ShadowRocket.html',
  loon: '/Loon.html',
  surgeRuleSet: '/Surge.html#rule-set',
  surgeDomainSet: '/Surge.html#domain-set',
  surgeModule: '/Surge.html#module',
  singbox: '/SingBox.html',
  mosdns: '/MosDNS.html',
  hosts: '/Knowledge.html#hosts',
  dnsmasq: '/Knowledge.html#dnsmasq',
  smartdns: '/Knowledge.html#smartdns',
  routerosAdlist: '/Knowledge.html#routeros-adlist',
  routeros: '/Knowledge.html#routeros-script',
  adclose: '/Knowledge.html#adclose',
  geosite: '/Knowledge.html#geosite',
  adguardReplenish: '/Knowledge.html#adguard-replenish'
}

// 侧栏分组。字符串是上面的教程；数组是总览页里的一节：[锚点, 名称]。
const guideGroups = [
  { titles: ['过滤工具', 'Filters', '過濾工具'], items: ['AdGuard', 'AdGuardHome', 'Coexist'] },
  { titles: ['代理客户端', 'Proxy clients', '代理用戶端'], items: ['Mihomo', 'SingBox', 'ShadowRocket', 'QuantumultX', 'Loon', 'Surge'] },
  {
    titles: ['DNS 与路由', 'DNS and routers', 'DNS 與路由'],
    items: ['MosDNS', ['hosts', 'hosts / AdAway'], ['dnsmasq', 'Dnsmasq'], ['smartdns', 'SmartDNS'], ['routeros-adlist', 'RouterOS']]
  },
  { titles: ['其他格式', 'Other formats', '其他格式'], items: [['adclose', 'AdClose'], ['geosite', 'Geosite'], ['adguard-replenish', 'AdGuard Replenish']] }
]

const aboutPages = [
  { id: 'About', labels: ['关于本项目', 'About the project', '關於本專案'] },
  { id: 'Donate', labels: ['捐赠', 'Donate', '捐贈'] },
  { id: 'Support', labels: ['交流与反馈', 'Community and feedback', '交流與回報'] },
  { id: 'Thank', labels: ['鸣谢', 'Thanks', '感謝名單'] },
  { id: 'Protocol', labels: ['使用说明与许可', 'Usage and licensing', '使用說明與授權'] }
]

export function siteSidebar(localeKey) {
  const index = tutorialLocales.findIndex(locale => locale.key === localeKey)
  if (index < 0) throw new Error(`Unknown tutorial locale: ${localeKey}`)
  const { prefix } = tutorialLocales[index]
  const link = page => ({ text: page.labels[index], link: `${prefix}/${page.id}.html` })
  const guide = item => (Array.isArray(item) ? { text: item[1], link: `${prefix}/Knowledge.html#${item[0]}` } : link(tutorials.find(page => page.id === item)))
  const guides = [link(tutorials[0]), ...guideGroups.map(group => ({ text: group.titles[index], items: group.items.map(guide) }))]
  const about = [{ text: ['关于', 'About', '關於'][index], items: aboutPages.map(link) }]
  // Match page names only. A root '/' or language prefix would add a sidebar to other pages.
  const assign = (pages, sidebar) => pages.map(page => [`${prefix}/${page.id}`, sidebar])
  return Object.fromEntries([...assign(tutorials, guides), ...assign(aboutPages, about)])
}
