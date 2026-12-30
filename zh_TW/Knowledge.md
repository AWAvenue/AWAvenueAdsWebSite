---
outline: [2, 3]
title: 使用教學：AdGuard、Clash、小火箭、Loon 等
---

# 教學

秋風廣告規則的使用教學，挑你用的工具，照著做。訂閱連結在每篇教學裡都能直接複製，也可以先到[訂閱頁](./Sub.md)選好再來。

<a id="依用戶端選擇"></a>

## 過濾工具 {#filters}

<div class="guides">

- [AdGuard](./AdGuard.md) <span>Android 應用程式內訂閱，以及 Windows、macOS、iOS 的入口</span>
- [AdGuard Home](./AdGuardHome.md) <span>路由器、NAS 或伺服器上的 DNS 過濾，全家一起用</span>
- [Android 共存](./Coexist.md) <span>AdGuard 和代理用戶端同時使用</span>

</div>

託管版 AdGuard DNS 和自架的 AdGuard Home 是兩回事，前者在[官方面板](https://adguard-dns.io/kb/private-dns/setting-up-filtering/blocklists/)中新增自訂清單。

## 代理用戶端 {#proxies}

<div class="guides">

- [Clash / Mihomo](./Mihomo.md) <span>規則集，Classical、MRS、YAML 三種格式</span>
- [sing-box](./SingBox.md) <span>遠端規則集，1.14 起的寫法</span>
- [Shadowrocket](./ShadowRocket.md) <span>模組</span>
- [Quantumult X](./QuantumultX.md) <span>遠端分流資源</span>
- [Loon](./Loon.md) <span>外掛</span>
- [Surge / Surfboard](./Surge.md) <span>RULE-SET、DOMAIN-SET 或模組</span>

</div>

## DNS 與路由 {#dns}

<div class="guides">

- [MosDNS](./MosDNS.md) <span>v5 的 domain_set，含最小設定</span>

</div>

### hosts / AdAway {#hosts}

<RuleLink tool="hosts" />

內容是 `IP 網域` 格式，填入 [AdAway](https://github.com/AdAway/AdAway) 等支援 hosts 來源的工具。hosts 沒有萬用字元，子網域只會攔清單裡寫到的那些。

### Dnsmasq {#dnsmasq}

<RuleLink tool="dnsmasq" />

內容是 `address=/網域/#`。放進 dnsmasq 的 `conf-dir`，或用 `conf-file=` 引入，重新啟動 dnsmasq 即可。參閱 [Dnsmasq 手冊](https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html)。

### SmartDNS {#smartdns}

<RuleLink tool="smartdns" />

內容是 `address /網域/#`，用 `conf-file` 引入。它是設定片段，不能當成 `domain-set` 的純網域清單。參閱 [SmartDNS 設定說明](https://smartdns.github.io/smartdns/configuration/)。

### RouterOS AdList {#routeros-adlist}

<RuleLink tool="routerosAdlist" />

供 RouterOS 7.15 起的 DNS Adlist 功能使用：`/ip dns adlist add url=連結`。參閱 [MikroTik DNS 文件](https://help.mikrotik.com/docs/spaces/ROS/pages/37748767/DNS)。

### RouterOS 指令碼 {#routeros-script}

<RuleLink tool="routeros" />

一連串 `ip dns static add` 指令，適合不支援 Adlist 的舊版 RouterOS。重複匯入會產生重複項目，更新前先刪除上次新增的靜態項目。能用 Adlist 就用 Adlist。

## 其他格式

### AdClose {#adclose}

<RuleLink tool="adclose" />

[AdClose](https://github.com/Xposed-Modules-Repo/com.close.hook.ads) 專用格式，下載後在模組裡匯入。

### Geosite 原始文字 {#geosite}

<RuleLink tool="geosite" />

[domain-list-community](https://github.com/v2fly/domain-list-community) 的原始文字格式（純網域與 `full:`），需要自行編譯成 `geosite.dat` 才能被 Xray / V2Ray 載入。

不想自行編譯的話，用 [elysias123/geosite](https://github.com/elysias123/geosite) 做好的 `geosite.dat`，分類寫 `geosite:category-ads-AWAvenueAdsRule`，裡面只有秋風廣告規則，每天自動更新。

想要大而全的合集，用 [v2ray-rules-dat](https://github.com/Loyalsoldier/v2ray-rules-dat) 的 `geosite:category-ads-all`，它合併了多家廣告清單，秋風廣告規則的廣告類也在其中。

### AdGuard Replenish 補充規則 {#adguard-replenish}

<RuleLink tool="adguardReplenish" />

給 AdGuard 用的激進補充清單，只有一個版本，和主規則一起使用。它含有 URL 路徑規則，要放進 AdGuard 的[自訂過濾器](./AdGuard.md#android-custom)；放進 AdGuard Home 只有網域部分會生效。

## 常見問題

<a id="為什麼有些廣告還在"></a><a id="正常功能被誤擋怎麼辦"></a><a id="加了模組後斷網"></a>

- [廣告還在](./Trouble.md#ads)
- [某個功能不能用了](./Trouble.md#broken)
- [開啟後完全斷網](./Trouble.md#offline)
- [規則下載不了](./Trouble.md#download)
