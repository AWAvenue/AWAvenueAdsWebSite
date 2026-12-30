# 关于秋风广告规则

秋风广告规则（AWAvenue-Ads-Rule）是一份在网络层断开广告请求的域名规则，也是众多优秀广告规则与相关项目的上游。它属于个人项目，随缘维护，欢迎 Issue。

<SiteStatus />

## 主要收录什么 {#focus}

这份规则基本专注于清理中文网络中移动端的流氓广告。什么是移动端流氓广告？

- **摇一摇**：手机稍微一晃，就把你带去别的 App。
- **牛皮癣**：开屏、弹窗、信息流、文末，哪里都要贴上一块。
- **偷跑流量**：未经允许就私自下载几兆、甚至几十兆的广告素材。

诸如此类，统统被我们归为「无良」广告。

## 收录标准 {#criteria}

**只收有实证的域名。** 抓包、接口响应、实测打开的页面算实证；名字像广告、别的列表也收了，都不算。误拦比漏拦更糟，拿不准就先不收。

收录的域名分成三类，订阅时可以自己取舍：

| 分类 | 内容 |
| --- | --- |
| 广告 | 广告投放、竞价、素材和监测归因 |
| 隐私 | 统计埋点、遥测、崩溃收集和设备指纹 |
| 不受欢迎 | 强制更新、P2P/PCDN、推送和云控下发 |

这些不收：

- 与正文、图片、登录、支付共用的域名。拦掉它，正常功能也会一起消失。
- 给广告主和媒体主用的管理后台。手机上的广告 SDK 不会请求它，拦了只会挡住要工作的人。
- 看广告领奖励的场景，不在考虑范围内。

想提交域名，请用 GitHub 上的[域名贡献模板](https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose)，附上用途与证据。

## 赞助伙伴 {#sponsors}

<p class="sponsors">
  <a href="https://www.cloudflare.com/" target="_blank" rel="noopener"><img src="/sponsors/cloudflare.svg" alt="Cloudflare：快速、安全且可靠的全球网络与安全服务" width="360" height="110" loading="lazy"></a>
  <a href="https://1password.com/" target="_blank" rel="noopener"><img src="/sponsors/1password.svg" alt="1Password：安全、易用且支持多端同步的密码管理服务" width="360" height="110" loading="lazy"></a>
  <a href="https://xtyun.co/#/register?code=M1w4rjdl" target="_blank" rel="noopener"><img src="/sponsors/xtcloud.svg" alt="XTCloud：畅游世界，高速互联" width="360" height="110" loading="lazy"></a>
</p>

## 更多

- [捐赠](./Donate.md)：规则免费，捐赠随缘
- [交流与反馈](./Support.md)：Telegram 频道、群组与 Issue 须知
- [鸣谢](./Thank.md)：帮助过这个项目的人与组织
- [使用说明与许可](./Protocol.md)：规则 GPLv3，原创文档 CC BY-NC-SA 4.0
