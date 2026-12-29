import type { LocaleKey } from '../shared/locale'

type Link = { text: string; link: string }

export type SiteCopy = {
  brand: string
  nav: string
  theme: string
  language: string
  about: string
  columns: Array<{ title: string; links: Link[] }>
  rules: string
  docs: string
}

const repo = 'https://github.com/TG-Twilight/AWAvenue-Ads-Rule'

export const copies: Record<LocaleKey, SiteCopy> = {
  root: {
    brand: '秋风广告规则',
    nav: '主导航',
    theme: '开关路灯（切换深浅色）',
    language: '切换语言',
    about: '秋风广告规则（AWAvenue-Ads-Rule）。个人项目，随缘维护，欢迎 Issue 与 PR。',
    columns: [
      {
        title: '使用',
        links: [
          { text: '订阅规则', link: '/Sub.html' },
          { text: '教程', link: '/Knowledge.html' },
          { text: '排障', link: '/Trouble.html' }
        ]
      },
      {
        title: '交流',
        links: [
          { text: 'Telegram 频道', link: 'https://t.me/AWAvenueAdsRule' },
          { text: 'Telegram 群组', link: 'https://t.me/AWAvenueAdsChat' },
          { text: 'GitHub Issues', link: `${repo}/issues` }
        ]
      },
      {
        title: '项目',
        links: [
          { text: '收录标准', link: '/About.html#criteria' },
          { text: '更新日志', link: `${repo}/blob/main/assets/README_Update.md` },
          { text: '捐赠', link: '/Donate.html' },
          { text: '鸣谢', link: '/Thank.html' }
        ]
      }
    ],
    rules: '规则',
    docs: '原创文档'
  },
  zh_TW: {
    brand: '秋風廣告規則',
    nav: '主選單',
    theme: '開關路燈（切換深淺色）',
    language: '切換語言',
    about: '秋風廣告規則（AWAvenue-Ads-Rule）。個人專案，隨緣維護，歡迎 Issue 與 PR。',
    columns: [
      {
        title: '使用',
        links: [
          { text: '訂閱規則', link: '/Sub.html' },
          { text: '教學', link: '/Knowledge.html' },
          { text: '疑難排解', link: '/Trouble.html' }
        ]
      },
      {
        title: '交流',
        links: [
          { text: 'Telegram 頻道', link: 'https://t.me/AWAvenueAdsRule' },
          { text: 'Telegram 群組', link: 'https://t.me/AWAvenueAdsChat' },
          { text: 'GitHub Issues', link: `${repo}/issues` }
        ]
      },
      {
        title: '專案',
        links: [
          { text: '收錄標準', link: '/About.html#criteria' },
          { text: '更新日誌', link: `${repo}/blob/main/assets/README_Update.md` },
          { text: '捐贈', link: '/Donate.html' },
          { text: '感謝名單', link: '/Thank.html' }
        ]
      }
    ],
    rules: '規則',
    docs: '原創文件'
  },
  en: {
    brand: 'AWAvenue Ads Rule',
    nav: 'Main navigation',
    theme: 'Switch the street lamp (light or dark theme)',
    language: 'Change language',
    about: '秋风广告规则 (AWAvenue-Ads-Rule). A personal project, maintained at leisure. Issues and pull requests are welcome.',
    columns: [
      {
        title: 'Use',
        links: [
          { text: 'Subscribe', link: '/Sub.html' },
          { text: 'Guides', link: '/Knowledge.html' },
          { text: 'Troubleshooting', link: '/Trouble.html' }
        ]
      },
      {
        title: 'Community',
        links: [
          { text: 'Telegram channel', link: 'https://t.me/AWAvenueAdsRule' },
          { text: 'Telegram group', link: 'https://t.me/AWAvenueAdsChat' },
          { text: 'GitHub Issues', link: `${repo}/issues` }
        ]
      },
      {
        title: 'Project',
        links: [
          { text: 'What gets listed', link: '/About.html#criteria' },
          { text: 'Changelog', link: `${repo}/blob/main/assets/README_Update.md` },
          { text: 'Donate', link: '/Donate.html' },
          { text: 'Thanks', link: '/Thank.html' }
        ]
      }
    ],
    rules: 'Rules',
    docs: 'Original documentation'
  }
}
