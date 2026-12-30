import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HeadConfig, PageData, SiteConfig, TransformContext } from 'vitepress'

// 同一份源码建两次：GitHub Actions 建主站，EdgeOne 建 doc.awads.cc。两站都要留在搜索结果里，所以 canonical 各写自己的网址，不互指
export const origin = process.env.GITHUB_ACTIONS ? 'https://awavenue.top' : 'https://doc.awads.cc'

/** 页面开头第一段正文，当作搜索结果与分享卡片里的介绍。 */
function firstParagraph(markdown: string) {
  const body = markdown
    .replace(/^---\r?\n[\s\S]*?\r?\n---/, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .split(/(?:\r?\n){2,}/)
  const paragraph = body.map(block => block.trim()).find(block => /^[^\s#<:|`>（-]/.test(block))
  return paragraph
    ?.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
}

export function describe(page: PageData, { siteConfig }: { siteConfig: SiteConfig }) {
  if (page.description || page.frontmatter.layout === 'home') return
  const description = firstParagraph(readFileSync(join(siteConfig.srcDir, page.filePath), 'utf8'))
  if (description) return { description }
}

export function shareTags({ page, pageData, siteData, title, description }: TransformContext): HeadConfig[] {
  if (page === '404.md') return []
  const locale = /^(en|zh_TW)\//.exec(page)?.[1] ?? 'zh_CN'
  const url = `${origin}/${page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')}`
  const property = (name: string, content: string): HeadConfig => ['meta', { property: `og:${name}`, content }]
  return [
    // 把 ?tool=、?ref= 之类的网址并到同一页
    ['link', { rel: 'canonical', href: url }],
    property('type', 'website'),
    property('site_name', siteData.title),
    property('title', pageData.title || title),
    property('description', description),
    property('url', url),
    property('image', `${origin}/share/${locale}.jpg`),
    property('image:width', '1200'),
    property('image:height', '630'),
    property('locale', locale === 'en' ? 'en_US' : locale),
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }]
  ]
}

export function writeRobots({ outDir }: SiteConfig) {
  writeFileSync(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
}
