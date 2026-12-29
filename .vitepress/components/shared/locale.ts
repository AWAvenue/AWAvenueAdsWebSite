import { computed } from 'vue'
import { useData } from 'vitepress'

export type LocaleKey = 'root' | 'zh_TW' | 'en'

export const locales: Array<{ key: LocaleKey; prefix: string; short: string; label: string; lang: string }> = [
  { key: 'root', prefix: '', short: '简体', label: '简体中文', lang: 'zh-CN' },
  { key: 'zh_TW', prefix: '/zh_TW', short: '繁體', label: '繁體中文', lang: 'zh-TW' },
  { key: 'en', prefix: '/en', short: 'EN', label: 'English', lang: 'en-US' }
]

/** 当前语言：key 用来取文案，path 给站内地址加上语言前缀。 */
export function useLocale() {
  const { localeIndex } = useData()
  const locale = computed(() => locales.find(item => item.key === localeIndex.value) ?? locales[0])
  const key = computed(() => locale.value.key)
  const path = (link: string) => `${locale.value.prefix}${link}`
  return { locale, key, path }
}
