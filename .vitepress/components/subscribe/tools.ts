import { tutorialMap } from '../../tutorials.mjs'

// 订阅区的十六格。一格可以对应 SubData.ts 里的几个工具（同一软件的不同格式），formats[0] 是默认格式。
export type Card = {
  id: string
  name: string
  formats: string[]
  icon?: string // public/tools/ 里的官方图标
  mark?: string // 没有图标的用字母
  guide?: string // 默认按格式查 tutorialMap，需要另指教程页时写在这里
}

export const cards: Card[] = [
  { id: 'adguard', name: 'AdGuard', formats: ['adguard'], icon: 'adguard.svg' },
  { id: 'adguardHome', name: 'AdGuard Home', formats: ['adguard'], icon: 'adguard.svg', guide: '/AdGuardHome.html' },
  { id: 'clash', name: 'Clash / Mihomo', formats: ['clashClassical', 'clashMrs', 'clash'], icon: 'mihomo.webp' },
  { id: 'singbox', name: 'sing-box', formats: ['singbox'], icon: 'singbox.webp' },
  { id: 'shadowrocket', name: 'Shadowrocket', formats: ['shadowrocket'], icon: 'shadowrocket.webp' },
  { id: 'quantumultX', name: 'Quantumult X', formats: ['quantumultX'], icon: 'quantumultx.webp' },
  { id: 'loon', name: 'Loon', formats: ['loon'], icon: 'loon.webp' },
  { id: 'surge', name: 'Surge / Surfboard', formats: ['surgeRuleSet', 'surgeDomainSet', 'surgeModule'], icon: 'surge.webp' },
  { id: 'hosts', name: 'hosts / AdAway', formats: ['hosts'], icon: 'adaway.webp' },
  { id: 'mosdns', name: 'MosDNS', formats: ['mosdns'], mark: 'Mo' },
  { id: 'dnsmasq', name: 'Dnsmasq', formats: ['dnsmasq'], mark: 'dm' },
  { id: 'smartdns', name: 'SmartDNS', formats: ['smartdns'], mark: 'SD' },
  { id: 'routeros', name: 'RouterOS', formats: ['routerosAdlist', 'routeros'], icon: 'mikrotik.svg' },
  { id: 'adclose', name: 'AdClose', formats: ['adclose'], icon: 'adclose.svg' },
  { id: 'geosite', name: 'Geosite', formats: ['geosite'], mark: 'Geo' },
  { id: 'adguardReplenish', name: 'AdGuard Replenish', formats: ['adguardReplenish'], icon: 'adguard.svg' }
]

export const guideOf = (card: Card, format: string) => card.guide ?? tutorialMap[format as keyof typeof tutorialMap] ?? '/Knowledge.html'
