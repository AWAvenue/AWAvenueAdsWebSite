---
title: Loon 去广告插件与规则
---

# Loon

把秋风广告规则作为去广告插件接入 Loon。插件只有域名拦截规则，不需要证书或 MitM。

<dl class="spec">
  <div><dt>类型</dt><dd>插件</dd></div>
  <div><dt>版本</dt><dd>3.0.3 及以后</dd></div>
  <div><dt>撤回</dt><dd>停用插件</dd></div>
</dl>

## 选好范围，复制链接 {.step}

<RuleChoice tool="loon" />

文件后缀虽然是 `.module`，但它是 Loon 插件，请在「插件」里导入，不要填到分流订阅里。

## 导入插件 {.step}

1. Loon 配置页打开**插件**，添加远程插件，粘贴链接，下载并启用。
2. 用自动分流模式启动 Loon。

## 确认生效 {.step}

- 插件显示下载成功。
- 请求详情里能看到命中规则、结果为 `REJECT` 的请求。
- Loon 的优先级是：本地规则 > 插件 > 分流订阅。没有命中的话，先看本地规则里有没有先放行。

参考：[Loon 插件文档](https://nsloon.app/en/docs/Plugin/)、[规则优先级](https://nsloon.app/en/docs/Rule/)。原教程：ink_hitori。

## 另一种方式：分流订阅

插件用不了的话，在[订阅页](./Sub.html?tool=surgeRuleSet)选 Surge 的 **RULE-SET** 格式，把 `.list` 链接添加为**分流订阅**，策略选 `REJECT`，并停用原来的插件。

## 更新与撤回

换范围时替换原来的链接，别同时开两份。临时排查时停用插件（或分流订阅）；确认误拦后，按请求详情里的域名加一条本地放行规则——本地规则优先级最高，会盖过插件。
