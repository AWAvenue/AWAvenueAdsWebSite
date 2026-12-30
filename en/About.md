# About AWAvenue Ads Rule

AWAvenue Ads Rule (秋风广告规则) is a list of domain rules that cuts ad requests at the network level. It is also an upstream of many excellent ad-blocking lists and related projects. It's a personal project, maintained at leisure; issues are welcome.

<SiteStatus />

## What we focus on {#focus}

The list is mostly about clearing rogue ads out of mobile apps on the Chinese internet. What makes an ad rogue?

- **Shake to open**: tilt the phone slightly and it throws you into another app.
- **Plastered everywhere**: launch screens, pop-ups, feeds, the end of every article.
- **Silent downloads**: fetching several or even tens of megabytes of ad creatives without asking.

These and the rest of their kind are what we call malicious ads.

## What gets listed {#criteria}

**Only domains with evidence behind them.** A packet capture, an API response, or a page we actually opened counts. A name that looks like an ad, or a listing somewhere else, doesn't. A false positive is worse than a miss, so when in doubt, it stays out.

Listed domains fall into three categories, and you choose which ones to subscribe to:

| Category | Covers |
| --- | --- |
| Ads | Ad serving, bidding, creatives, and attribution |
| Privacy | Analytics, telemetry, crash reporting, and fingerprinting |
| Unwanted | Forced updates, P2P/PCDN, push, and remote configuration |

What we leave out:

- Domains shared with content, images, sign-in, or payment. Blocking them takes the working features down too.
- Dashboards for advertisers and publishers. Ad SDKs on phones never request them; blocking them only gets in the way of people at work.
- Watch-an-ad-for-a-reward flows.

To submit a domain, use the [domain contribution template](https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose) on GitHub and include what it does and your evidence.

## Sponsors {#sponsors}

<p class="sponsors">
  <a href="https://www.cloudflare.com/" target="_blank" rel="noopener"><img src="/sponsors/cloudflare.svg" alt="Cloudflare: a fast, secure, and reliable global network" width="360" height="110" loading="lazy"></a>
  <a href="https://1password.com/" target="_blank" rel="noopener"><img src="/sponsors/1password.svg" alt="1Password: a secure, easy-to-use password manager that syncs across devices" width="360" height="110" loading="lazy"></a>
  <a href="https://xtyun.co/#/register?code=M1w4rjdl" target="_blank" rel="noopener"><img src="/sponsors/xtcloud.svg" alt="XTCloud: high-speed global connectivity" width="360" height="110" loading="lazy"></a>
</p>

## More

- [Donate](./Donate.md): the rules are free, the coffee is optional
- [Community and feedback](./Support.md): the Telegram channel, the group, and what to know before opening an issue
- [Thanks](./Thank.md): people and organizations who have helped
- [Usage and licensing](./Protocol.md): rules under GPLv3, original documentation under CC BY-NC-SA 4.0
