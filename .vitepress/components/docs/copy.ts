import type { LocaleKey } from '../shared/locale'

export type DocsCopy = {
  follow: string // 教程页的选择条下面那句话
  copyConfig: string
  status: { version: string; updated: string; total: string; changelog: string; counter: string }
}

export const copies: Record<LocaleKey, DocsCopy> = {
  root: {
    follow: '本页示例里的链接会跟着变',
    copyConfig: '复制配置',
    status: { version: '当前版本', updated: '更新日期', total: '规则总数', changelog: '更新日志', counter: '自 2024 年 6 月起的访问次数' }
  },
  zh_TW: {
    follow: '本頁範例裡的連結會跟著變',
    copyConfig: '複製設定',
    status: { version: '目前版本', updated: '更新日期', total: '規則總數', changelog: '更新日誌', counter: '自 2024 年 6 月起的造訪次數' }
  },
  en: {
    follow: 'The links in the examples below follow your choice',
    copyConfig: 'Copy config',
    status: { version: 'Current release', updated: 'Updated', total: 'Rules in total', changelog: 'Changelog', counter: 'Visits since June 2024' }
  }
}
