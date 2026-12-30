---
title: Shadowrocket ad-blocking module
---

# Shadowrocket

Add AWAvenue Ads Rule to Shadowrocket as an ad-blocking module. The module only has domain block rules; no certificate or MitM needed.

<dl class="spec">
  <div><dt>Type</dt><dd>Module</dd></div>
  <div><dt>Global routing</dt><dd>Config</dd></div>
  <div><dt>Undo</dt><dd>Disable the module</dd></div>
</dl>

## Choose the scope, copy the link {.step}

<RuleChoice tool="shadowrocket" />

## Import the module {.step}

1. In Shadowrocket, open **Config → Modules**, add a module, paste the link, download, and enable it.
2. Set global routing to **Config** and connect.

## Check that it works {.step}

- The module shows a successful download.
- Connection logs show requests matched with the `REJECT` result.
- If nothing matches, check that global routing is **Config** and the module is enabled.

## Alternative: rule set

If the module doesn't work, choose Surge's **RULE-SET** format on the [subscribe page](./Sub.html?tool=surgeRuleSet), add the `.list` link to your config as a `RULE-SET` with the `REJECT` policy above `FINAL`, and disable the module.

## Update and undo

When changing the scope, replace the old link instead of running two at once. For troubleshooting, disable the module (or rule set). Once you confirm a false positive, add an allow rule for the domain from the log.
