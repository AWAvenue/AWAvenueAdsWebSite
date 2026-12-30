---
title: Loon ad-blocking plugin
---

# Loon

Add AWAvenue Ads Rule to Loon as an ad-blocking plugin. The plugin only has domain block rules; no certificate or MitM needed.

<dl class="spec">
  <div><dt>Type</dt><dd>Plugin</dd></div>
  <div><dt>Version</dt><dd>3.0.3 and later</dd></div>
  <div><dt>Undo</dt><dd>Disable the plugin</dd></div>
</dl>

## Choose the scope, copy the link {.step}

<RuleChoice tool="loon" />

Despite the `.module` extension, it's a Loon plugin: import it under Plugins, not as a rule subscription.

## Import the plugin {.step}

1. On Loon's config page, open **Plugins**, add a remote plugin, paste the link, download, and enable it.
2. Start Loon in auto (rule-based) mode.

## Check that it works {.step}

- The plugin shows a successful download.
- Request details show matches with the `REJECT` result.
- Loon's priority is local rules > plugins > rule subscriptions. If nothing matches, check whether a local rule allows it first.

References: [Loon plugins](https://nsloon.app/en/docs/Plugin/), [rule priority](https://nsloon.app/en/docs/Rule/). Original guide by ink_hitori.

## Alternative: rule subscription

If the plugin doesn't work, choose Surge's **RULE-SET** format on the [subscribe page](./Sub.html?tool=surgeRuleSet), add the `.list` link as a **rule subscription** with the `REJECT` policy, and disable the plugin.

## Update and undo

When changing the scope, replace the old link instead of running two at once. For troubleshooting, disable the plugin (or rule subscription). Once you confirm a false positive, add a local allow rule for the domain from the request details — local rules have the highest priority and override the plugin.
