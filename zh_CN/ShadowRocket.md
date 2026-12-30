---
title: Shadowrocket（小火箭）去广告模块与规则
---

# Shadowrocket

把秋风广告规则作为去广告模块接入 Shadowrocket（小火箭）。模块只有域名拦截规则，不需要证书或 MitM。

<dl class="spec">
  <div><dt>类型</dt><dd>模块</dd></div>
  <div><dt>全局路由</dt><dd>选「配置」</dd></div>
  <div><dt>撤回</dt><dd>停用模块</dd></div>
</dl>

## 选好范围，复制链接 {.step}

<RuleChoice tool="shadowrocket" />

## 导入模块 {.step}

1. 打开 Shadowrocket **配置 → 模块**，添加，粘贴链接，下载并启用。
2. 全局路由选**配置**，开启连接。

## 确认生效 {.step}

- 模块显示下载成功。
- 连接记录里能看到命中规则、结果为 `REJECT` 的请求。
- 没有命中的话，检查全局路由是不是「配置」、模块有没有启用。

## 另一种方式：规则集

模块用不了的话，在[订阅页](./Sub.html?tool=surgeRuleSet)选 Surge 的 **RULE-SET** 格式，把 `.list` 链接作为 `RULE-SET` 加进配置，策略选 `REJECT`，放在 `FINAL` 前面。记得停用原来的模块。

## 更新与撤回

换范围时替换原来的链接，别同时开两份。临时排查时停用模块（或那条规则集），确认误拦后，按日志里的域名加一条放行规则。
