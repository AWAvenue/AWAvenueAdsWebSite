import { defineConfig } from 'vitepress'
import { siteSidebar } from '../tutorials.mjs'

export default defineConfig({
  lang: 'en-US',
  title: 'AWAvenue Ads Rule',
  description: 'Clears rogue ads out of Chinese mobile apps by cutting their requests at the network layer. Works on phones, TVs and routers.',

  themeConfig: {
    nav: nav(),
    notFound: { title: 'Page not found', quote: 'This page got blocked as an ad.', linkText: 'Back to home', linkLabel: 'Back to home' },
    sidebar: siteSidebar('en'),
    sidebarMenuLabel: 'Contents',
    lastUpdated: { text: 'Page updated', formatOptions: { dateStyle: 'medium', forceLocale: true } },
    editLink: { pattern: 'https://github.com/AWAvenue/AWAvenueAdsWebSite/edit/main/:path', text: 'Edit this page on GitHub' }
  }
})

function nav() {
  return [
    { text: 'Subscribe', link: '/en/Sub.html', activeMatch: '(^|/)Sub\\.md$' },
    { text: 'Guides', link: '/en/Knowledge.html', activeMatch: '(^|/)(Knowledge|AdGuard|AdGuardHome|Coexist|Mihomo|QuantumultX|ShadowRocket|Loon|Surge|SingBox|MosDNS)\\.md$' },
    { text: 'Help', link: '/en/Trouble.html', activeMatch: '(^|/)Trouble\\.md$' },
    { text: 'About', link: '/en/About.html', activeMatch: '(^|/)(About|Support|Thank|Donate|Protocol)\\.md$' }
  ]
}
