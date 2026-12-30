---
title: sing-box 去廣告規則集設定教學
---

# sing-box

把秋風廣告規則當成遠端規則集接入 sing-box，在 DNS 層拒絕廣告網域。圖形用戶端請先確認內建核心的版本。

<dl class="spec">
  <div><dt>類型</dt><dd>遠端規則集</dd></div>
  <div><dt>版本</dt><dd>1.14 及之後</dd></div>
  <div><dt>更新</dt><dd>每天自動</dd></div>
</dl>

<a id="取得規則連結"></a>

## 選好範圍 {.step}

<RuleChoice />

## 合併設定 {.step}

把下面各部分合併到既有設定的對應位置，不要覆蓋原有的 DNS、入站和出站。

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

- 這條 DNS 拒絕規則放在其他較寬鬆的 DNS 規則前面。
- `awa-bootstrap` 用系統 DNS 解析規則下載位址，避免 sing-box 還沒啟動就要靠自己解析的迴圈。
- 想在連線層也攔一道，在 `route.rules` 加入 `{"rule_set":"awa-ads","action":"reject"}`。
- 自行換成 `.srs` 連結的話，`format` 要改成 `binary`。

## 檢查並確認生效 {.step}

1. 用 `sing-box check -c config.json` 檢查合併後的設定。
2. 啟動後查看紀錄，確認規則集下載成功。已有 `experimental.cache_file` 的話開啟 `enabled`，規則集會快取在本機，下次啟動不必重新下載。
3. 用清單中的一個網域做 DNS 查詢，應回傳 **REFUSED**；正常網域照常解析。

參考：[DNS 規則動作](https://sing-box.sagernet.org/configuration/dns/rule_action/)、[遠端規則集](https://sing-box.sagernet.org/configuration/rule-set/)、[HTTP 用戶端](https://sing-box.sagernet.org/configuration/shared/http-client/)、[1.14 遷移說明](https://sing-box.sagernet.org/deprecated/#legacy-dns-server-formats)。

## 還原

刪除 `dns.rules` 中這條拒絕規則（以及你在 `route.rules` 加的那條）就停用了。還要刪除 `route.rule_set` 中的 `awa-ads` 的話，先確認沒有其他規則引用它。
