---
outline: [2, 3]
title: 使用教程：AdGuard、Clash、小火箭、Loon 等
---

# 教程

秋风广告规则的使用教程，挑你用的工具，照着做。订阅链接在每篇教程里都能直接复制，也可以先到[订阅页](./Sub.md)选好再来。

<a id="按客户端选择"></a>

## 过滤工具 {#filters}

<div class="guides">

- [AdGuard](./AdGuard.md) <span>Android 应用内订阅，以及 Windows、macOS、iOS 的入口</span>
- [AdGuard Home](./AdGuardHome.md) <span>路由器、NAS 或服务器上的 DNS 过滤，全家一起用</span>
- [Android 共存](./Coexist.md) <span>AdGuard 和代理客户端同时使用</span>

</div>

托管版 AdGuard DNS 和自建的 AdGuard Home 是两回事，前者在[官方面板](https://adguard-dns.io/kb/private-dns/setting-up-filtering/blocklists/)里添加自定义列表。

## 代理客户端 {#proxies}

<div class="guides">

- [Clash / Mihomo](./Mihomo.md) <span>规则集，Classical、MRS、YAML 三种格式</span>
- [sing-box](./SingBox.md) <span>远程规则集，1.14 起的写法</span>
- [Shadowrocket](./ShadowRocket.md) <span>模块</span>
- [Quantumult X](./QuantumultX.md) <span>远程分流资源</span>
- [Loon](./Loon.md) <span>插件</span>
- [Surge / Surfboard](./Surge.md) <span>RULE-SET、DOMAIN-SET 或模块</span>

</div>

## DNS 与路由 {#dns}

<div class="guides">

- [MosDNS](./MosDNS.md) <span>v5 的 domain_set，含最小配置</span>

</div>

### hosts / AdAway {#hosts}

<RuleLink tool="hosts" />

内容是 `IP 域名` 格式，填进 [AdAway](https://github.com/AdAway/AdAway) 等支持 hosts 源的工具。hosts 没有通配，子域名只会拦列表里写到的那些。

### Dnsmasq {#dnsmasq}

<RuleLink tool="dnsmasq" />

内容是 `address=/域名/#`。放进 dnsmasq 的 `conf-dir`，或用 `conf-file=` 引入，重启 dnsmasq 即可。参阅 [Dnsmasq 手册](https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html)。

### SmartDNS {#smartdns}

<RuleLink tool="smartdns" />

内容是 `address /域名/#`，用 `conf-file` 引入。它是配置片段，不能当 `domain-set` 的纯域名列表用。参阅 [SmartDNS 配置说明](https://smartdns.github.io/smartdns/configuration/)。

### RouterOS AdList {#routeros-adlist}

<RuleLink tool="routerosAdlist" />

给 RouterOS 7.15 起的 DNS Adlist 功能用：`/ip dns adlist add url=链接`。参阅 [MikroTik DNS 文档](https://help.mikrotik.com/docs/spaces/ROS/pages/37748767/DNS)。

### RouterOS 脚本 {#routeros-script}

<RuleLink tool="routeros" />

一串 `ip dns static add` 命令，适合不支持 Adlist 的旧版 RouterOS。重复导入会产生重复条目，更新前先删掉上次加的静态项。能用 Adlist 就用 Adlist。

## 其他格式

### AdClose {#adclose}

<RuleLink tool="adclose" />

[AdClose](https://github.com/Xposed-Modules-Repo/com.close.hook.ads) 专用格式，下载后在模块里导入。

### Geosite 源文本 {#geosite}

<RuleLink tool="geosite" />

[domain-list-community](https://github.com/v2fly/domain-list-community) 的源文本格式（裸域名与 `full:`），需要自己编译成 `geosite.dat` 才能被 Xray / V2Ray 加载。

不想自己编译的话，用 [elysias123/geosite](https://github.com/elysias123/geosite) 做好的 `geosite.dat`，分类写 `geosite:category-ads-AWAvenueAdsRule`，里面只有秋风广告规则，每天自动更新。

想要大而全的合集，用 [v2ray-rules-dat](https://github.com/Loyalsoldier/v2ray-rules-dat) 的 `geosite:category-ads-all`，它合并了多家广告列表，秋风广告规则的广告类也在其中。

### AdGuard Replenish 补充规则 {#adguard-replenish}

<RuleLink tool="adguardReplenish" />

给 AdGuard 用的激进补充列表，只有一个版本，和主规则一起用。它含有 URL 路径规则，要放进 AdGuard 的[自定义过滤器](./AdGuard.md#android-custom)；放进 AdGuard Home 只有域名部分会生效。

## 常见问题

<a id="常见问题-与答疑"></a><a id="为什么有些广告还在"></a><a id="正常功能被误拦了怎么办"></a><a id="用模块后断网了"></a>

- [广告还在](./Trouble.md#ads)
- [某个功能不能用了](./Trouble.md#broken)
- [开启后完全断网](./Trouble.md#offline)
- [规则下载不了](./Trouble.md#download)
