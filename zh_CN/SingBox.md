---
title: sing-box 去广告规则集配置教程
---

# sing-box

把秋风广告规则作为远程规则集接入 sing-box，在 DNS 层拒绝广告域名。图形客户端请先看一下内置核心的版本。

<dl class="spec">
  <div><dt>类型</dt><dd>远程规则集</dd></div>
  <div><dt>版本</dt><dd>1.14 及以后</dd></div>
  <div><dt>更新</dt><dd>每天自动</dd></div>
</dl>

<a id="取得规则链接"></a>

## 选好范围 {.step}

<RuleChoice />

## 合并配置 {.step}

把下面各部分合并到现有配置的对应位置，不要覆盖原有的 DNS、入站和出站。

```json
{
  "http_clients": [
    {
      "tag": "awa-download",
      "domain_resolver": "awa-bootstrap"
    }
  ],
  "dns": {
    "servers": [
      {
        "type": "local",
        "tag": "awa-bootstrap"
      }
    ],
    "rules": [
      {
        "rule_set": "awa-ads",
        "action": "reject",
        "no_drop": true
      }
    ]
  },
  "route": {
    "rule_set": [
      {
        "type": "remote",
        "tag": "awa-ads",
        "format": "source",
        "url": "https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Singbox.json",
        "http_client": "awa-download",
        "update_interval": "1d"
      }
    ]
  }
}
```

- 这条 DNS 拒绝规则放在其他宽泛的 DNS 规则前面。
- `awa-bootstrap` 用系统 DNS 解析规则下载地址，避免 sing-box 还没启动就要靠自己解析的死循环。
- 想在连接层也拦一道，在 `route.rules` 里加 `{"rule_set":"awa-ads","action":"reject"}`。
- 自己换成 `.srs` 链接的话，`format` 要改成 `binary`。

## 检查并确认生效 {.step}

1. `sing-box check -c config.json` 检查合并后的配置。
2. 启动后看日志，确认规则集下载成功。已有 `experimental.cache_file` 的话打开 `enabled`，规则集会缓存到本地，下次启动不用重新下载。
3. 用列表里的一个域名做 DNS 查询，应返回 **REFUSED**；正常域名照常解析。

参考：[DNS 规则动作](https://sing-box.sagernet.org/configuration/dns/rule_action/)、[远程规则集](https://sing-box.sagernet.org/configuration/rule-set/)、[HTTP 客户端](https://sing-box.sagernet.org/configuration/shared/http-client/)、[1.14 迁移说明](https://sing-box.sagernet.org/deprecated/#legacy-dns-server-formats)。

## 撤回

删掉 `dns.rules` 里的这条拒绝规则（以及你在 `route.rules` 加的那条）就停用了。还要删 `route.rule_set` 里的 `awa-ads` 的话，先确认没有别的规则引用它。
