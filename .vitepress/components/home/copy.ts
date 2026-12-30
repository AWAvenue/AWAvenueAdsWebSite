import type { LocaleKey } from '../shared/locale'

const newIssue = 'https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose'

type Problem = { title: string; steps: string[] } // steps 里可以带链接

export type HomeCopy = {
  road: { scene: string; lamp: string }
  hero: { name: string; say: string; lede: string; subscribe: string; guides: string; stamp: string; stampUnit: string }
  cut: { title: string; body: string }
  subscribe: { title: string; body: string }
  print: { title: string; body: (count: number) => string }
  after: { title: string; rows: Array<{ icon: string; name: string; text: string }> }
  limits: { title: string; rows: Array<{ name: string; text: string }> }
  fame: string
  trouble: { title: string; body: string; more: string; problems: Problem[] }
  donate: { title: string; body: string; go: string }
  end: string
}

export const copies: Record<LocaleKey, HomeCopy> = {
  root: {
    road: { scene: '傍晚的乡间小路，电线杆和路灯', lamp: '开关路灯（切换深浅色）' },
    hero: {
      name: '秋风广告规则',
      say: '干掉所有无良广告',
      lede: '专注清理中文网络中移动端的流氓广告，在网络层断开请求。手机、电视、路由器都能用，订阅一次，此后自动更新。',
      subscribe: '订阅规则',
      guides: '查看教程',
      stamp: '规则上次更新的日期',
      stampUnit: '条'
    },
    cut: {
      title: '广告从哪里来，就在哪里断开',
      body: '摇一摇、牛皮癣、未经允许就私自下载几十兆素材的，统统算无良广告。它们都要先联网，过滤工具照着秋风广告规则的名单拒绝连接，广告便加载不出来。'
    },
    subscribe: { title: '订阅规则', body: '选工具，定范围，复制链接。三步都在这里，不用来回翻页。' },
    print: { title: '整份规则，一页就能印完', body: count => `一段墨就是一条规则，${count} 条全在这里，只有几十 KB。旧手机、低配路由器都带得动。` },
    after: {
      title: '订阅之后',
      rows: [
        { icon: 'dizzy', name: '手机应用', text: '烦人的「摇一摇」广告消失' },
        { icon: '404', name: '图文阅读', text: '列表、文中、文末的广告流无法加载' },
        { icon: 'music', name: '视频播放', text: '自动播放的广告视频绝迹' },
        { icon: 'fail', name: '电视盒子', text: '开机广告消失，电视同理' },
        { icon: 'pack', name: '存储空间', text: '多出一点，素材不再下载' }
      ]
    },
    limits: {
      title: '拦不了的',
      rows: [
        { name: '与正文同域名的广告', text: '拦掉它，正文也会一起消失' },
        { name: '广告位留下的空白', text: '内容没了，框还在' },
        { name: '看广告领奖励', text: '不在考虑范围内' },
        { name: '只是名字像广告的域名', text: '没有抓包或实测证据就不收，宁漏勿杀' }
      ]
    },
    fame: '也是众多优秀广告规则与相关项目的上游。',
    trouble: {
      title: '出了问题，照着查',
      body: '大多数情况两三步就能定位。仍未解决再提交反馈，附上域名与复现步骤。',
      more: '完整的排障步骤',
      problems: [
        {
          title: '广告还在',
          steps: [
            '打开过滤工具的日志，确认这个 App 的请求经过了它。没有记录，说明流量绕开了过滤工具。',
            '关闭系统的「私人 DNS」与浏览器的「安全 DNS」，再试一次。',
            `日志里有请求、但没有被拦：在上面查一下域名。未收录的，欢迎<a href="${newIssue}">提交漏拦反馈</a>。`
          ]
        },
        {
          title: '某个功能不能用了',
          steps: [
            '只停用秋风广告规则，重试同一个操作。问题仍在，就与规则无关。',
            '从日志里找到被拦的域名，单独放行它。',
            '收不到推送、App 不能更新，多半是「不受欢迎」这一类，关掉它再重新复制链接即可。'
          ]
        },
        {
          title: '开启后完全断网',
          steps: [
            '停用最近改动的模块或配置，先恢复到能上网的状态。',
            'Android 上同时用着 AdGuard 和代理客户端的，两者会争用 VPN，照<a href="/Coexist.html">《Android 共存》</a>一篇调整。'
          ]
        }
      ]
    },
    donate: { title: '规则免费，捐赠随缘', body: '抓域名、测拦截、写教程，都要花时间。觉得好用，就请我们喝杯咖啡吧。', go: '前往捐赠' },
    end: '山路尽头的积云，也就是 logo 里的那片天空'
  },
  zh_TW: {
    road: { scene: '傍晚的鄉間小路，電線杆和路燈', lamp: '開關路燈（切換深淺色）' },
    hero: {
      name: '秋風廣告規則',
      say: '消除所有無良廣告',
      lede: '專注清理中文網路中行動端的流氓廣告，在網路層斷開請求。手機、電視、路由器都能用，訂閱一次，之後自動更新。',
      subscribe: '訂閱規則',
      guides: '查看教學',
      stamp: '規則上次更新的日期',
      stampUnit: '條'
    },
    cut: {
      title: '廣告從哪裡來，就在哪裡斷開',
      body: '搖一搖、牛皮癬、未經允許就私自下載幾十 MB 素材的，統統算無良廣告。它們都要先連網，過濾工具照著秋風廣告規則的名單拒絕連線，廣告便載入不出來。'
    },
    subscribe: { title: '訂閱規則', body: '選工具，定範圍，複製連結。三步都在這裡，不用來回翻頁。' },
    print: { title: '整份規則，一頁就能印完', body: count => `一段墨就是一條規則，${count} 條全在這裡，只有幾十 KB。舊手機、低階路由器都帶得動。` },
    after: {
      title: '訂閱之後',
      rows: [
        { icon: 'dizzy', name: '手機應用', text: '煩人的「搖一搖」廣告消失' },
        { icon: '404', name: '圖文閱讀', text: '列表、文中、文末的廣告都載入不了' },
        { icon: 'music', name: '影片播放', text: '自動播放的廣告影片絕跡' },
        { icon: 'fail', name: '電視盒', text: '開機廣告消失，電視同理' },
        { icon: 'pack', name: '儲存空間', text: '多出一點，素材不再下載' }
      ]
    },
    limits: {
      title: '攔不了的',
      rows: [
        { name: '與內文同網域的廣告', text: '攔掉它，內文也會一起消失' },
        { name: '廣告位留下的空白', text: '內容沒了，框還在' },
        { name: '看廣告領獎勵', text: '不在考量範圍內' },
        { name: '只是名字像廣告的網域', text: '沒有封包擷取或實測證據就不收，寧漏勿殺' }
      ]
    },
    fame: '也是眾多優秀廣告規則與相關專案的上游。',
    trouble: {
      title: '出了問題，照著查',
      body: '大多數情況兩三步就能找到原因。仍未解決再回報，附上網域與重現步驟。',
      more: '完整的疑難排解步驟',
      problems: [
        {
          title: '廣告還在',
          steps: [
            '開啟過濾工具的紀錄，確認這個應用程式的請求經過了它。沒有紀錄，表示流量繞過了過濾工具。',
            '關閉系統的「私人 DNS」與瀏覽器的「安全 DNS」，再試一次。',
            `紀錄裡有請求、但沒有被攔：在上面查一下網域。未收錄的，歡迎<a href="${newIssue}">回報漏攔</a>。`
          ]
        },
        {
          title: '某個功能不能用了',
          steps: [
            '只停用秋風廣告規則，重試同一個操作。問題仍在，就與規則無關。',
            '從紀錄裡找到被攔的網域，單獨放行它。',
            '收不到推播、應用程式不能更新，多半是「不受歡迎」這一類，關掉它再重新複製連結即可。'
          ]
        },
        {
          title: '開啟後完全斷網',
          steps: [
            '停用最近改動的模組或設定，先恢復到能上網的狀態。',
            'Android 上同時用著 AdGuard 和代理用戶端的，兩者會爭用 VPN，照<a href="/zh_TW/Coexist.html">《Android 共存》</a>一篇調整。'
          ]
        }
      ]
    },
    donate: { title: '規則免費，捐贈隨緣', body: '抓網域、測攔截、寫教學，都要花時間。覺得好用，就請我們喝杯咖啡吧。', go: '前往捐贈' },
    end: '山路盡頭的積雲，也就是 logo 裡的那片天空'
  },
  en: {
    road: { scene: 'A country road at dusk, with power lines and a street lamp', lamp: 'Switch the street lamp (light or dark theme)' },
    hero: {
      name: 'AWAvenue Ads Rule',
      say: 'Eliminate all malicious ads',
      lede: 'Clears rogue ads out of Chinese mobile apps by cutting their requests at the network layer. Works on phones, TVs and routers. Subscribe once, and updates arrive on their own.',
      subscribe: 'Get the rules',
      guides: 'Read the guides',
      stamp: 'Date of the last rule update',
      stampUnit: 'rules'
    },
    cut: {
      title: 'Cut the ad off where it comes from',
      body: 'Shake-to-open ads, ads plastered everywhere, ads that quietly download tens of megabytes: all malicious. They need the network first. Your filter checks AWAvenue Ads Rule, refuses the connection, and the ad never loads.'
    },
    subscribe: { title: 'Subscribe', body: 'Pick a tool, set the scope, copy the link. All three steps are right here.' },
    print: {
      title: 'The whole list prints on one page',
      body: count => `Every bar of ink is one rule. All ${count} are here, in a few dozen KB. Old phones and low-end routers handle it easily.`
    },
    after: {
      title: 'Once subscribed',
      rows: [
        { icon: 'dizzy', name: 'Phone apps', text: 'Shake-to-open ads are gone' },
        { icon: '404', name: 'Reading', text: 'Ads in feeds and articles fail to load' },
        { icon: 'music', name: 'Video', text: 'No more ads that play by themselves' },
        { icon: 'fail', name: 'TV boxes', text: 'Boot ads disappear, on TVs as well' },
        { icon: 'pack', name: 'Storage', text: 'A little more, as creatives stop downloading' }
      ]
    },
    limits: {
      title: 'What it cannot block',
      rows: [
        { name: 'Ads on the same domain as the content', text: 'Block them and the content goes too' },
        { name: 'The empty space left behind', text: 'The ad is gone, the frame stays' },
        { name: 'Watch an ad for a reward', text: 'Out of scope' },
        { name: 'Domains that only look like ads', text: 'No packet capture or live test, no entry. A miss beats a false positive' }
      ]
    },
    fame: 'Also an upstream of many excellent ad-blocking lists and related projects.',
    trouble: {
      title: 'If something goes wrong',
      body: 'Two or three steps usually find the cause. If not, send a report with the domain and how to reproduce it.',
      more: 'All troubleshooting steps',
      problems: [
        {
          title: 'Ads are still there',
          steps: [
            "Open your filter's log and check that this app's requests pass through it. No entries means the traffic goes around the filter.",
            'Turn off Private DNS on the system and secure DNS in the browser, then try again.',
            `The request is logged but not blocked: look the domain up above. If it is not listed, please <a href="${newIssue}">report the miss</a>.`
          ]
        },
        {
          title: 'Something stopped working',
          steps: [
            'Disable only AWAvenue Ads Rule and repeat the same action. If the problem remains, the rules are not the cause.',
            'Find the blocked domain in the log and allow just that one.',
            'Missing push messages or app updates usually come from the Unwanted category. Turn it off and copy the link again.'
          ]
        },
        {
          title: 'No connection at all',
          steps: [
            'Disable the module or config you changed last to get back online.',
            'On Android, AdGuard and a proxy client compete for the VPN. See <a href="/en/Coexist.html">Android coexistence</a>.'
          ]
        }
      ]
    },
    donate: { title: 'Free rules, optional coffee', body: 'Capturing domains, testing blocks and writing guides all take time. If the rules help you, buy us a coffee.', go: 'Donate' },
    end: 'Cumulus over the end of a mountain road, the sky in our logo'
  }
}
