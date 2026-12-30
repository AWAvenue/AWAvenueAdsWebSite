import { defineConfig } from 'vitepress'
import { siteSidebar } from '../tutorials.mjs'

export default defineConfig({
  lang: 'zh-CN',
  description: '专注清理中文网络中移动端的流氓广告，在网络层断开请求。手机、电视、路由器都能用，订阅一次，此后自动更新。',

  themeConfig: {
    nav: nav(),
    notFound: { title: '页面不见了', quote: '这个页面被当成广告拦截了。', linkText: '回首页', linkLabel: '回首页' },
    sidebar: siteSidebar('root'),
    sidebarMenuLabel: '目录',
    docFooter: { prev: '上一篇', next: '下一篇' },
    lastUpdated: { text: '页面更新', formatOptions: { dateStyle: 'medium', forceLocale: true } },
    outline: { label: '本页内容' },
    returnToTopLabel: '回到顶部',
    editLink: { pattern: 'https://github.com/AWAvenue/AWAvenueAdsWebSite/edit/main/:path', text: '在 GitHub 中编辑本页' }
  }
})

function nav() {
  return [
    { text: '订阅', link: '/Sub.html', activeMatch: '(^|/)Sub\\.md$' },
    { text: '教程', link: '/Knowledge.html', activeMatch: '(^|/)(Knowledge|AdGuard|AdGuardHome|Coexist|Mihomo|QuantumultX|ShadowRocket|Loon|Surge|SingBox|MosDNS)\\.md$' },
    { text: '排障', link: '/Trouble.html', activeMatch: '(^|/)Trouble\\.md$' },
    { text: '关于', link: '/About.html', activeMatch: '(^|/)(About|Support|Thank|Donate|Protocol)\\.md$' }
  ]
}
