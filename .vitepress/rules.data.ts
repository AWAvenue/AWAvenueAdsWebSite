// 构建时从官方仓库读规则文件，算出版本、更新日期和三类规则数量。
// 页面直接用构建结果，访客浏览器不用再发请求；部署工作流每天定时重建一次保持新鲜。
// 构建机连不上 GitHub 时退回 rules.snapshot.json（用 npm run snapshot 更新）。
import { loadRules } from './rules.source.mjs'
import snapshot from './rules.snapshot.json'

export type RuleStats = {
  version: string
  updated: string
  ads: number
  privacy: number
  unwelcome: number
}

declare const data: RuleStats
export { data }

export default {
  async load(): Promise<RuleStats> {
    try {
      return (await loadRules()).stats as RuleStats
    } catch (error) {
      console.warn(`[rules.data] 使用快照：${error}`)
      return snapshot.stats
    }
  }
}
