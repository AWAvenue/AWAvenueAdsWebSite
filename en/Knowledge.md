---
outline: [2, 3]
title: Guides for AdGuard, Clash, Shadowrocket and more
---

# Guides

Find your tool and follow along. Every guide has the subscription link ready to copy; you can also set it up on the [subscribe page](./Sub.md) first.

<a id="guides-by-client"></a>

## Filters {#filters}

<div class="guides">

- [AdGuard](./AdGuard.md) <span>In-app subscription on Android, plus where to add it on Windows, macOS, and iOS</span>
- [AdGuard Home](./AdGuardHome.md) <span>DNS filtering on a router, NAS, or server for the whole household</span>
- [Android coexistence](./Coexist.md) <span>Run AdGuard and a proxy client at the same time</span>

</div>

Hosted AdGuard DNS is a different product from self-hosted AdGuard Home; add custom lists from its [dashboard](https://adguard-dns.io/kb/private-dns/setting-up-filtering/blocklists/).

## Proxy clients {#proxies}

<div class="guides">

- [Clash / Mihomo](./Mihomo.md) <span>Rule providers in Classical, MRS, or YAML</span>
- [sing-box](./SingBox.md) <span>Remote rule sets for 1.14 and later</span>
- [Shadowrocket](./ShadowRocket.md) <span>Module</span>
- [Quantumult X](./QuantumultX.md) <span>Remote filter resource</span>
- [Loon](./Loon.md) <span>Plugin</span>
- [Surge / Surfboard](./Surge.md) <span>RULE-SET, DOMAIN-SET, or module</span>

</div>

## DNS and routers {#dns}

<div class="guides">

- [MosDNS](./MosDNS.md) <span>v5 domain_set, with a minimal config</span>

</div>

### hosts / AdAway {#hosts}

<RuleLink tool="hosts" />

The file uses `IP domain` lines. Add it to [AdAway](https://github.com/AdAway/AdAway) or any tool that accepts hosts sources. hosts files have no wildcards, so only the listed subdomains are blocked.

### Dnsmasq {#dnsmasq}

<RuleLink tool="dnsmasq" />

The file contains `address=/domain/#` lines. Drop it into dnsmasq's `conf-dir` or include it with `conf-file=`, then restart dnsmasq. See the [Dnsmasq manual](https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html).

### SmartDNS {#smartdns}

<RuleLink tool="smartdns" />

The file contains `address /domain/#` lines; include it with `conf-file`. It is a config fragment, not a plain domain list for `domain-set`. See the [SmartDNS configuration](https://smartdns.github.io/smartdns/en/configuration/).

### RouterOS AdList {#routeros-adlist}

<RuleLink tool="routerosAdlist" />

For the DNS Adlist feature in RouterOS 7.15 and later: `/ip dns adlist add url=<link>`. See the [MikroTik DNS documentation](https://help.mikrotik.com/docs/spaces/ROS/pages/37748767/DNS).

### RouterOS script {#routeros-script}

<RuleLink tool="routeros" />

A series of `ip dns static add` commands for older RouterOS without Adlist. Importing it twice creates duplicates, so remove the previous static entries before updating. Prefer Adlist when available.

## Other formats

### AdClose {#adclose}

<RuleLink tool="adclose" />

The format for [AdClose](https://github.com/Xposed-Modules-Repo/com.close.hook.ads). Download it, then import it inside the module.

### Geosite source text {#geosite}

<RuleLink tool="geosite" />

Source text for [domain-list-community](https://github.com/v2fly/domain-list-community) (bare domains and `full:`). Compile it into `geosite.dat` before Xray or V2Ray can load it.

If you would rather not compile it, use the prebuilt `geosite.dat` from [elysias123/geosite](https://github.com/elysias123/geosite) with `geosite:category-ads-AWAvenueAdsRule`. That category contains AWAvenue only and is updated daily.

For an all-in-one collection, use `geosite:category-ads-all` from [v2ray-rules-dat](https://github.com/Loyalsoldier/v2ray-rules-dat). It merges several ad lists, including our Ads category.

### AdGuard Replenish {#adguard-replenish}

<RuleLink tool="adguardReplenish" />

An aggressive supplementary list for AdGuard, with a single version. Use it together with the main list. It contains URL path rules, so add it as an AdGuard [custom filter](./AdGuard.md#android-custom); in AdGuard Home only its domain rules take effect.

## FAQ

<a id="why-do-some-ads-still-show"></a><a id="something-legitimate-is-blocked-what-now"></a><a id="no-connection-after-adding-a-module"></a>

- [Ads still show](./Trouble.md#ads)
- [Something stopped working](./Trouble.md#broken)
- [No connection at all](./Trouble.md#offline)
- [The rules won't download](./Trouble.md#download)
