---
title: Quantumult X ad-blocking filter
---

# Quantumult X

Add AWAvenue Ads Rule to Quantumult X as a remote filter resource and send matches to reject.

<dl class="spec">
  <div><dt>Type</dt><dd>Filter resource, not a rewrite</dd></div>
  <div><dt>Updates</dt><dd>Turn on auto update</dd></div>
  <div><dt>Undo</dt><dd>Disable the resource</dd></div>
</dl>

## Choose the scope, copy the link {.step}

<RuleChoice tool="quantumultX" />

## Import {.step}

1. Open Quantumult X settings, go to **Filter → Filter resources**, and add a remote filter resource (not a server subscription or a rewrite).
2. Paste the link, use "AWAvenue Ads Rule" as the tag, and set the policy to **reject**.
3. **Leave the resource parser off**, turn on auto update, and save.
4. Start Quantumult X in rule-based filter mode.

To toggle blocking quickly, create a policy group containing `reject` and `direct` and use it as the policy; selecting `direct` temporarily allows everything.

## Check that it works {.step}

- The filter resource shows a rule count and no download error.
- Activity logs show requests matched by this resource with the **reject** policy.
- If nothing matches, check the filter mode, rules placed earlier, and whether the policy group is set to `reject`.

## Edit the config directly (optional)

Add a line under `[filter_remote]`:

```ini
[filter_remote]
https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-QuantumultX.list, tag=AWAvenue-Ads-Rule, force-policy=reject, update-interval=86400, opt-parser=false, enabled=true
```

## Update and undo

When changing the scope, replace the old link instead of running two at once. For a false positive, find the domain in the activity log and add an allow rule; for quick troubleshooting, just disable the resource.

Reference: [official Quantumult X sample config](https://github.com/crossutility/Quantumult-X/blob/master/sample.conf). Original guide by 过去式.
