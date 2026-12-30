---
title: Loon 去廣告外掛與規則
---

# Loon

把秋風廣告規則當成去廣告外掛接入 Loon。外掛只有網域攔截規則，不需要憑證或 MitM。

<dl class="spec">
  <div><dt>類型</dt><dd>外掛</dd></div>
  <div><dt>版本</dt><dd>3.0.3 及之後</dd></div>
  <div><dt>還原</dt><dd>停用外掛</dd></div>
</dl>

## 選好範圍，複製連結 {.step}

<RuleChoice tool="loon" />

副檔名雖然是 `.module`，但它是 Loon 外掛，請在「外掛」中匯入，不要填到分流訂閱。

## 匯入外掛 {.step}

1. 在 Loon 設定頁開啟**外掛**，新增遠端外掛，貼上連結，下載並啟用。
2. 以自動分流模式啟動 Loon。

## 確認生效 {.step}

- 外掛顯示下載成功。
- 請求詳細資料中能看到命中規則、結果為 `REJECT` 的請求。
- Loon 的優先順序是：本機規則 > 外掛 > 分流訂閱。沒有命中的話，先看本機規則有沒有先放行。

參考：[Loon 外掛文件](https://nsloon.app/en/docs/Plugin/)、[規則優先順序](https://nsloon.app/en/docs/Rule/)。原教學：ink_hitori。

## 另一種方式：分流訂閱

外掛無法使用的話，在[訂閱頁](./Sub.html?tool=surgeRuleSet)選 Surge 的 **RULE-SET** 格式，把 `.list` 連結新增為**分流訂閱**，策略選 `REJECT`，並停用原本的外掛。

## 更新與還原

換範圍時替換原本的連結，別同時開兩份。暫時排查時停用外掛（或分流訂閱）；確認誤擋後，依請求詳細資料中的網域加一條本機放行規則——本機規則優先順序最高，會蓋過外掛。
