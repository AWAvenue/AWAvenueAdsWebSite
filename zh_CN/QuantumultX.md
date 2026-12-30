---
title: Quantumult X（圈X）去广告分流规则
---

# Quantumult X

把秋风广告规则作为远程分流资源接入 Quantumult X（圈X），命中的请求交给 reject。

<dl class="spec">
  <div><dt>类型</dt><dd>分流资源，不是重写</dd></div>
  <div><dt>更新</dt><dd>打开自动更新即可</dd></div>
  <div><dt>撤回</dt><dd>停用这份资源</dd></div>
</dl>

## 选好范围，复制链接 {.step}

<RuleChoice tool="quantumultX" />

## 导入 {.step}

1. 打开 Quantumult X 设置，进入**分流 → 资源规则**，添加远程分流资源（不是节点订阅，也不是重写）。
2. 粘贴链接，标签填「秋风广告规则」，策略偏好选 **reject**。
3. **资源解析器保持关闭**，打开自动更新，保存。
4. 用规则分流模式开启 Quantumult X。

想随时开关拦截，可以建一个包含 `reject` 和 `direct` 的策略组当策略偏好，选 `direct` 就是暂时放行。

## 确认生效 {.step}

- 资源规则里能看到规则数量，没有下载错误。
- 活动记录里能看到命中这份资源、策略为 **reject** 的请求。
- 没有命中的话，检查分流模式、排在前面的规则，以及策略组当前选的是不是 `reject`。

## 直接编辑配置（可选）

在 `[filter_remote]` 里加一行：

```ini
[filter_remote]
https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-QuantumultX.list, tag=AWAvenue-Ads-Rule, force-policy=reject, update-interval=86400, opt-parser=false, enabled=true
```

## 更新与撤回

换范围时替换原来的链接，别同时开两份。误拦时在活动记录里找到域名，加一条放行规则；临时排查可以直接停用这份资源。

参考：[Quantumult X 官方配置示例](https://github.com/crossutility/Quantumult-X/blob/master/sample.conf)。原教程由过去式编写。
