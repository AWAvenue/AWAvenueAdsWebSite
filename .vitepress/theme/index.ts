// https://vitepress.dev/guide/custom-theme
// 页首和页尾是用别名换掉默认主题的 VPNav、VPFooter，见 config.mts 末尾。
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import MihomoConfig from '../components/docs/MihomoConfig.vue'
import RuleChoice from '../components/docs/RuleChoice.vue'
import RuleLink from '../components/docs/RuleLink.vue'
import SiteStatus from '../components/docs/SiteStatus.vue'
import { keepAppearance } from './appearance'
import './style.css'

export default <Theme>{
  extends: DefaultTheme,
  setup: keepAppearance,
  enhanceApp: ({ app }) => {
    // 教程页里直接写标签用。首页、订阅页、排障页的大件在各自的 Markdown 里引入，别的页面不用跟着下载
    app.component('MihomoConfig', MihomoConfig)
    app.component('RuleChoice', RuleChoice)
    app.component('RuleLink', RuleLink)
    app.component('SiteStatus', SiteStatus)
  }
}
