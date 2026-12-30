---
title: 'Troubleshooting: ads still showing, or something broke'
---

<script setup>
import DomainCheck from '../.vitepress/components/rules/DomainCheck.vue'
</script>

# Troubleshooting

Most problems take two or three steps to pin down: read the log, look up the domain, then match the symptom.

## Look up a domain {#lookup}

Paste a suspicious domain from your tool's log to see whether it is on the list. The lookup runs in your browser and is not sent anywhere.

<DomainCheck />

## Ads still show {#ads}

1. Open your tool's log, trigger the ad, and see whether the app's requests appear. If they don't, the traffic is going around the filter: usually the app has its own encrypted DNS, or the proxy isn't handling that app.
2. Turn off the system's Private DNS and the browser's secure DNS, then try again.
3. The request is in the log but wasn't blocked: look up the domain above. If it isn't listed, [report a missed ad](https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose).
4. It is listed but still allowed: check your allow rules, and whether another rule matches first.

When ads share a domain with the content, a domain rule can't separate them. Ads bundled in the app or already cached on the device don't touch the network at all.

## Something stopped working {#broken}

1. Disable only AWAvenue Ads Rule and retry the same action. If it still fails, the rules aren't the cause.
2. Find the blocked domain in the log and allow just that one.
3. Missing push notifications or failing app updates usually come from the Unwanted category. Turn it off on the [subscribe page](./Sub.md) and switch to the new link.
4. Once you're sure it's a false positive, [report it](https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose). We'll remove the domain after checking.

## No connection at all {#offline}

1. Disable the module or config you changed most recently and get back online first.
2. Running AdGuard and a proxy client together on Android? They compete for the VPN. Set them up as described in [Android coexistence](./Coexist.md).
3. If you edited a config file, look for duplicate keys, such as two `rules:` sections. The second one replaces the first.

## The rules won't download {#download}

1. Open the subscription link on the device that runs the filter and see whether it loads.
2. If it doesn't, choose another download source in step 3 of the [subscribe page](./Sub.md) and **replace the old link**. Don't add a second one.
3. If it loads but the tool reports a format error, the link doesn't match the tool. Go back and pick the tool and format again.

## Report it {#report}

Still stuck? Pick the matching template on [GitHub Issues](https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose). These details get you an answer fastest:

- Your device, filter tool and version, and which scope you subscribed to.
- The steps, starting from opening the app.
- At least one screenshot, recording, or log.
- The domain. If you don't know it, report anyway; clear steps are enough.

If you use a version someone else converted or merged, switch to a link from this site and try again first. For plain usage questions, the [community](./Support.md) is quicker.
