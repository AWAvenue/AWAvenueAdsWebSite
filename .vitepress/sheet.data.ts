// 整份规则的缩印数据，首页的墨条画和域名查询用。格式见 rules.source.mjs 的 packRules。
import { loadRules, packRules } from './rules.source.mjs'
import snapshot from './rules.snapshot.json'

declare const data: string
export { data }

export default {
  async load(): Promise<string> {
    try {
      return packRules((await loadRules()).rules)
    } catch (error) {
      console.warn(`[sheet.data] 使用快照：${error}`)
      return snapshot.sheet
    }
  }
}
