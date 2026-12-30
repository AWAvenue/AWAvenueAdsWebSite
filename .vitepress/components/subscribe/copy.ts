import type { LocaleKey } from '../shared/locale'
import type { SourceId, VariantId } from '../../SubData'

type Import = { steps: string[]; tip?: string }

export type SubscribeCopy = {
  pick: { title: string; note: string }
  scope: { title: string; note: string }
  take: { title: string }
  kinds: Record<'ads' | 'privacy' | 'unwelcome', { name: string; help: string; rides: string[] }>
  always: string
  block: (kind: string) => string
  request: string
  tool: string
  server: string
  plans: Record<VariantId | 'single', string>
  unit: string
  copy: string
  copied: string
  copyFailed: string
  formatLabel: string
  sourceLabel: string
  formats: Record<string, string>
  sources: Record<SourceId, string>
  importTo: (name: string) => string
  guideOf: (name: string) => string
  names?: Record<string, string>
  imports: Record<string, Import> // 先按格式找，再按工具找
  donate: { title: string; body: string; go: string }
}

const sameFormats = { clashClassical: 'Classical', clashMrs: 'MRS', clash: 'YAML', surgeRuleSet: 'RULE-SET', surgeDomainSet: 'DOMAIN-SET', routerosAdlist: 'AdList' }

