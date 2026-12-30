---
title: sing-box ad-blocking rule set
---

# sing-box

Add AWAvenue Ads Rule to sing-box as a remote rule set and reject ad domains at the DNS level. On GUI clients, check the bundled core version first.

<dl class="spec">
  <div><dt>Type</dt><dd>Remote rule set</dd></div>
  <div><dt>Version</dt><dd>1.14 and later</dd></div>
  <div><dt>Updates</dt><dd>Daily, automatic</dd></div>
</dl>

<a id="get-the-rule-link"></a>

## Choose the scope {.step}

<RuleChoice />

## Merge into your config {.step}

Merge each part below into the matching place in your config without overwriting your existing DNS, inbounds, or outbounds.

```json
{
  "http_clients": [
    {
      "tag": "awa-download",
      "domain_resolver": "awa-bootstrap"
    }
  ],
  "dns": {
    "servers": [
      {
        "type": "local",
        "tag": "awa-bootstrap"
      }
    ],
    "rules": [
      {
        "rule_set": "awa-ads",
        "action": "reject",
        "no_drop": true
      }
    ]
  },
  "route": {
    "rule_set": [
      {
        "type": "remote",
        "tag": "awa-ads",
        "format": "source",
        "url": "https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Singbox.json",
        "http_client": "awa-download",
        "update_interval": "1d"
      }
    ]
  }
}
```

- Put this DNS reject rule above broader DNS rules.
- `awa-bootstrap` resolves the download URL with system DNS, so sing-box doesn't depend on itself before it has started.
- To block at the connection level too, add `{"rule_set":"awa-ads","action":"reject"}` to `route.rules`.
- If you switch to an `.srs` link, change `format` to `binary`.

## Check and verify {.step}

1. Run `sing-box check -c config.json` on the merged config.
2. After starting, check the log for a successful rule set download. If you already have `experimental.cache_file`, set `enabled` so the rule set is cached locally and not re-downloaded on every start.
3. A DNS query for a domain from the list should return **REFUSED**; normal domains resolve as usual.

References: [DNS rule actions](https://sing-box.sagernet.org/configuration/dns/rule_action/), [rule sets](https://sing-box.sagernet.org/configuration/rule-set/), [HTTP clients](https://sing-box.sagernet.org/configuration/shared/http-client/), [1.14 migration](https://sing-box.sagernet.org/deprecated/#legacy-dns-server-formats).

## Undo

Remove this reject rule from `dns.rules` (and the one you added to `route.rules`). Before also removing `awa-ads` from `route.rule_set`, make sure nothing else references it.
