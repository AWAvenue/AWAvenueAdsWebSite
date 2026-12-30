---
title: Surge / Surfboard ad-blocking rules and module
---

# Surge / Surfboard

Block ads in Surge or Surfboard with AWAvenue Ads Rule. Use **one** of the three methods, not several. If your profile is hosted by someone else and can't be edited, the module is the easiest.

<dl class="spec">
  <div><dt>Type</dt><dd>Rule set, or module</dd></div>
  <div><dt>Module needs</dt><dd>iOS 5.14.0 / Mac 5.9.0 or later</dd></div>
  <div><dt>Undo</dt><dd>Disable the module, or comment out a line</dd></div>
</dl>

<RuleChoice />

## RULE-SET {#rule-set}

Add it under `[Rule]`, above `FINAL` and any broad allow rules:

```ini
[Rule]
RULE-SET,https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Surge-RULE-SET.list,REJECT
```

## DOMAIN-SET {#domain-set}

A plain domain list that matches faster than RULE-SET. It goes in the same place:

```ini
[Rule]
DOMAIN-SET,https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Surge.list,REJECT
```

RULE-SET and DOMAIN-SET files have different formats; their links aren't interchangeable.

## Surge module {#module}

<RuleLink tool="surgeModule" />

Open **Modules** → install from URL, paste the link, and enable it. The module only has domain block rules; no certificate or MitM needed.

## Check that it works

- With Surge running in rule mode, the request log shows requests matched by AWAvenue Ads Rule with the **REJECT** policy.
- If nothing matches, check rule order and whether the module is enabled.
- When changing the scope, replace the old link instead of running two at once.

Surfboard users: use the [RULE-SET](https://getsurfboard.com/docs/profile-format/rule/ruleset/) or [DOMAIN-SET](https://getsurfboard.com/docs/profile-format/rule/domainset/) method.

References: [Surge rule sets](https://manual.nssurge.com/rules/ruleset.html), [domain rules](https://manual.nssurge.com/rules/domain.html), [modules](https://manual.nssurge.com/profile/module.html).

## Undo

Disable the module, or comment out the rule line and reload the profile.

Module rules are placed before your main profile, so allow rules in the main profile don't override them. If you need your own exceptions, use RULE-SET or DOMAIN-SET and put the allow rules above it.
