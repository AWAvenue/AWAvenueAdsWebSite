// 首页的季节彩蛋。每年到了日子自动出现，过了自动收起；素材和脚本只在当季加载。
// 新增一个：写一个导出 start(host) 的模块，在这里登记日期、开关图标和三语文案。

export interface SeasonHost {
  stage: HTMLElement // 画布放这里
  layout: HTMLElement // 首页根元素
  shelf: HTMLElement // 现况条，可以往上面落东西
  hint: string // 雪人头上冒出来的那句话
  play: (look: number, resume: () => void) => void // 打开小游戏，关掉后调用 resume
}

export interface Season {
  id: string
  from: [month: number, day: number]
  to: [month: number, day: number] // 含当天；早于 from 表示跨年
  load: () => Promise<{ start: (host: SeasonHost) => () => void }>
  icon: string // 24×24 描边路径
  labels: Record<string, { on: string; off: string; hint: string }>
}

export const seasons: Season[] = [
  {
    id: 'snow',
    from: [12, 1],
    to: [2, 29],
    load: () => import('./snow'),
    icon: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.8 12 6.3l2.5-2.5M9.5 20.2l2.5-2.5 2.5 2.5M3.6 10.6 7 9.7l-.9-3.4M20.4 13.4l-3.4.9.9 3.4M6.1 17.7l.9-3.4-3.4-.9M17.9 6.3 17 9.7l3.4.9',
    labels: {
      'zh-CN': { on: '让雪停一会儿', off: '再下一场雪', hint: '点我去滑雪' },
      'zh-TW': { on: '讓雪停一下', off: '再下一場雪', hint: '點我去滑雪' },
      'en-US': { on: 'Stop the snow', off: 'Let it snow', hint: 'Tap me to ski' }
    }
  }
]

/** 按访客本地日期找当季彩蛋。 */
export function currentSeason(now = new Date()) {
  const today = (now.getMonth() + 1) * 100 + now.getDate()
  return seasons.find(({ from, to }) => {
    const start = from[0] * 100 + from[1]
    const end = to[0] * 100 + to[1]
    return start <= end ? today >= start && today <= end : today >= start || today <= end
  })
}
