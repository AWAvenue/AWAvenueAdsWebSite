import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import locales from './locales'
import { tokenizeSearch } from './search-tokenizer.mjs'

const component = (path: string) => fileURLToPath(new URL(`./components/${path}`, import.meta.url))

export default defineConfig({
  lastUpdated: true, // Git 页面修改时间
  title: '秋风广告规则', // 网站标题
  locales: locales.locales, // 国际化配置
  srcExclude: ['README.md'], // 排除 README.md 文件
  head: [
    // 浏览器界面的颜色；切到浅色时由 SiteHeader.vue 改
    ['meta', { name: 'theme-color', content: '#101418' }],
    // 谷歌分析 (Google Analytics) 代码
    ['script', { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-N86HQ8Z06L' }],
    [
      'script',
      {},
      "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', 'G-N86HQ8Z06L');"
    ],
    // 声明深色支持
    ['meta', { name: 'darkreader-lock' }],
    ['meta', { name: 'color-scheme', content: 'dark light' }]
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
  // 首页标题用的手写字体很小，提前下载，免得先闪一下系统字体
  transformHead({ page, assets }) {
    const font = assets.find(file => /zhufeng\.[\w-]+\.woff2$/.test(file))
    if (font && /(^|\/)index\.html$/.test(page)) return [['link', { rel: 'preload', href: font, as: 'font', type: 'font/woff2', crossorigin: '' }]]
  },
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
