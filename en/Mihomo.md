---
title: Clash / Mihomo ad-blocking rule provider
---

# Clash / Mihomo

Add AWAvenue Ads Rule to Clash / Mihomo as a rule provider and reject whatever matches. For clients running the Mihomo core.

<dl class="spec">
  <div><dt>Type</dt><dd>Rule provider, not a proxy subscription</dd></div>
  <div><dt>Updates</dt><dd>Daily, automatic</dd></div>
  <div><dt>Undo</dt><dd>Remove one line</dd></div>
</dl>

<a id="choose-a-format"></a>

## Build the snippet {.step}

Pick a format and scope; the snippet below follows, ready to copy. Not sure about the format? Use Classical: it adds a few `DOMAIN-KEYWORD` rules and has the widest coverage. MRS is the smallest and loads fastest, but only the Mihomo core can read it. Older Clash cores need YAML.

<MihomoConfig />

If you write it by hand, keep `behavior` and `format` matched to the file:

| Format | behavior | format |
| --- | --- | --- |
| Classical | `classical` | `yaml` |
| MRS | `domain` | `mrs` |
| YAML | `domain` | `yaml` |

MRS is a binary file; it looks like gibberish in a browser, which is normal.

## Merge into your config {.step}

- Back up your working config.
- Add the snippet through your client's override, merge, or extension feature. Edits to the downloaded subscription file are overwritten on the next update.
- Merge `awa_ads` into the existing `rule-providers`, and the `RULE-SET` line into the existing `rules`, **above `MATCH` and any broad `DIRECT` rules**.
- Use Rule mode, save, and reload.

::: danger Don't add a second `rules:` key
It would replace your existing rules entirely.
:::

With a command-line core you can test the merged config first:

```sh
mihomo -t -d ./mihomo-check -f ./merged.yaml
```

## Check that it works {.step}

Find `awa_ads` in the rule provider list. A non-zero entry count means the download worked, and connection logs will then show requests that match it and get `REJECT`.

If nothing matches, check that you're in Rule mode, that the snippet was actually merged, and that the `RULE-SET` line isn't below a rule that matches first.

## Update and undo

`interval: 86400` updates once a day; you can also update `awa_ads` manually in the dashboard. Updating your proxy subscription doesn't update rule providers.

For a false positive, find the domain in the connection log and add an allow rule above the `RULE-SET` line, e.g. `DOMAIN,needed.example,DIRECT`. To disable entirely, remove `RULE-SET,awa_ads,REJECT` and reload.

References: [rule-providers](https://wiki.metacubex.one/config/rule-providers/), [rules and matching order](https://wiki.metacubex.one/config/rules/).
