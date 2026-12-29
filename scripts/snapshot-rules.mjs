// 更新 .vitepress/rules.snapshot.json：构建机连不上 GitHub 时，网站用这份快照。
import { writeFile } from 'node:fs/promises'
import { loadRules, packRules } from '../.vitepress/rules.source.mjs'

const { stats, rules } = await loadRules()
await writeFile(new URL('../.vitepress/rules.snapshot.json', import.meta.url), `${JSON.stringify({ stats, sheet: packRules(rules) }, null, 2)}\n`)
console.log(`${stats.version}（${stats.updated}）：${rules.length} 条`)
