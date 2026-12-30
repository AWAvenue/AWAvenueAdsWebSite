---
title: Shadowrocket（小火箭）去廣告模組與規則
---

# Shadowrocket

把秋風廣告規則當成去廣告模組接入 Shadowrocket（小火箭）。模組只有網域攔截規則，不需要憑證或 MitM。

<dl class="spec">
  <div><dt>類型</dt><dd>模組</dd></div>
  <div><dt>全域路由</dt><dd>選「設定」</dd></div>
  <div><dt>還原</dt><dd>停用模組</dd></div>
</dl>

## 選好範圍，複製連結 {.step}

<RuleChoice tool="shadowrocket" />

## 匯入模組 {.step}

1. 開啟 Shadowrocket **設定 → 模組**，新增，貼上連結，下載並啟用。
2. 全域路由選擇**設定**，開啟連線。

## 確認生效 {.step}

- 模組顯示下載成功。
- 連線紀錄中能看到命中規則、結果為 `REJECT` 的請求。
- 沒有命中的話，檢查全域路由是不是「設定」、模組有沒有啟用。

## 另一種方式：規則集

模組無法使用的話，在[訂閱頁](./Sub.html?tool=surgeRuleSet)選 Surge 的 **RULE-SET** 格式，把 `.list` 連結以 `RULE-SET` 加入設定，策略選 `REJECT`，放在 `FINAL` 前面。記得停用原本的模組。

## 更新與還原

換範圍時替換原本的連結，別同時開兩份。暫時排查時停用模組（或那條規則集）；確認誤擋後，依紀錄中的網域加一條放行規則。