export const copies: Record<LocaleKey, SubscribeCopy> = {
  root: {
    pick: { title: '你用的工具', note: '浏览器扩展与李跳跳一类的点击工具不适用' },
    scope: { title: '要拦的范围', note: '拿不准就全开' },
    take: { title: '复制，然后导入' },
    kinds: {
      ads: { name: '广告', help: '投放、竞价、素材、监测归因', rides: ['开屏广告', '竞价请求', '信息流广告', '素材下载', '激励视频', '点击归因', '弹窗广告', '曝光上报'] },
      privacy: { name: '隐私', help: '统计埋点、遥测、崩溃收集、设备指纹', rides: ['启动埋点', '设备指纹', '崩溃日志', '停留时长', '遥测心跳', '使用习惯'] },
      unwelcome: { name: '不受欢迎', help: '强制更新、P2P/PCDN、推送、云控下发', rides: ['强制更新', 'P2P 上传', '推送通道', '云控下发', 'PCDN 节点'] }
    },
    always: '常开',
    block: kind => `拦截${kind}`,
    request: 'App 发出的请求',
    tool: '过滤工具',
    server: '服务器',
    plans: { full: '完整防护', ads: '纯广告', noPrivacy: '广告＋不受欢迎', noUnwelcome: '广告＋隐私', single: '补充列表' },
    unit: '条规则',
    copy: '复制订阅链接',
    copied: '已复制',
    copyFailed: '没能写入剪贴板，请选中上面的链接手动复制',
    formatLabel: '格式',
    sourceLabel: '下载线路',
    formats: { ...sameFormats, surgeModule: '模块', routeros: '脚本' },
    sources: { ghraw: 'GitHub 官方', uura: '王富贵 · 国内推荐', cxplay: 'CXPLAY', jsdelivr: 'jsDelivr' },
    importTo: name => `导入 ${name}`,
    guideOf: name => `${name} 的完整教程`,
    names: { adguardReplenish: 'AdGuard 补充' },
    donate: { title: '规则免费，捐赠随缘', body: '抓域名、测拦截、写教程，都要花时间。觉得好用，就请我们喝杯咖啡吧。', go: '前往捐赠' },
    imports: {
      adguard: {
        steps: ['打开「防护 → DNS 保护 → DNS 过滤器」。', '添加自定义过滤器，粘贴链接。', '保存并启用，规则数不为零即已生效。'],
        tip: '链接要填在 DNS 过滤器里，不是 DNS 服务器地址栏。'
      },
      adguardHome: {
        steps: ['打开「过滤器 → DNS 黑名单」。', '「添加黑名单 → 添加一个自定义列表」，粘贴链接。', '保存后确认列表已启用。'],
        tip: '内置列表里的 AWAvenue Ads Rule 就是秋风广告规则，也可以直接勾选。'
      },
      clash: {
        steps: ['到教程页生成配置片段，链接已经替你填好。', '用客户端的「覆写」或「合并」功能加入配置。', '规则那一行放在 MATCH 之前，然后重载。'],
        tip: '拿不准格式就选 Classical。它是规则集，不能当代理订阅导入。'
      },
      singbox: { steps: ['在 route.rule_set 里添加远程规则集，填入链接。', '在 dns.rules 里引用它，动作设为 reject。', '检查配置后重启。'] },
      shadowrocket: { steps: ['打开「配置 → 模块」。', '添加模块，粘贴链接，下载并启用。', '全局路由选「配置」，开启连接。'], tip: '模块只含域名规则，不需要证书或 MitM。' },
      quantumultX: { steps: ['打开「分流 → 资源规则」。', '添加远程分流资源，粘贴链接，策略选 reject。', '打开自动更新，保存。'], tip: '资源解析器保持关闭。' },
      loon: { steps: ['打开配置页的「插件」。', '添加远程插件，粘贴链接，下载并启用。', '以自动分流模式启动。'], tip: '后缀虽是 .module，但它是 Loon 插件，不要填到分流订阅里。' },
      surge: { steps: ['把链接加进 [Rule]，策略选 REJECT。', '放在 FINAL 之前。', '重载配置。'], tip: 'RULE-SET 与 DOMAIN-SET 的文件格式不同，链接不能混用。' },
      surgeModule: { steps: ['打开「模块」，选择从 URL 安装。', '粘贴链接，启用。'], tip: '不用改 [Rule]，适合用着托管配置的人。Surfboard 请用前两种格式。' },
      hosts: { steps: ['在 AdAway 的 hosts 来源里添加链接。', '更新并应用。'], tip: 'hosts 没有通配，子域名只会拦列表里写到的那些。' },
      mosdns: { steps: ['下载列表到配置目录。', '用 domain_set 加载。', '在缓存与转发之前加一步 reject 3，重启。'] },
      dnsmasq: { steps: ['下载文件，放进 conf-dir，或者用 conf-file= 引入。', '重启 dnsmasq。'] },
      smartdns: { steps: ['下载文件到本机。', '用 conf-file 引入。', '重启 SmartDNS。'], tip: '它是配置片段，不能当 domain-set 的域名列表用。' },
      routeros: { steps: ['在终端执行 /ip dns adlist add url=链接。', '查看 adlist 的条目数，不为零即已生效。'], tip: 'AdList 需要 RouterOS 7.15 起；更旧的版本改用脚本。' },
      routerosScript: { steps: ['下载脚本，它是一串 ip dns static add 命令。', '在终端里执行。', '以后更新前，先删掉上次加的静态项。'], tip: '能用 AdList 就用 AdList，不必手动清理。' },
      adclose: { steps: ['打开链接，下载规则文件。', '在 AdClose 模块里导入。'] },
      geosite: { steps: ['这是源文本，自行编译成 geosite.dat 后使用。', '不想编译，用 elysias123/geosite 做好的文件。', '分类写 geosite:category-ads-AWAvenueAdsRule。'] },
      adguardReplenish: { steps: ['先按 AdGuard 一格订阅主规则。', '再到「自定义过滤器」添加这条链接。', '两份一起使用。'], tip: '更激进的补充列表，含 URL 路径规则，只有一个版本。' }
    }
  },
  zh_TW: {
    pick: { title: '你用的工具', note: '瀏覽器擴充功能與李跳跳一類的點擊工具不適用' },
    scope: { title: '要攔的範圍', note: '拿不準就全開' },
    take: { title: '複製，然後匯入' },
    kinds: {
      ads: { name: '廣告', help: '投放、競價、素材、成效歸因', rides: ['開屏廣告', '競價請求', '動態廣告', '素材下載', '獎勵影片', '點擊歸因', '彈出廣告', '曝光回傳'] },
      privacy: { name: '隱私權', help: '使用統計、遙測、當機回報、裝置指紋', rides: ['啟動統計', '裝置指紋', '當機紀錄', '停留時間', '遙測心跳', '使用習慣'] },
      unwelcome: { name: '不受歡迎', help: '強制更新、P2P/PCDN、推播、雲端控制', rides: ['強制更新', 'P2P 上傳', '推播通道', '雲端控制', 'PCDN 節點'] }
    },
    always: '常開',
    block: kind => `攔截${kind}`,
    request: '應用程式發出的請求',
    tool: '過濾工具',
    server: '伺服器',
    plans: { full: '完整防護', ads: '純廣告', noPrivacy: '廣告＋不受歡迎', noUnwelcome: '廣告＋隱私權', single: '補充清單' },
    unit: '條規則',
    copy: '複製訂閱連結',
    copied: '已複製',
    copyFailed: '沒能寫入剪貼簿，請選取上面的連結手動複製',
    formatLabel: '格式',
    sourceLabel: '下載線路',
    formats: { ...sameFormats, surgeModule: '模組', routeros: '指令碼' },
    sources: { ghraw: 'GitHub 官方', uura: '王富貴 · 中國大陸推薦', cxplay: 'CXPLAY', jsdelivr: 'jsDelivr' },
    importTo: name => `匯入 ${name}`,
    guideOf: name => `${name} 的完整教學`,
    names: { adguardReplenish: 'AdGuard 補充' },
    donate: { title: '規則免費，捐贈隨緣', body: '抓網域、測攔截、寫教學，都要花時間。覺得好用，就請我們喝杯咖啡吧。', go: '前往捐贈' },
    imports: {
      adguard: {
        steps: ['開啟「防護 → DNS 防護 → DNS 過濾器」。', '新增自訂過濾器，貼上連結。', '儲存並啟用，規則數不為零就是生效了。'],
        tip: '連結要填在 DNS 過濾器裡，不是 DNS 伺服器位址欄。'
      },
      adguardHome: {
        steps: ['開啟「過濾器 → DNS 封鎖清單」。', '「新增封鎖清單 → 新增自訂清單」，貼上連結。', '儲存後確認清單已啟用。'],
        tip: '內建清單裡的 AWAvenue Ads Rule 就是秋風廣告規則，也可以直接勾選。'
      },
      clash: {
        steps: ['到教學頁產生設定片段，連結已經替你填好。', '用用戶端的「覆寫」或「合併」功能加入設定。', '規則那一行放在 MATCH 之前，然後重新載入。'],
        tip: '拿不準格式就選 Classical。它是規則集，不能當成代理訂閱匯入。'
      },
      singbox: { steps: ['在 route.rule_set 裡新增遠端規則集，填入連結。', '在 dns.rules 裡引用它，動作設為 reject。', '檢查設定後重新啟動。'] },
      shadowrocket: { steps: ['開啟「設定 → 模組」。', '新增模組，貼上連結，下載並啟用。', '全域路由選「設定」，開啟連線。'], tip: '模組只有網域規則，不需要憑證或 MitM。' },
      quantumultX: { steps: ['開啟「分流 → 資源規則」。', '新增遠端分流資源，貼上連結，策略選 reject。', '開啟自動更新，儲存。'], tip: '資源解析器保持關閉。' },
      loon: { steps: ['開啟設定頁的「外掛」。', '新增遠端外掛，貼上連結，下載並啟用。', '以自動分流模式啟動。'], tip: '副檔名雖是 .module，但它是 Loon 外掛，不要填到分流訂閱裡。' },
      surge: { steps: ['把連結加進 [Rule]，策略選 REJECT。', '放在 FINAL 之前。', '重新載入設定。'], tip: 'RULE-SET 與 DOMAIN-SET 的檔案格式不同，連結不能混用。' },
      surgeModule: { steps: ['開啟「模組」，選擇從 URL 安裝。', '貼上連結，啟用。'], tip: '不用改 [Rule]，適合使用託管設定的人。Surfboard 請用前兩種格式。' },
      hosts: { steps: ['在 AdAway 的 hosts 來源裡新增連結。', '更新並套用。'], tip: 'hosts 沒有萬用字元，子網域只會攔清單裡寫到的那些。' },
      mosdns: { steps: ['下載清單到設定目錄。', '用 domain_set 載入。', '在快取與轉發之前加一步 reject 3，重新啟動。'] },
      dnsmasq: { steps: ['下載檔案，放進 conf-dir，或用 conf-file= 引入。', '重新啟動 dnsmasq。'] },
      smartdns: { steps: ['下載檔案到本機。', '用 conf-file 引入。', '重新啟動 SmartDNS。'], tip: '它是設定片段，不能當成 domain-set 的網域清單。' },
      routeros: { steps: ['在終端機執行 /ip dns adlist add url=連結。', '查看 adlist 的項目數，不為零就是生效了。'], tip: 'AdList 需要 RouterOS 7.15 起；更舊的版本改用指令碼。' },
      routerosScript: { steps: ['下載指令碼，它是一連串 ip dns static add 指令。', '在終端機執行。', '以後更新前，先刪除上次新增的靜態項目。'], tip: '能用 AdList 就用 AdList，不必手動清理。' },
      adclose: { steps: ['開啟連結，下載規則檔案。', '在 AdClose 模組裡匯入。'] },
      geosite: { steps: ['這是原始文字，自行編譯成 geosite.dat 後使用。', '不想編譯，用 elysias123/geosite 做好的檔案。', '分類寫 geosite:category-ads-AWAvenueAdsRule。'] },
      adguardReplenish: { steps: ['先依 AdGuard 一格訂閱主規則。', '再到「自訂過濾器」新增這條連結。', '兩份一起使用。'], tip: '更激進的補充清單，含 URL 路徑規則，只有一個版本。' }
    }
  },
  en: {
    pick: { title: 'Your tool', note: 'Browser extensions and auto-clickers cannot use these rules' },
    scope: { title: 'What to block', note: 'Not sure? Leave everything on' },
    take: { title: 'Copy, then import' },
    kinds: {
      ads: { name: 'Ads', help: 'Serving, bidding, creatives, attribution', rides: ['splash ad', 'bid request', 'feed ad', 'ad creative', 'rewarded video', 'click tracking', 'pop-up ad', 'impression'] },
      privacy: { name: 'Privacy', help: 'Analytics, telemetry, crash reports, fingerprinting', rides: ['launch event', 'fingerprint', 'crash log', 'time on page', 'telemetry ping', 'usage habits'] },
      unwelcome: { name: 'Unwanted', help: 'Forced updates, P2P/PCDN, push, remote config', rides: ['forced update', 'P2P upload', 'push channel', 'remote config', 'PCDN node'] }
    },
    always: 'on',
    block: kind => `Block ${kind.toLowerCase()}`,
    request: 'Requests from your apps',
    tool: 'Your filter',
    server: 'Server',
    plans: { full: 'Full protection', ads: 'Ads only', noPrivacy: 'Ads + unwanted', noUnwelcome: 'Ads + privacy', single: 'Supplement' },
    unit: 'rules',
    copy: 'Copy subscription link',
    copied: 'Copied',
    copyFailed: 'Could not reach the clipboard. Select the link above and copy it by hand',
    formatLabel: 'Format',
    sourceLabel: 'Download source',
    formats: { ...sameFormats, surgeModule: 'Module', routeros: 'Script' },
    sources: { ghraw: 'GitHub (official)', uura: 'Uura · best in mainland China', cxplay: 'CXPLAY', jsdelivr: 'jsDelivr' },
    importTo: name => `Import into ${name}`,
    guideOf: name => `Full guide for ${name}`,
    donate: { title: 'Free rules, optional coffee', body: 'Capturing domains, testing blocks and writing guides all take time. If the rules help you, buy us a coffee.', go: 'Donate' },
    imports: {
      adguard: {
        steps: ['Open Protection → DNS protection → DNS filters.', 'Add a custom filter and paste the link.', 'Save and enable it. A non-zero rule count means it works.'],
        tip: 'The link belongs in DNS filters, not in the DNS server field.'
      },
      adguardHome: {
        steps: ['Open Filters → DNS blocklists.', 'Add blocklist → Add a custom list, then paste the link.', 'Save and make sure the list is enabled.'],
        tip: 'AWAvenue Ads Rule in the built-in catalog is this very list; you can simply tick it.'
      },
      clash: {
        steps: ['Build the config snippet on the guide page; your link is already filled in.', "Add it with your client's override or merge feature.", 'Put the rule line above MATCH, then reload.'],
        tip: 'Pick Classical if unsure. These are rule providers, not proxy subscriptions.'
      },
      singbox: { steps: ['Add a remote rule set with the link under route.rule_set.', 'Reference it in dns.rules with the reject action.', 'Check the config and restart.'] },
      shadowrocket: { steps: ['Open Config → Modules.', 'Add a module, paste the link, download and enable it.', 'Set global routing to Config and connect.'], tip: 'The module only has domain rules. No certificate or MitM needed.' },
      quantumultX: { steps: ['Open Filter → Filter resources.', 'Add a remote filter resource, paste the link and set the policy to reject.', 'Turn on auto-update and save.'], tip: 'Keep the resource parser off.' },
      loon: { steps: ['Open Plugins on the config page.', 'Add a remote plugin, paste the link, download and enable it.', 'Start Loon in auto mode.'], tip: 'The file ends in .module, but it is a Loon plugin. Do not add it as a rule subscription.' },
      surge: { steps: ['Add the link under [Rule] with the REJECT policy.', 'Keep it above FINAL.', 'Reload the profile.'], tip: 'RULE-SET and DOMAIN-SET files differ, so their links are not interchangeable.' },
      surgeModule: { steps: ['Open Modules and choose to install from a URL.', 'Paste the link and enable it.'], tip: 'No need to touch [Rule], which suits managed profiles. On Surfboard, use one of the other two formats.' },
      hosts: { steps: ['Add the link to the hosts sources in AdAway.', 'Update and apply.'], tip: 'hosts files have no wildcards, so only the listed subdomains are blocked.' },
      mosdns: { steps: ['Download the list into your config directory.', 'Load it with domain_set.', 'Add a reject 3 step before cache and forward, then restart.'] },
      dnsmasq: { steps: ['Download the file into conf-dir, or include it with conf-file=.', 'Restart dnsmasq.'] },
      smartdns: { steps: ['Download the file.', 'Include it with conf-file.', 'Restart SmartDNS.'], tip: 'It is a config fragment, not a plain domain list for domain-set.' },
      routeros: { steps: ['Run /ip dns adlist add url=<link> in the terminal.', 'Check the adlist entry count. Non-zero means it works.'], tip: 'AdList needs RouterOS 7.15 or later. Use the script on older versions.' },
      routerosScript: { steps: ['Download the script, a series of ip dns static add commands.', 'Run it in the terminal.', 'Before each update, remove the static entries added last time.'], tip: 'Prefer AdList when available; it needs no manual cleanup.' },
      adclose: { steps: ['Open the link and download the rule file.', 'Import it inside the AdClose module.'] },
      geosite: { steps: ['This is source text; compile it into geosite.dat first.', 'To skip that, use the prebuilt file from elysias123/geosite.', 'The category is geosite:category-ads-AWAvenueAdsRule.'] },
      adguardReplenish: { steps: ['Subscribe to the main list first (see AdGuard).', 'Then add this link under Custom filters.', 'Use the two together.'], tip: 'A more aggressive supplement with URL path rules. It has a single version.' }
    }
  }
}

/** 格式有专门写法就用专门的，否则用工具的。 */
export function importOf(copy: SubscribeCopy, card: string, format: string) {
  if (format === 'surgeModule') return copy.imports.surgeModule
  if (format === 'routeros') return copy.imports.routerosScript
  return copy.imports[card]
}
