import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import locales from './locales'
import { tokenizeSearch } from './search-tokenizer.mjs'
import { describe, origin, shareTags, writeRobots } from './seo'
import { earlyScript, night } from './theme/appearance'

const component = (path: string) => fileURLToPath(new URL(`./components/${path}`, import.meta.url))

export default defineConfig({
  lastUpdated: true, // Git 页面修改时间
  title: '秋风广告规则', // 网站标题
  locales: locales.locales, // 国际化配置
  srcExclude: ['README.md'], // 排除 README.md 文件
  rewrites: { 'zh_CN/:page': ':page' }, // 简体的源文件在 zh_CN/，网址仍在根目录
  appearance: false, // 深浅色自己管，默认深色、不看系统设置，见 theme/appearance.ts
  head: [
    // 首次绘制前就定好深浅色，免得闪一下
    ['script', { id: 'awa-appearance' }, earlyScript],
    // 浏览器界面的颜色；切换深浅色时由 theme/appearance.ts 改
    ['meta', { name: 'theme-color', content: night }],
    // iPhone 加到主屏幕时的图标
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }],
    // 谷歌分析 (Google Analytics) 代码
    ['script', { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-N86HQ8Z06L' }],
    [
      'script',
      {},
      "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', 'G-N86HQ8Z06L');"
    ],
    // 自带深色，扩展不用再改；样式到位前也按深色铺底
    ['meta', { name: 'darkreader-lock' }],
    ['meta', { name: 'color-scheme', content: 'dark' }]
  ],
  themeConfig: {
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: {
            // Segment Chinese words as well as Latin tool names, in both index and browser queries.
            tokenize: tokenizeSearch
          }
        },
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详细结果',
                resetButtonTitle: '清除搜索',
                backButtonTitle: '返回',
                noResultsText: '没找到，这次真不是我们拦的',
                footer: {
                  selectText: '选择',
                  selectKeyAriaLabel: '回车键',
                  navigateText: '切换',
                  navigateUpKeyAriaLabel: '向上键',
                  navigateDownKeyAriaLabel: '向下键',
                  closeText: '关闭',
                  closeKeyAriaLabel: 'Esc 键'
                }
              }
            }
          },
          en: {
            translations: {
              button: { buttonText: 'Search docs', buttonAriaLabel: 'Search documentation' },
              modal: {
                displayDetails: 'Show detailed results',
                resetButtonTitle: 'Clear search',
                backButtonTitle: 'Back',
                noResultsText: 'Nothing found, and no, we did not block it',
                footer: {
                  selectText: 'Select',
                  selectKeyAriaLabel: 'Enter',
                  navigateText: 'Navigate',
                  navigateUpKeyAriaLabel: 'Arrow up',
                  navigateDownKeyAriaLabel: 'Arrow down',
                  closeText: 'Close',
                  closeKeyAriaLabel: 'Escape'
                }
              }
            }
          },
          zh_TW: {
            translations: {
              button: { buttonText: '搜尋文件', buttonAriaLabel: '搜尋文件' },
              modal: {
                displayDetails: '顯示詳細結果',
                resetButtonTitle: '清除搜尋',
                backButtonTitle: '返回',
                noResultsText: '找不到，這次真的不是我們攔的',
                footer: {
                  selectText: '選取',
                  selectKeyAriaLabel: 'Enter 鍵',
                  navigateText: '切換',
                  navigateUpKeyAriaLabel: '向上鍵',
                  navigateDownKeyAriaLabel: '向下鍵',
                  closeText: '關閉',
                  closeKeyAriaLabel: 'Esc 鍵'
                }
              }
            }
          }
        }
      }
    }
  },
  // 首页大标题的字体提前下载，免得先闪一下系统字体。中文是竹风体，英文是思源宋体的拉丁部分
  transformHead(context) {
    const { page, assets } = context
    const tags = shareTags(context)
    const name = page.startsWith('en/') ? 'song-latin' : 'zhufeng'
    const font = /(^|\/)index\.md$/.test(page) && assets.find(file => file.includes(`/${name}.`))
    if (font) tags.push(['link', { rel: 'preload', href: font, as: 'font', type: 'font/woff2', crossorigin: '' }])
    return tags
  },
  transformPageData: describe,
  // Cloudflare 的 Rocket Loader 会把脚本推迟到首次绘制之后，深色访客会先看到一下白底；这个属性让它别碰
  transformHtml: html => html.replaceAll('<script', '<script data-cfasync="false"'),
  sitemap: { hostname: origin },
  buildEnd: writeRobots,
  vite: {
    resolve: {
      // 页首和页尾换成自己的，其余沿用默认主题：https://vitepress.dev/guide/extending-default-theme#overriding-internal-components
      alias: [
        { find: /^.*\/VPNav\.vue$/, replacement: component('site/SiteHeader.vue') },
        { find: /^.*\/VPFooter\.vue$/, replacement: component('site/SiteFooter.vue') }
      ]
    }
  }
})
