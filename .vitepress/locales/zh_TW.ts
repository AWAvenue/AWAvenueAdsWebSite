import { defineConfig } from 'vitepress'
import { siteSidebar } from '../tutorials.mjs'

export default defineConfig({
  lang: 'zh-TW',
  title: '秋風廣告規則',
  description: '專注清理中文網路中行動端的流氓廣告，在網路層斷開請求。手機、電視、路由器都能用，訂閱一次，之後自動更新。',

  themeConfig: {
    nav: nav(),
    notFound: { title: '頁面不見了', quote: '這個頁面被當成廣告攔截了。', linkText: '回首頁', linkLabel: '回首頁' },
    sidebar: siteSidebar('zh_TW'),
    sidebarMenuLabel: '目錄',
    docFooter: { prev: '上一篇', next: '下一篇' },
    lastUpdated: { text: '頁面更新', formatOptions: { dateStyle: 'medium', forceLocale: true } },
    outline: { label: '本頁內容' },
    returnToTopLabel: '回到頂部',
    editLink: { pattern: 'https://github.com/AWAvenue/AWAvenueAdsWebSite/edit/main/:path', text: '在 GitHub 中編輯此頁' }
  }
})

function nav() {
  return [
    { text: '訂閱', link: '/zh_TW/Sub.html', activeMatch: '(^|/)Sub\\.md$' },
    { text: '教學', link: '/zh_TW/Knowledge.html', activeMatch: '(^|/)(Knowledge|AdGuard|AdGuardHome|Coexist|Mihomo|QuantumultX|ShadowRocket|Loon|Surge|SingBox|MosDNS)\\.md$' },
    { text: '疑難排解', link: '/zh_TW/Trouble.html', activeMatch: '(^|/)Trouble\\.md$' },
    { text: '關於', link: '/zh_TW/About.html', activeMatch: '(^|/)(About|Support|Thank|Donate|Protocol)\\.md$' }
  ]
}
