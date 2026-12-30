---
title: Surge / Surfboard 去廣告規則與模組
---

# Surge / Surfboard

在 Surge 或 Surfboard 裡用秋風廣告規則去廣告，三種方式**選一種**，不要重複匯入。用的是別人託管、無法編輯的設定檔，選模組最省事。

<dl class="spec">
  <div><dt>類型</dt><dd>規則集，或模組</dd></div>
  <div><dt>模組版本</dt><dd>iOS 5.14.0、Mac 5.9.0 起</dd></div>
  <div><dt>還原</dt><dd>停用模組，或註解掉一行</dd></div>
</dl>

<RuleChoice />

## RULE-SET {#rule-set}

加到 `[Rule]` 中，放在 `FINAL` 和較寬鬆的放行規則前面：

```ini
[Rule]
RULE-SET,https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Surge-RULE-SET.list,REJECT
```

## DOMAIN-SET {#domain-set}

純網域清單，比對速度比 RULE-SET 更快，位置同上：

```ini
[Rule]
DOMAIN-SET,https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Surge.list,REJECT
```

RULE-SET 和 DOMAIN-SET 的檔案格式不同，連結不能混用。

## Surge 模組 {#module}

<RuleLink tool="surgeModule" />

開啟**模組** → 從 URL 安裝，貼上連結，啟用。模組只有網域攔截規則，不需要憑證或 MitM。

## 確認生效

- 以規則模式開啟 Surge，在請求紀錄中能看到命中秋風廣告規則、策略為 **REJECT** 的請求。
- 沒有命中的話，檢查規則順序、模組是否已啟用。
- 換範圍時替換原本的連結，別同時開兩份。

Surfboard 使用者請用 [RULE-SET](https://getsurfboard.com/docs/profile-format/rule/ruleset/) 或 [DOMAIN-SET](https://getsurfboard.com/docs/profile-format/rule/domainset/) 方式。

參考：[Surge 規則集](https://manual.nssurge.com/rules/ruleset.html)、[網域規則](https://manual.nssurge.com/rules/domain.html)、[模組](https://manual.nssurge.com/profile/module.html)。

## 還原

模組方式就停用模組；規則集方式則把那一行註解掉，重新載入設定。

模組中的規則排在主設定前面，你在主設定中寫的放行規則對它無效。需要自行放行某些網域的話，改用 RULE-SET 或 DOMAIN-SET，把放行規則寫在它前面。
