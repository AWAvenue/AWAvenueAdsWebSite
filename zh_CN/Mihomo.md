---
title: Clash / Mihomo 去广告规则集订阅教程
---

# Clash / Mihomo

把秋风广告规则作为去广告规则集接入 Clash / Mihomo，命中的请求直接拒绝。适用于 Mihomo 内核的客户端。

<dl class="spec">
  <div><dt>类型</dt><dd>规则集，不是代理订阅</dd></div>
  <div><dt>更新</dt><dd>每天自动</dd></div>
  <div><dt>撤回</dt><dd>删掉一行即可</dd></div>
</dl>

<a id="选格式"></a>

## 生成配置片段 {.step}

选好格式与范围，下面的配置会跟着变，直接复制。拿不准格式就用 Classical：它多几条 `DOMAIN-KEYWORD` 关键字规则，覆盖最全。MRS 体积最小、加载最快，只有 Mihomo 内核能用；旧版 Clash 内核请用 YAML。

<MihomoConfig />

自己手写的话，注意 `behavior` 与 `format` 要和文件对应：

| 格式 | behavior | format |
| --- | --- | --- |
| Classical | `classical` | `yaml` |
| MRS | `domain` | `mrs` |
| YAML | `domain` | `yaml` |

MRS 是二进制文件，用浏览器打开是乱码，正常。

## 合并到配置 {.step}

- 先备份能用的配置。
- 用客户端的「覆写」「合并」或「扩展配置」加入片段。直接改订阅下来的文件，下次更新就会被覆盖。
- `awa_ads` 并进已有的 `rule-providers`；`RULE-SET` 那一行并进已有的 `rules`，**放在 `MATCH` 和大范围 `DIRECT` 之前**。
- 客户端用规则模式（Rule），保存后重载。

::: danger 不要另写一个同名的 `rules:`
那会把原有的规则整个顶掉。
:::

命令行内核可以先检查合并后的配置：

```sh
mihomo -t -d ./mihomo-check -f ./merged.yaml
```

## 确认生效 {.step}

在规则集列表里找到 `awa_ads`，条目数不为零，说明下载成功。此后连接记录里会出现命中它并被 `REJECT` 的请求。

没有命中时，依次检查：客户端是否处于规则模式；片段是否合并成功；`RULE-SET` 这一行是否排在会先匹配的规则后面。

## 更新与撤回

`interval: 86400` 表示每天自动更新一次，也可以在面板里手动更新 `awa_ads`。更新代理订阅不会顺带更新规则集。

误拦时，从连接记录找到被拦的域名，在规则集那一行前面加一条放行，例如 `DOMAIN,needed.example,DIRECT`。要整个停用，删掉 `RULE-SET,awa_ads,REJECT` 并重载。

参考：[rule-providers 字段](https://wiki.metacubex.one/config/rule-providers/)、[规则与匹配顺序](https://wiki.metacubex.one/config/rules/)。
