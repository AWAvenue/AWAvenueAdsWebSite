// 找出站内会用思源宋体显示的字。直接运行会把字表写进 theme/fonts/，再由 subset-fonts.py 切字体。
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const fonts = '.vitepress/theme/fonts'
// 下面这些地方用 --awa-serif：标题、提示框标题、侧栏组名、总览页的教程名、上下篇
const tagged = [
  /<(h[1-3]|summary)\b[^>]*>([\s\S]*?)<\/\1>/g,
  /<(p) class="[^"]*custom-block-title[^"]*"[^>]*>([\s\S]*?)<\/\1>/g,
  /<(h2|p|span) class="[^"]*\b(?:text|title)\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g,
  /<(div) class="guides">([\s\S]*?)<\/\1>/g
]
// 互动后才出现的字，建置结果里没有，从文案里取
const copies = ['home', 'rules', 'subscribe'].map(name => `.vitepress/components/${name}/copy.ts`)
const fields = /\b(?:title|name|say|full|ads|noPrivacy|noUnwelcome|single|listed|missing)\s*:\s*(['"])(.*?)\1|\bnear:.*`(.*)`/g

const skip = char => (char >= ' ' && char <= '~') || /[\s\u200b-\u2060\ufe0f]|\p{Extended_Pictographic}/u.test(char)

export async function readFontText(sourceDir = process.cwd(), distDir = join(sourceDir, '.vitepress/dist')) {
  const text = { sc: new Set(), tc: new Set() }
  const add = (key, string) => {
    for (const char of string) if (!skip(char)) text[key].add(char)
  }
  for (const [key, folder] of [['sc', ''], ['sc', 'en'], ['tc', 'zh_TW']]) {
    for (const file of await readdir(join(distDir, folder))) {
      if (!file.endsWith('.html')) continue
      const html = await readFile(join(distDir, folder, file), 'utf8')
      for (const pattern of tagged) {
        for (const match of html.matchAll(pattern)) {
          add(key, match[2].replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(code)).replace(/&\w+;/g, ''))
        }
      }
    }
  }
  for (const file of copies) {
    const source = await readFile(join(sourceDir, file), 'utf8')
    const taiwan = source.indexOf('\n  zh_TW: {')
    for (const match of source.matchAll(fields)) add(match.index > taiwan ? 'tc' : 'sc', match[2] ?? match[3])
  }
  for (const [key, file] of [['sc', 'zh_CN'], ['tc', 'zh_TW']]) {
    const source = await readFile(join(sourceDir, `.vitepress/locales/${file}.ts`), 'utf8')
    add(key, source.match(/notFound: \{ title: '(.*?)'/)?.[1] ?? '')
  }
  return { sc: [...text.sc].sort().join(''), tc: [...text.tc].sort().join('') }
}

/** 页面用到、但字体里还没有的字。 */
export async function missingGlyphs(sourceDir, distDir) {
  const text = await readFontText(sourceDir, distDir)
  const missing = {}
  for (const key of ['sc', 'tc']) {
    const have = new Set(await readFile(join(sourceDir, fonts, `song-${key}.txt`), 'utf8'))
    missing[key] = [...text[key]].filter(char => !have.has(char)).join('')
  }
  return missing
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const text = await readFontText()
  for (const key of ['sc', 'tc']) {
    await writeFile(join(fonts, `song-${key}.txt`), text[key])
    console.log(`song-${key}.txt: ${[...text[key]].length} characters`)
  }
}
