---
title: Clash / Mihomo 去廣告規則集訂閱教學
---

# Clash / Mihomo

把秋風廣告規則當成去廣告規則集接入 Clash / Mihomo，命中的請求直接拒絕。適用於 Mihomo 核心的用戶端。

<dl class="spec">
  <div><dt>類型</dt><dd>規則集，不是代理訂閱</dd></div>
  <div><dt>更新</dt><dd>每天自動</dd></div>
  <div><dt>還原</dt><dd>刪除一行即可</dd></div>
</dl>

<a id="選擇格式"></a>

## 產生設定片段 {.step}

選好格式與範圍，下面的設定會跟著變，直接複製。拿不準格式就用 Classical：它多幾條 `DOMAIN-KEYWORD` 關鍵字規則，涵蓋最完整。MRS 檔案最小、載入最快，只有 Mihomo 核心能用；舊版 Clash 核心請用 YAML。

<MihomoConfig />

自己手寫的話，注意 `behavior` 與 `format` 要和檔案對應：

| 格式 | behavior | format |
| --- | --- | --- |
| Classical | `classical` | `yaml` |
| MRS | `domain` | `mrs` |
| YAML | `domain` | `yaml` |

MRS 是二進位檔案，用瀏覽器開啟是亂碼，正常。

## 合併到設定 {.step}

- 先備份可用的設定。
- 用用戶端的「覆寫」「合併」或「擴充設定」加入片段。直接改訂閱下載的檔案，下次更新就會被覆蓋。
- `awa_ads` 併入既有的 `rule-providers`；`RULE-SET` 那一行併入既有的 `rules`，**放在 `MATCH` 和大範圍 `DIRECT` 之前**。
- 用戶端使用規則模式（Rule），儲存後重新載入。

::: danger 不要另寫一個同名的 `rules:`
那會把原本的規則整個取代掉。
:::

命令列核心可以先檢查合併後的設定：

```sh
mihomo -t -d ./mihomo-check -f ./merged.yaml
```

## 確認生效 {.step}

在規則集清單裡找到 `awa_ads`，項目數不為零，就代表下載成功。之後連線紀錄裡會出現命中它並被 `REJECT` 的請求。

沒有命中時，依序檢查：用戶端是否處於規則模式；片段是否合併成功；`RULE-SET` 這一行是否排在會先比對的規則後面。

## 更新與還原

`interval: 86400` 表示每天自動更新一次，也可以在面板中手動更新 `awa_ads`。更新代理訂閱不會順帶更新規則集。

誤擋時，從連線紀錄找到被攔的網域，在規則集那一行前面加一條放行，例如 `DOMAIN,needed.example,DIRECT`。要整個停用，刪除 `RULE-SET,awa_ads,REJECT` 並重新載入。

參考：[rule-providers 欄位](https://wiki.metacubex.one/config/rule-providers/)、[規則與比對順序](https://wiki.metacubex.one/config/rules/)。
